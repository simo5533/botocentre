import { chromium } from "@playwright/test"

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
page.on("console", (m) => console.log("CONSOLE", m.type(), m.text()))
page.on("pageerror", (e) => console.log("PAGEERR", e.message))

const res = await page.goto("http://localhost:3000/admin/login", {
  waitUntil: "networkidle",
  timeout: 60000,
})
console.log("status", res?.status(), "url", page.url())
await page.waitForTimeout(5000)

const emailCount = await page.locator('input[type="email"]').count()
console.log("email inputs", emailCount)
console.log("title", await page.title())

if (emailCount === 0) {
  const html = await page.content()
  console.log(html.slice(0, 3000))
}

await browser.close()
