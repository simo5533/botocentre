/**
 * Génère une vidéo promo BoToSchool (~60 s) — fichier standalone, non intégré au site.
 * Usage: node scripts/generate-promo-video.mjs
 */

import { spawnSync } from "node:child_process"
import { mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import ffmpegPath from "ffmpeg-static"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "deliverables")
const tmpDir = join(outDir, ".video-tmp")
const output = join(outDir, "botoschool-promo-1min.mp4")

const FONT =
  process.platform === "win32"
    ? "C\\\\:/Windows/Fonts/segoeui.ttf"
    : "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

const SLIDES = [
  {
    color: "0x0B3A67",
    title: "BoToSchool",
    subtitle: "Votre portail scolaire connecte",
  },
  {
    color: "0x1D4ED8",
    title: "Eleves et parents",
    subtitle: "Notes, absences, transport, galerie",
  },
  {
    color: "0x2563EB",
    title: "Administration",
    subtitle: "Tresorerie, classes, bulletins",
  },
  {
    color: "0x1E40AF",
    title: "Communication",
    subtitle: "Messages, orientation, calendrier",
  },
  {
    color: "0x0B3A67",
    title: "Assistant IA",
    subtitle: "Guide vocal pour admin et eleves",
  },
  {
    color: "0x1D6FFF",
    title: "BoToSchool",
    subtitle: "Simplifiez la vie scolaire",
  },
]

function runFfmpeg(args) {
  const result = spawnSync(ffmpegPath, args, { stdio: "inherit", shell: false })
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed: ${args.join(" ")}`)
  }
}

function escapeDrawtext(text) {
  return text.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "\\'")
}

function createSlide(index, slide) {
  const file = join(tmpDir, `slide-${index}.mp4`)
  const title = escapeDrawtext(slide.title)
  const subtitle = escapeDrawtext(slide.subtitle)
  const vf = [
    `drawtext=fontfile='${FONT}':text='${title}':fontsize=72:fontcolor=white:x=(w-text_w)/2:y=(h/2)-80`,
    `drawtext=fontfile='${FONT}':text='${subtitle}':fontsize=36:fontcolor=0xEAF4FF:x=(w-text_w)/2:y=(h/2)+20`,
  ].join(",")

  runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=${slide.color}:s=1920x1080:d=10`,
    "-vf",
    vf,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    file,
  ])
  return file
}

function main() {
  if (!ffmpegPath) {
    console.error("ffmpeg-static introuvable")
    process.exit(1)
  }

  mkdirSync(outDir, { recursive: true })
  if (existsSync(tmpDir)) rmSync(tmpDir, { recursive: true, force: true })
  mkdirSync(tmpDir)

  console.log("Generation des slides (6 x 10 s)...")
  const files = SLIDES.map((slide, i) => createSlide(i, slide))

  const listFile = join(tmpDir, "concat.txt")
  const listContent = files.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n")
  writeFileSync(listFile, listContent, "utf8")

  console.log("Assemblage final (~60 s)...")
  runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", output])

  rmSync(tmpDir, { recursive: true, force: true })
  console.log(`\nVideo creee : ${output}`)
}

main()
