import { chromium } from "@playwright/test"
import { mkdirSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const out = join(root, "video", "botoschool-motion-30s", ".build-tmp", "debug-frames")
mkdirSync(out, { recursive: true })

const BASE = process.env.REEL_BASE_URL || "http://localhost:3000"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
await page.goto(`${BASE}/reels-botoschool?record=1&build=v8`, { waitUntil: "networkidle", timeout: 90000 })
await page.waitForSelector("[data-reel-ready='1']", { timeout: 30000 })
await sleep(1200)

for (const [label, waitMs] of [
  ["0s", 0],
  ["2s", 2000],
  ["8s", 6000],
  ["27s", 19000],
]) {
  if (waitMs > 0) await sleep(waitMs)
  await page.screenshot({ path: join(out, `capture-${label}.png`) })
  const info = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll("img")].map((i) => ({
      src: i.getAttribute("src")?.slice(0, 80),
      nw: i.naturalWidth,
      nh: i.naturalHeight,
      w: i.width,
      h: i.height,
    }))
    const hasGuide = !!document.querySelector("[data-plume-guide]")
    const hasBrandBg = !!document.querySelector("[data-brand-bg]")
    const version = document.querySelector("[data-reel-version]")?.textContent ?? "none"
    return { imgs: imgs.slice(0, 12), hasGuide, hasBrandBg, version }
  })
  console.log(label, JSON.stringify(info, null, 2))
}

await browser.close()
console.log("Screenshots:", out)
