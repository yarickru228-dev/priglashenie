// Экран телефона: обложка демо-приглашения. Картинки сняты с самих макетов (папки maketN/),
// поэтому то, что на экране, совпадает с тем, что открывает кнопка «Посмотреть».

export function MaketScreen({ n }: { n: number }) {
  return (
    <img
      src={`assets/img/makets/m${n}.webp`}
      alt=""
      width={600}
      height={1298}
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  )
}
