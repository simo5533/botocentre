import sharp from "sharp"
import { existsSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")

const SOURCE =
  process.argv[2] ||
  "C:/Users/simo/.cursor/projects/c-Users-simo-Desktop-student-portal-app/assets/c__Users_simo_AppData_Roaming_Cursor_User_workspaceStorage_3c8a9824112bef7b868ce8538a28f6d6_images_WhatsApp_Image_2026-06-09_at_11.09.01-3241f54c-2de7-4f90-aa26-8578df906f74.png"

function isBackgroundPixel(r, g, b) {
  if (r > 248 && g > 248 && b > 248) return true
  if (r < 18 && g < 18 && b < 18) return true
  const spread = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b))
  if (spread > 14) return false
  const avg = (r + g + b) / 3
  return avg >= 185 && avg <= 252
}

async function stripAndTrim(inputBuffer) {
  const { data, info } = await sharp(inputBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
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
  return sharp(processed).trim({ threshold: 12 }).png().toBuffer()
}

async function main() {
  if (!existsSync(SOURCE)) {
    console.error("Source logo not found:", SOURCE)
    process.exit(1)
  }

  const raw = await sharp(SOURCE).png().toBuffer()
  const trimmed = await stripAndTrim(raw)
  const meta = await sharp(trimmed).metadata()

  const headerOut = join(root, "public/logos/botoschool-logo-header-cropped.png")
  const fullOut = join(root, "public/logos/botoschool-logo-full.png")
  const v2Out = join(root, "public/logos/botoschool-logo-header-v2.png")

  await sharp(trimmed).toFile(headerOut)
  await sharp(trimmed).toFile(fullOut)
  await sharp(trimmed).toFile(v2Out)

  console.log("Logo imported (transparent):", `${meta.width}x${meta.height}`)
  console.log("Updated:", headerOut, fullOut, v2Out)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
