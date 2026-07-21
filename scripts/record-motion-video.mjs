/**
 * Enregistre la page motion BotoSchool (~60 s) en MP4 1920×1080.
 * Prérequis : npm run dev (http://localhost:3000)
 * Usage : npm run video:motion
 */

import { chromium } from "@playwright/test"
import { spawnSync } from "node:child_process"
import { mkdirSync, readdirSync, statSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import ffmpegStatic from "ffmpeg-static"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "deliverables")
const rawDir = join(outDir, "motion-video-raw")
const outputMp4 = join(outDir, "botoschool-motion-1min.mp4")

const BASE = process.env.MOTION_BASE_URL || "http://localhost:3000"
const DURATION_SEC = Number(process.env.MOTION_DURATION_SEC || 62)
const WIDTH = 1920
const HEIGHT = 1080

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer(maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE}/motion-botoschool?record=1`, { redirect: "follow" })
      if (res.status < 500) return true
    } catch {
      // retry
    }
    await sleep(2000)
  }
  return false
}

function findLatestWebm(dir) {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, m: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m)
  return files[0] ? join(dir, files[0].f) : null
}

function resolveFfmpeg() {
  if (ffmpegStatic && existsSync(ffmpegStatic)) return ffmpegStatic
  if (process.env.PLAYWRIGHT_FFMPEG && existsSync(process.env.PLAYWRIGHT_FFMPEG)) {
    return process.env.PLAYWRIGHT_FFMPEG
  }
  const local = join(process.env.LOCALAPPDATA || "", "ms-playwright", "ffmpeg-1011", "ffmpeg.exe")
  if (existsSync(local)) return local
  return "ffmpeg"
}

function convertToMp4(webmPath) {
  const ffmpeg = resolveFfmpeg()
  if (!ffmpeg || ffmpeg === "ffmpeg") {
    console.warn("ffmpeg introuvable — copie du WebM brut.")
    return null
  }
  const result = spawnSync(
    ffmpeg,
    [
      "-y",
      "-i",
      webmPath,
      "-t",
      String(DURATION_SEC),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "slow",
      "-crf",
      "18",
      "-movflags",
      "+faststart",
      outputMp4,
    ],
    { stdio: "inherit", shell: false },
  )
  if (result.status !== 0) {
    throw new Error(`Conversion ffmpeg échouée (${ffmpeg})`)
  }
  return outputMp4
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  mkdirSync(rawDir, { recursive: true })

  console.log(`Attente du serveur ${BASE}…`)
  const up = await waitForServer()
  if (!up) {
    console.error("Serveur inaccessible. Lancez : npm run dev")
    process.exit(1)
  }

  console.log(`Enregistrement motion ${WIDTH}×${HEIGHT} (${DURATION_SEC} s)…`)
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    recordVideo: {
      dir: rawDir,
      size: { width: WIDTH, height: HEIGHT },
    },
  })
  const page = await context.newPage()

  await page.goto(`${BASE}/motion-botoschool?record=1`, { waitUntil: "networkidle" })
  await page.waitForSelector("[data-motion-stage]", { timeout: 30000 })
  await sleep(500)

  console.log("Capture en cours…")
  await sleep(DURATION_SEC * 1000)

  const video = page.video()
  await context.close()
  await browser.close()

  const webmPath = video ? await video.path() : findLatestWebm(rawDir)
  if (!webmPath) {
    console.error("Aucune vidéo enregistrée.")
    process.exit(1)
  }

  console.log("Conversion MP4…")
  const mp4 = convertToMp4(webmPath)
  if (mp4) {
    console.log(`\nVidéo motion MP4 : ${mp4}`)
  } else {
    console.log(`\nWebM brut (ffmpeg manquant) : ${webmPath}`)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
