/**
 * Exporte les 4 posts social BotoSchool en PNG (1080×1350 + 1080×1080).
 * Prérequis : npm run dev (http://localhost:3000)
 * Usage : npm run social:export
 */

import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "deliverables", "social-posts")

const BASE = process.env.SOCIAL_BASE_URL || "http://localhost:3000"

const POSTS = [
  { id: 1, slug: "probleme" },
  { id: 2, slug: "solution" },
  { id: 3, slug: "intelligent" },
  { id: 4, slug: "demo" },
]

const FORMATS = [
  { key: "feed", width: 1080, height: 1350 },
  { key: "square", width: 1080, height: 1080 },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitForServer(maxAttempts = 40) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${BASE}/social-botoschool/export?post=1&format=feed`, { redirect: "follow" })
      if (res.status < 500) return true
    } catch {
      // retry
    }
    await sleep(2000)
  }
  return false
}

async function main() {
  mkdirSync(outDir, { recursive: true })

  console.log(`Attente du serveur ${BASE}…`)
  const up = await waitForServer()
  if (!up) {
    console.error("Serveur inaccessible. Lancez : npm run dev")
    process.exit(1)
  }

  const browser = await chromium.launch({ headless: true })
  const exported = []

  for (const format of FORMATS) {
    const context = await browser.newContext({
      viewport: { width: format.width + 40, height: format.height + 40 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()

    for (const post of POSTS) {
      const url = `${BASE}/social-botoschool/export?post=${post.id}&format=${format.key}`
      console.log(`Export Post ${post.id} (${format.key})…`)

      await page.goto(url, { waitUntil: "networkidle" })
      await page.waitForSelector("[data-social-post-frame]", { timeout: 30000 })
      await sleep(800)

      const frame = page.locator("[data-social-post-frame]")
      const filename = `botoschool-post-${post.id}-${post.slug}-${format.key}.png`
      const filepath = join(outDir, filename)

      await frame.screenshot({ path: filepath, type: "png" })
      exported.push(filepath)
      console.log(`  ✓ ${filename}`)
    }

    await context.close()
  }

  await browser.close()

  // Captions text file
  const captionsPath = join(outDir, "captions.txt")
  const captionsRes = await fetch(`${BASE}/social-botoschool`)
  void captionsRes

  writeFileSync(
    captionsPath,
    `# Captions BotoSchool — copier depuis lib/social-botoschool/posts.ts\n# Fichiers PNG générés le ${new Date().toISOString()}\n\n${exported.map((f) => f.replace(/\\/g, "/")).join("\n")}\n`,
    "utf8",
  )

  console.log(`\n${exported.length} PNG exportés dans :\n${outDir}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
