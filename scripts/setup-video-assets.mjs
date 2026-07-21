/**
 * Détourage plumes (fond violet/bleu → transparent) + init assets vidéo
 * Usage: node scripts/setup-video-assets.mjs
 */

import { mkdirSync, copyFileSync, existsSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"
import ffmpegStatic from "ffmpeg-static"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const pub = join(root, "public")
const out = join(pub, "assets", "video-botoschool")

const dirs = ["brand", "ui", "ui-screens", "references-style", "problem-scenes", "output"]

const copies = [
  ["brand/logo-botoschool.png", "logos/botoschool-logo-full.png"],
  ["brand/logo-botoschool-white.png", "logos/botoschool-logo-header-cropped.png"],
  ["brand/plume-ia.png", "images/plume-card-ai.png"],
  ["brand/plume-transition.png", "images/plume-card-hero.png"],
  ["brand/lettre-background.png", "images/botoschool-hero-envelope-bg.png"],
  ["brand/boto-head-icon.png", "icons/icon-512.png"],
  ["ui/dashboard-admin.png", "images/botoschool-dashboard-deco.png"],
  ["ui/communication.png", "images/botoschool-hero-envelope-bg.png"],
  ["ui/emploi-du-temps.png", "images/botoschool-hero-book-bg.png"],
  ["problem-scenes/whatsapp-ecole.png", "images/plume-card-service-emerald.png"],
  ["problem-scenes/excel-notes.png", "images/plume-card-kpi-blue.png"],
  ["problem-scenes/papier-administration.png", "images/botoschool-hero-book-bg.png"],
  ["problem-scenes/appels-parents.png", "images/plume-card-service-rose.png"],
]

function cutoutPlume(srcName, destName, colorKey) {
  const from = join(out, "brand", srcName)
  const to = join(out, "brand", destName)
  if (!existsSync(from)) {
    console.warn(`⚠ cutout source manquante: ${srcName}`)
    return
  }
  const r = spawnSync(
    ffmpegStatic,
    ["-y", "-i", from, "-vf", `colorkey=${colorKey}:0.25:0.08,format=rgba`, to],
    { stdio: "pipe" },
  )
  if (r.status === 0 && existsSync(to)) {
    console.log(`✓ brand/${destName} (détouré)`)
  } else {
    console.warn(`⚠ cutout échoué: ${destName}`)
  }
}

for (const d of dirs) mkdirSync(join(out, d), { recursive: true })

for (const [dest, src] of copies) {
  const from = join(pub, src)
  const to = join(out, dest)
  if (existsSync(from)) {
    if (!existsSync(to) || existsSync(from)) {
      copyFileSync(from, to)
      console.log(`✓ ${dest}`)
    }
  } else {
    console.warn(`⚠ source manquante: ${src}`)
  }
}

cutoutPlume("plume-ia.png", "plume-ia-cutout.png", "0x5B4FCF")
cutoutPlume("plume-transition.png", "plume-transition-cutout.png", "0xD4E8F8")

const uiPlaceholders = [
  "espace-parent.png",
  "espace-professeur.png",
  "espace-eleve.png",
  "transport-live.png",
  "bulletins.png",
  "absences.png",
]
const deco = join(pub, "images/botoschool-dashboard-deco.png")
for (const name of uiPlaceholders) {
  const to = join(out, "ui", name)
  if (!existsSync(to) && existsSync(deco)) {
    copyFileSync(deco, to)
    console.log(`✓ ui/${name} (placeholder)`)
  }
}

writeFileSync(
  join(out, "README.md"),
  `# Assets vidéo BotoSchool

- \`plume-ia-cutout.png\` / \`plume-transition-cutout.png\` — plumes sans fond (auto-générés)
- \`brand/\` — logo, enveloppe, plumes
- Régénérer : \`node scripts/setup-video-assets.mjs\` puis \`npm run video:reel\`
`,
  "utf8",
)

console.log("\n✅ Assets vidéo + plumes détourées prêts")
