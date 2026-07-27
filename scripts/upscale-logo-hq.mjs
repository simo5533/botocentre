import fs from "fs"
import path from "path"
import sharp from "sharp"

const root = process.cwd()
const files = [
  "public/logos/botoschool-logo-header-cropped.png",
  "public/logos/botoschool-logo-full.png",
  "public/botoschool-logo.png",
  "public/botoschool-logo-wide.png",
  "public/botoschool-logo-wide-v1.png",
]

async function upscaleLogo(file) {
  const abs = path.join(root, file)
  if (!fs.existsSync(abs)) return

  const input = sharp(abs)
  const meta = await input.metadata()
  const width = (meta.width ?? 541) * 4
  const height = (meta.height ?? 590) * 4

  const out = await input
    .resize(width, height, {
      fit: "fill",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 1.1, m1: 1.2, m2: 2.5, x1: 2, y2: 10, y3: 20 })
    .png({ compressionLevel: 9 })
    .toBuffer()

  await fs.promises.writeFile(abs, out)
  console.log(`upscaled ${file} -> ${width}x${height}`)
}

await Promise.all(files.map(upscaleLogo))
