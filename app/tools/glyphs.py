"""Контуры букв из TrueType-шрифта в SVG-пути: ими «от руки» пишутся имена в приглашении.

python -I glyphs.py <шрифт.ttf> "Алина и Михаил" [кегль]  ->  JSON в stdout
Без сторонних пакетов: читаются таблицы head, cmap, hmtx, loca, glyf.
"""
import json
import struct
import sys


def load(path):
    data = open(path, 'rb').read()
    count = struct.unpack('>H', data[4:6])[0]
    tables = {}
    for i in range(count):
        tag, _, offset, length = struct.unpack('>4sIII', data[12 + 16 * i:28 + 16 * i])
        tables[tag.decode('latin-1')] = data[offset:offset + length]
    if 'glyf' not in tables:
        sys.exit('Нужен шрифт TrueType (таблица glyf), этот с контурами другого типа.')
    head = tables['head']
    units = struct.unpack('>H', head[18:20])[0]
    long_loca = struct.unpack('>h', head[50:52])[0]
    glyphs = struct.unpack('>H', tables['maxp'][4:6])[0]
    loca = tables['loca']
    if long_loca:
        offsets = struct.unpack('>%dI' % (glyphs + 1), loca[:4 * (glyphs + 1)])
    else:
        offsets = [2 * v for v in struct.unpack('>%dH' % (glyphs + 1), loca[:2 * (glyphs + 1)])]
    metrics = struct.unpack('>H', tables['hhea'][34:36])[0]
    hmtx = tables['hmtx']
    advance = [struct.unpack('>H', hmtx[4 * min(i, metrics - 1):4 * min(i, metrics - 1) + 2])[0] for i in range(glyphs)]
    return {'units': units, 'offsets': offsets, 'glyf': tables['glyf'], 'advance': advance, 'cmap': cmap(tables['cmap'])}


def cmap(table):
    count = struct.unpack('>H', table[2:4])[0]
    best = None
    for i in range(count):
        platform, encoding, offset = struct.unpack('>HHI', table[4 + 8 * i:12 + 8 * i])
        fmt = struct.unpack('>H', table[offset:offset + 2])[0]
        if (platform, encoding) in ((3, 1), (0, 3)) and fmt == 4:
            best = best or offset
    if best is None:
        sys.exit('В шрифте нет таблицы символов нужного вида.')
    segs = struct.unpack('>H', table[best + 6:best + 8])[0] // 2
    at = best + 14
    ends = struct.unpack('>%dH' % segs, table[at:at + 2 * segs])
    at += 2 * segs + 2
    starts = struct.unpack('>%dH' % segs, table[at:at + 2 * segs])
    at += 2 * segs
    deltas = struct.unpack('>%dh' % segs, table[at:at + 2 * segs])
    at += 2 * segs
    ranges = struct.unpack('>%dH' % segs, table[at:at + 2 * segs])
    result = {}
    for s in range(segs):
        for code in range(starts[s], min(ends[s], 0xFFFE) + 1):
            if ranges[s] == 0:
                glyph = (code + deltas[s]) & 0xFFFF
            else:
                where = at + 2 * s + ranges[s] + 2 * (code - starts[s])
                glyph = struct.unpack('>H', table[where:where + 2])[0]
                if glyph:
                    glyph = (glyph + deltas[s]) & 0xFFFF
            if glyph:
                result[code] = glyph
    return result


def contours(font, index):
    """Список контуров глифа: каждый контур это точки (x, y, на_кривой)."""
    start, end = font['offsets'][index], font['offsets'][index + 1]
    if start == end:
        return []
    g = font['glyf'][start:end]
    number = struct.unpack('>h', g[:2])[0]
    if number < 0:
        return compound(font, g)
    ends = struct.unpack('>%dH' % number, g[10:10 + 2 * number])
    at = 10 + 2 * number
    at += 2 + struct.unpack('>H', g[at:at + 2])[0]
    total = ends[-1] + 1
    flags = []
    while len(flags) < total:
        flag = g[at]
        at += 1
        flags.append(flag)
        if flag & 8:
            flags += [flag] * g[at]
            at += 1

    def coords(short, same):
        nonlocal at
        value, out = 0, []
        for flag in flags:
            if flag & short:
                step = g[at] if flag & same else -g[at]
                at += 1
            elif flag & same:
                step = 0
            else:
                step = struct.unpack('>h', g[at:at + 2])[0]
                at += 2
            value += step
            out.append(value)
        return out

    xs = coords(2, 16)
    ys = coords(4, 32)
    result, first = [], 0
    for last in ends:
        result.append([(xs[i], ys[i], bool(flags[i] & 1)) for i in range(first, last + 1)])
        first = last + 1
    return result


def compound(font, g):
    """Составной глиф: части со сдвигом и, бывает, с масштабом."""
    at, result = 10, []
    while True:
        flags, index = struct.unpack('>HH', g[at:at + 4])
        at += 4
        if flags & 1:
            dx, dy = struct.unpack('>hh', g[at:at + 4])
            at += 4
        else:
            dx, dy = struct.unpack('>bb', g[at:at + 2])
            at += 2
        if not flags & 2:
            dx = dy = 0
        a, b, c, d = 1.0, 0.0, 0.0, 1.0
        if flags & 8:
            a = d = struct.unpack('>h', g[at:at + 2])[0] / 16384
            at += 2
        elif flags & 64:
            a, d = [v / 16384 for v in struct.unpack('>hh', g[at:at + 4])]
            at += 4
        elif flags & 128:
            a, b, c, d = [v / 16384 for v in struct.unpack('>hhhh', g[at:at + 8])]
            at += 8
        for contour in contours(font, index):
            result.append([(a * x + c * y + dx, b * x + d * y + dy, on) for x, y, on in contour])
        if not flags & 32:
            return result


def svg_path(shapes, ox, baseline, scale):
    def point(x, y):
        return '%s %s' % (round(ox + x * scale, 1), round(baseline - y * scale, 1))

    parts = []
    for shape in shapes:
        if not shape:
            continue
        points = list(shape)
        # контур должен начинаться с точки на кривой
        start = next((i for i, p in enumerate(points) if p[2]), None)
        if start is None:
            a, b = points[0], points[1 % len(points)]
            points.insert(0, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, True))
            start = 0
        points = points[start:] + points[:start]
        points.append(points[0])
        parts.append('M' + point(*points[0][:2]))
        control = None
        for x, y, on in points[1:]:
            if on:
                parts.append(('Q%s %s' % (point(*control), point(x, y))) if control else ('L' + point(x, y)))
                control = None
            else:
                if control:
                    middle = ((control[0] + x) / 2, (control[1] + y) / 2)
                    parts.append('Q%s %s' % (point(*control), point(*middle)))
                control = (x, y)
        parts.append('Z')
    return ''.join(parts)


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    font = load(sys.argv[1])
    text = sys.argv[2]
    size = float(sys.argv[3]) if len(sys.argv) > 3 else 100.0
    scale = size / font['units']
    x, glyphs, xs, ys = 0.0, [], [], []
    for char in text:
        index = font['cmap'].get(ord(char))
        if index is None:
            sys.exit('В шрифте нет буквы: %r' % char)
        shapes = contours(font, index)
        d = svg_path(shapes, x, size, scale)
        if d:
            glyphs.append(d)
            xs += [x + px * scale for shape in shapes for px, _, _ in shape]
            ys += [size - py * scale for shape in shapes for _, py, _ in shape]
        x += font['advance'][index] * scale
    box = [round(min(xs), 1), round(min(ys), 1), round(max(xs) - min(xs), 1), round(max(ys) - min(ys), 1)]
    print(json.dumps({'text': text, 'size': size, 'width': round(x, 1), 'box': box, 'glyphs': glyphs}, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
