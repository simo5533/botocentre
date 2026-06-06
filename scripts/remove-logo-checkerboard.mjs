import sharp from "sharp"
import { existsSync, renameSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")

function isBackgroundPixel(r, g, b) {
  if (r > 248 && g > 248 && b > 248) return true
  if (r < 18 && g < 18 && b < 18) return true
  const spread = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b))
  if (spread > 14) return false
  const avg = (r + g + b) / 3
  return avg >= 190 && avg <= 252
}

async function stripCheckerboard(relativePath) {
  const input = join(root, relativePath)
  if (!existsSync(input)) {
    console.warn("skip missing", relativePath)
    return
  }

  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info

  for (let i = 0; i < data.length; i += channels) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    if (isBackgroundPixel(r, g, b)) {
      data[i + 3] = 0
    }
  }

  const processed = await sharp(data, { raw: { width, height, channels } }).png().toBuffer()
  const trimmed = await sharp(processed).trim({ threshold: 12 }).toBuffer()
  const meta = await sharp(trimmed).metadata()
  const tmp = `${input}.tmp.png`
  await sharp(trimmed).toFile(tmp)
  renameSync(tmp, input)
  console.log("updated", relativePath, `${meta.width}x${meta.height}`)
}

const targets = [
  "public/logos/botoschool-logo-header-cropped.png",
  "public/logos/botoschool-logo-header-v2.png",
  "public/botoschool-logo.png",
  "public/botoschool-logo-wide.png",
  "public/botoschool-logo-wide-v1.png",
]

for (const t of targets) {
  await stripCheckerboard(t)
}
