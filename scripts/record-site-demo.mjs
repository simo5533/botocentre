/**
 * Enregistre une démo écran (~60 s) du site BoToSchool.
 * Prérequis : serveur local sur http://localhost:3000 (npm run dev)
 * Usage : node scripts/record-site-demo.mjs
 */

import { chromium } from "@playwright/test"
import { spawnSync } from "node:child_process"
import { mkdirSync, readdirSync, statSync, copyFileSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "deliverables")
const rawDir = join(outDir, "screen-demo-raw")
const outputMp4 = join(outDir, "botoschool-demo-ecran-1min.mp4")
const desktopCopy = join(process.env.USERPROFILE || "", "Desktop", "botoschool-demo-ecran-1min.mp4")

const BASE = process.env.DEMO_BASE_URL || "http://localhost:3000"

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer(maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE}/login`, { redirect: "follow" })
      if (res.status < 500) return true
    } catch {
      // retry
    }
    await sleep(2000)
  }
  return false
}

async function login(page, path, email, password, waitUrl) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" })
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)
  await page.click('button[type="submit"]')
  await page.waitForURL(waitUrl, { timeout: 45000 })
  await sleep(1200)
}

async function visit(page, path, pauseMs = 3500) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" })
  await sleep(800)
  await page.mouse.wheel(0, 280)
  await sleep(pauseMs)
}

function findLatestWebm(dir) {
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, m: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.m - a.m)
  return files[0] ? join(dir, files[0].f) : null
}

function resolveFfmpeg() {
  if (process.env.PLAYWRIGHT_FFMPEG && existsSync(process.env.PLAYWRIGHT_FFMPEG)) {
    return process.env.PLAYWRIGHT_FFMPEG
  }
  const local = join(process.env.LOCALAPPDATA || "", "ms-playwright", "ffmpeg-1011", "ffmpeg.exe")
  if (existsSync(local)) return local
  return "ffmpeg"
}

function convertToMp4(webmPath) {
  const ffmpeg = resolveFfmpeg()
  const result = spawnSync(
    ffmpeg,
    [
      "-y",
      "-i",
      webmPath,
      "-t",
      "60",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "fast",
      "-crf",
      "23",
      outputMp4,
    ],
    { stdio: "inherit" },
  )
  if (result.status !== 0) {
    throw new Error("Conversion ffmpeg échouée")
  }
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

  console.log("Enregistrement de la démo écran…")
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    recordVideo: {
      dir: rawDir,
      size: { width: 1366, height: 768 },
    },
  })
  const page = await context.newPage()

  try {
    // Admin — dashboard, trésorerie, galerie, élèves (~35 s)
    await login(page, "/admin/login", "admin@ecole.ma", "admin123", /\/admin\/dashboard/)
    await visit(page, "/admin/dashboard", 4000)
    await visit(page, "/admin/payments", 5000)
    await visit(page, "/admin/gallery", 4000)
    await visit(page, "/admin/students", 4000)

    // Étudiant — dashboard, galerie (~12 s)
    await login(page, "/login", "basma@ecole.ma", "password123", /\/dashboard/)
    await visit(page, "/dashboard", 3500)
    await visit(page, "/dashboard/gallery", 4000)

    // Parent — dashboard (~8 s)
    await login(page, "/parent/login", "parent.ouarid@ecole.ma", "parent123", /\/parent\/dashboard/)
    await visit(page, "/parent/dashboard", 4000)
    await visit(page, "/parent/gallery", 3500)
  } catch (err) {
    console.warn("Parcours partiel (certaines pages peuvent manquer de données):", err.message)
    await sleep(3000)
  }

  const video = page.video()
  await context.close()
  await browser.close()

  const webmPath = video ? await video.path() : findLatestWebm(rawDir)
  if (!webmPath) {
    console.error("Aucune vidéo enregistrée.")
    process.exit(1)
  }

  console.log("Conversion MP4 (max 60 s)…")
  convertToMp4(webmPath)

  try {
    copyFileSync(outputMp4, desktopCopy)
    console.log(`Copie bureau : ${desktopCopy}`)
  } catch {
    // ignore
  }

  console.log(`\nVidéo démo écran : ${outputMp4}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
