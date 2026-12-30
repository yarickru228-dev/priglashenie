import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// MIT требует, чтобы копирайт и условия ехали вместе с кодом, а комментарии из начала исходников сборщик
// выбрасывает. Поэтому дописываем их в готовые файлы сами.
const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`
const NOTICES: Record<string, string> = {
  letter: 'Sealed Popup Letter, Copyright (c) Kedhareswer Naidu. Signature (Componentry), Copyright (c) 2026 Harsh Jadhav.',
  ripple: 'Water Ripple Carousel, Copyright (c) Kedhareswer Naidu.',
  portal: 'Sticky Portal Reveal, Copyright (c) 2026 ReactHive.',
  film: 'Film Reel, Copyright (c) 2026 ReactHive.',
  shared: 'React, ReactDOM, Scheduler, Copyright (c) Meta Platforms, Inc. and affiliates.',
}

// React-островки для макетов приглашений. Каждый вход это отдельный файл в ../assets/invite/islands/,
// общий код (React) выносится в один кусок. Стили лежат рядом с макетами: страницы запрещают <style>.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: '../assets/invite/islands',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
    modulePreload: false,
    rollupOptions: {
      input: {
        letter: 'invite/letter/main.tsx',
        ripple: 'invite/ripple/main.tsx',
        portal: 'invite/portal/main.tsx',
        film: 'invite/film/main.tsx',
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'shared-[hash].js',
        assetFileNames: '[name][extname]',
        // общий кусок (не вход) это React
        postBanner: (chunk) => `/*! ${chunk.isEntry ? NOTICES[chunk.name] : NOTICES.shared}\nMIT License. ${MIT} */`,
      },
    },
  },
})
