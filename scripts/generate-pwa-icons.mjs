/**
 * Génère des icônes PWA carrées (192, 512, 180) avec logo centré et marges safe-zone.
 * Usage: node scripts/generate-pwa-icons.mjs
 */
import sharp from "sharp"
import { mkdirSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "public", "icons")
const logoPath = join(root, "public", "logos", "botoschool-logo-header-cropped.png")

/** Fond aligné theme_color / background_color du manifest */
const BACKGROUND = { r: 232, g: 242, b: 255, alpha: 1 }

mkdirSync(outDir, { recursive: true })

async function createIcon(size, filename, logoRatio = 0.68) {
  const maxSide = Math.round(size * logoRatio)
  const logoBuffer = await sharp(logoPath)
    .resize(maxSide, maxSide, { fit: "inside", withoutEnlargement: false })
    .png()
    .toBuffer()

  const { width = maxSide, height = maxSide } = await sharp(logoBuffer).metadata()
  const left = Math.round((size - width) / 2)
  const top = Math.round((size - height) / 2)

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BACKGROUND,
    },
  })
    .composite([{ input: logoBuffer, left, top }])
    .png({ compressionLevel: 9 })
    .toFile(join(outDir, filename))

  console.log(`✓ ${filename} (${size}×${size})`)
}

await createIcon(512, "icon-512.png", 0.66)
await createIcon(192, "icon-192.png", 0.66)
await createIcon(180, "apple-touch-icon.png", 0.66)
/** Maskable : logo plus petit (zone sûre ~80 % du cercle Android) */
await createIcon(512, "icon-maskable-512.png", 0.52)
await createIcon(192, "icon-maskable-192.png", 0.52)

console.log("Icônes PWA générées dans public/icons/")
