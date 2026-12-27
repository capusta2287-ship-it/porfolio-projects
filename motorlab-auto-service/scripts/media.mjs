import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const folder = 'public/media'
await mkdir(folder, {recursive: true})
const encode = (input, name) => input.webp({quality: 87}).toFile(folder + '/' + name + '.webp')
await encode(sharp('assets/hero.png'), 'hero')
await encode(sharp('assets/hero.png').resize(900), 'hero-small')

const scenes = ['workshop', 'mechanic', 'tablet', 'brakes']
for (const [i, name] of scenes.entries()) {
  const left = 5 + (i % 2) * 768
  const top = 5 + Math.floor(i / 2) * 512
  await encode(sharp('assets/workshop.png').extract({left, top, width: 758, height: 502}), name)
}
