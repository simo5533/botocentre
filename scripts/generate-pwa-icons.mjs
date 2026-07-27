/**
 * Génère les icônes PWA / téléphone à partir du logo cerveau digital seul
 * (pas de texte BoToSchool) — fond uni + marges pour lisibilité.
 */
import fs from "fs"
import path from "path"
import sharp from "sharp"

const ROOT = process.cwd()
const SRC = path.join(ROOT, "public/logos/botoschool-logo-header-cropped.png")
/** Fond clair Enterprise Blue — contraste sur home screen */
const BG = { r: 238, g: 243, b: 248, alpha: 1 }

async function prepareLogo() {
  return sharp(SRC).trim({ threshold: 8 }).png().toBuffer()
}

async function makeIcon(logoBuf, size, paddingRatio, outPath) {
  const pad = Math.round(size * paddingRatio)
  const inner = Math.max(8, size - pad * 2)
  const logo = await sharp(logoBuf)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()

  const meta = await sharp(logo).metadata()
  const lw = meta.width ?? inner
  const lh = meta.height ?? inner
  const left = Math.round((size - lw) / 2)
  const top = Math.round((size - lh) / 2)

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BG,
    },
  })
    .composite([{ input: logo, left, top }])
    .png()
    .toFile(outPath)

  console.log("wrote", path.relative(ROOT, outPath), `${size}x${size}`)
}

async function main() {
  if (!fs.existsSync(SRC)) {
    console.error("Source logo missing:", SRC)
    process.exit(1)
  }

  const logoBuf = await prepareLogo()
  const iconsDir = path.join(ROOT, "public/icons")
  fs.mkdirSync(iconsDir, { recursive: true })

  await makeIcon(logoBuf, 192, 0.12, path.join(iconsDir, "icon-192.png"))
  await makeIcon(logoBuf, 512, 0.12, path.join(iconsDir, "icon-512.png"))
  await makeIcon(logoBuf, 180, 0.12, path.join(iconsDir, "apple-touch-icon.png"))
  await makeIcon(logoBuf, 192, 0.22, path.join(iconsDir, "icon-maskable-192.png"))
  await makeIcon(logoBuf, 512, 0.22, path.join(iconsDir, "icon-maskable-512.png"))
  await makeIcon(logoBuf, 192, 0.12, path.join(ROOT, "public/icon-192.png"))
  await makeIcon(logoBuf, 512, 0.12, path.join(ROOT, "public/icon-512.png"))
  await makeIcon(logoBuf, 32, 0.08, path.join(ROOT, "public/favicon-32.png"))
  await makeIcon(logoBuf, 48, 0.1, path.join(ROOT, "public/favicon.png"))

  console.log("PWA icons regenerated (logo only, no text)")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
