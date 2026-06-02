/**
 * Extrait uniquement les décorations (plume, constellation, vagues) depuis la maquette.
 */
import sharp from "sharp"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, "..")
const src = path.join(root, "public", "admin-mockup-source.png")
const out = path.join(root, "public")

const { width: W, height: H } = await sharp(src).metadata()
console.log("Mockup:", W, "x", H)

const crops = {
  "admin-feather-hero.png": { left: 0.28, top: 0.07, width: 0.72, height: 0.4 },
  "admin-card-decor-ai.png": { left: 0.5, top: 0.19, width: 0.48, height: 0.11 },
  "admin-card-decor-students.png": { left: 0.46, top: 0.3, width: 0.52, height: 0.12 },
  "admin-card-decor-attestations.png": { left: 0.38, top: 0.415, width: 0.6, height: 0.125 },
  "admin-card-decor-pending.png": { left: 0.35, top: 0.535, width: 0.63, height: 0.14 },
  "admin-page-sky-gradient.png": { left: 0, top: 0.11, width: 1, height: 0.22 },
}

for (const [name, r] of Object.entries(crops)) {
  const left = Math.max(0, Math.round(r.left * W))
  const top = Math.max(0, Math.round(r.top * H))
  const width = Math.min(W - left, Math.round(r.width * W))
  const height = Math.min(H - top, Math.round(r.height * H))
  await sharp(src).extract({ left, top, width, height }).png().toFile(path.join(out, name))
  console.log("Wrote", name)
}
