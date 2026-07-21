/**
 * Pipeline Reel BotoSchool Premium v2 — 30s · 1080×1920 · 30fps
 * Usage: npm run video:reel
 * Prérequis: npm run dev
 */

import { chromium } from "@playwright/test"
import { spawnSync } from "node:child_process"
import { mkdirSync, writeFileSync, readFileSync, existsSync, copyFileSync, readdirSync, statSync, unlinkSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import ffmpegStatic from "ffmpeg-static"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const outDir = join(root, "video", "botoschool-motion-30s")
const rawDir = join(outDir, ".build-tmp")

const BASE = process.env.REEL_BASE_URL || "http://localhost:3000"
const DURATION_SEC = 30
const WIDTH = 1080
const HEIGHT = 1920
const FPS = 30
const TARGET_LUFS = -15

const VOICEOVER_PATH = join(outDir, "voiceover.mp3")
const VOICEOVER_WAV_PATH = join(outDir, "voiceover.wav")
const MUSIC_PATH = join(outDir, "music-bed.mp3")
const SFX_PATH = join(outDir, "sfx-layer.mp3")
const VIDEO_RAW = join(rawDir, "visual.webm")
const FINAL_MP4 = join(outDir, "final-video.mp4")
const COVER_PNG = join(outDir, "cover-botoschool.png")
const SRT_PATH = join(outDir, "subtitles.srt")
const SCRIPT_PATH = join(outDir, "script-voiceover.txt")

const VOICEOVER_SCRIPT = `Encore WhatsApp, Excel et papiers pour gérer votre école ?
Résultat : communication dispersée, suivi compliqué, et trop de tâches manuelles.
Avec BotoSchool, toute la gestion scolaire est centralisée dans une seule plateforme intelligente.
Administration, parents, élèves et professeurs restent connectés, avec notifications, suivi scolaire et transport live.
Vous gagnez du temps, vous pilotez mieux, et votre école devient plus fluide, plus moderne, plus organisée.
BotoSchool, le portail intelligent des écoles privées au Maroc. Demandez une démonstration.`

const SUBTITLE_CUES = [
  { start: 0, end: 3000, text: "Encore WhatsApp, Excel et papiers pour gérer votre école ?", highlight: ["WhatsApp", "Excel", "papiers"] },
  { start: 3000, end: 8000, text: "Résultat : communication dispersée, suivi compliqué, et trop de tâches manuelles.", highlight: ["communication dispersée", "suivi compliqué", "tâches manuelles"] },
  { start: 8000, end: 13000, text: "Avec BotoSchool, toute la gestion scolaire est centralisée dans une seule plateforme intelligente.", highlight: ["BotoSchool", "centralisée", "plateforme intelligente"] },
  { start: 13000, end: 21000, text: "Administration, parents, élèves et professeurs restent connectés, avec notifications, suivi scolaire et transport live.", highlight: ["parents", "professeurs", "élèves", "transport live", "suivi scolaire"] },
  { start: 21000, end: 27000, text: "Vous gagnez du temps, vous pilotez mieux, et votre école devient plus fluide, plus moderne, plus organisée.", highlight: ["temps", "pilotez", "fluide", "moderne", "organisée"] },
  { start: 27000, end: 30000, text: "BotoSchool, le portail intelligent des écoles privées au Maroc. Demandez une démonstration.", highlight: ["BotoSchool", "portail intelligent", "Maroc", "démonstration"] },
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: false, ...opts })
  if (r.status !== 0) throw new Error(`Command failed: ${cmd} ${args.join(" ")}`)
}

function ffmpeg(...args) {
  run(ffmpegStatic, args)
}

/** Vérifie qu'un fichier audio est lisible par ffmpeg (évite voiceover.mp3 vide/corrompu) */
function isValidAudio(filePath) {
  if (!existsSync(filePath)) return false
  try {
    if (statSync(filePath).size < 512) return false
  } catch {
    return false
  }
  const r = spawnSync(ffmpegStatic, ["-v", "error", "-i", filePath, "-f", "null", "-"], { encoding: "utf8" })
  return r.status === 0
}

function convertWavToVoiceoverMp3(wavPath) {
  ffmpeg("-y", "-i", wavPath, "-af", "apad=pad_dur=30,atrim=0:30", VOICEOVER_PATH)
  if (!isValidAudio(VOICEOVER_PATH)) throw new Error(`Conversion voix off échouée: ${VOICEOVER_PATH}`)
  console.log("✓ voiceover.mp3 (converti depuis WAV)")
}

function generateSilenceVoiceover() {
  ffmpeg("-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(DURATION_SEC), VOICEOVER_PATH)
  console.log("✓ voiceover.mp3 (silence placeholder)")
}

function generateVoiceoverSapi() {
  const wavTmp = join(rawDir, "voiceover-sapi.wav")
  const psScript = join(rawDir, "vo-tts.ps1")
  writeFileSync(
    psScript,
    `Add-Type -AssemblyName System.Speech\n$s = New-Object System.Speech.Synthesis.SpeechSynthesizer\n$s.Rate = 1\n$s.SetOutputToWaveFile('${wavTmp.replace(/'/g, "''")}')\n$s.Speak(@'\n${VOICEOVER_SCRIPT}\n'@)\n$s.Dispose()`,
    "utf8",
  )
  run("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psScript])
  convertWavToVoiceoverMp3(wavTmp)
  console.log("✓ voiceover.mp3 (Windows SAPI)")
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/reels-botoschool?record=1`)
      if (res.status < 500) return true
    } catch {
      /* retry */
    }
    await sleep(2000)
  }
  return false
}

function writeSubtitles() {
  const toTime = (ms) => {
    const h = String(Math.floor(ms / 3600000)).padStart(2, "0")
    const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2, "0")
    const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")
    const msP = String(ms % 1000).padStart(3, "0")
    return `${h}:${m}:${s},${msP}`
  }

  const srtBody = SUBTITLE_CUES.map((cue, i) =>
    `${i + 1}\n${toTime(cue.start)} --> ${toTime(cue.end)}\n${cue.text}\n`,
  ).join("\n")
  writeFileSync(SRT_PATH, srtBody, "utf8")

  // SRT mot par mot — synchronisation fine pour montage / burn-in
  const wordSrtPath = join(outDir, "subtitles-word-by-word.srt")
  let wordIdx = 1
  const wordLines = []
  for (const cue of SUBTITLE_CUES) {
    const words = cue.text.split(/(?<=[?.!,])\s+| · /).flatMap((chunk) => {
      if (chunk.includes(" · ")) return chunk.split(" · ")
      return [chunk]
    }).filter(Boolean)
    const dur = cue.end - cue.start
    const msPerWord = dur / Math.max(words.length, 1)
    words.forEach((word, wi) => {
      const wStart = cue.start + wi * msPerWord
      const wEnd = wi === words.length - 1 ? cue.end : cue.start + (wi + 1) * msPerWord
      const hl = cue.highlight?.some((h) => word.includes(h) || h.includes(word.replace(/[?.!,—]/g, "")))
      const display = hl ? `{\\c&H00F8BD38&}${word.trim()}{\\c&HFFFFFF&}` : word.trim()
      wordLines.push(`${wordIdx++}\n${toTime(Math.round(wStart))} --> ${toTime(Math.round(wEnd))}\n${display}\n`)
    })
  }
  writeFileSync(wordSrtPath, wordLines.join("\n"), "utf8")

  writeFileSync(SCRIPT_PATH, VOICEOVER_SCRIPT, "utf8")
  console.log("✓ subtitles.srt + subtitles-word-by-word.srt + script-voiceover.txt")
}

async function generateVoiceover() {
  if (isValidAudio(VOICEOVER_PATH)) {
    console.log("✓ voiceover.mp3 (existant valide)")
    return
  }

  if (existsSync(VOICEOVER_PATH)) {
    console.warn("⚠ voiceover.mp3 invalide ou vide — régénération…")
    unlinkSync(VOICEOVER_PATH)
  }

  if (isValidAudio(VOICEOVER_WAV_PATH)) {
    convertWavToVoiceoverMp3(VOICEOVER_WAV_PATH)
    return
  }

  const apiKey = process.env.ELEVENLABS_API_KEY

  if (apiKey) {
    console.log("Génération voix off ElevenLabs…")
    const voiceId = process.env.ELEVENLABS_VOICE_ID || "XB0fDUnXU5powFXDhCwa"
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: VOICEOVER_SCRIPT,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true },
      }),
    })
    if (!res.ok) throw new Error(`ElevenLabs error: ${res.status}`)
    writeFileSync(VOICEOVER_PATH, Buffer.from(await res.arrayBuffer()))
    if (isValidAudio(VOICEOVER_PATH)) {
      console.log("✓ voiceover.mp3 (ElevenLabs)")
      return
    }
    console.warn("⚠ ElevenLabs a produit un fichier invalide — fallback…")
    if (existsSync(VOICEOVER_PATH)) unlinkSync(VOICEOVER_PATH)
  }

  console.log("ElevenLabs absent — fallback edge-tts…")
  const txtTmp = join(rawDir, "vo.txt")
  writeFileSync(txtTmp, VOICEOVER_SCRIPT, "utf8")
  try {
    run("edge-tts", [
      "--voice",
      "fr-FR-VivienneMultilingualNeural",
      "--rate=+3%",
      "--file",
      txtTmp,
      "--write-media",
      VOICEOVER_PATH,
    ])
    if (isValidAudio(VOICEOVER_PATH)) {
      console.log("✓ voiceover.mp3 (edge-tts)")
      return
    }
    if (existsSync(VOICEOVER_PATH)) unlinkSync(VOICEOVER_PATH)
    throw new Error("edge-tts output invalid")
  } catch {
    console.warn("edge-tts indisponible — fallback Windows SAPI…")
    try {
      generateVoiceoverSapi()
      return
    } catch {
      console.warn("SAPI indisponible — silence placeholder")
      generateSilenceVoiceover()
    }
  }
}

function generateMusicBed() {
  console.log("Génération musique ambient premium…")
  ffmpeg(
    "-y",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=110:duration=30",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=220:duration=30",
    "-f",
    "lavfi",
    "-i",
    "anoisesrc=color=pink:duration=30:sample_rate=44100",
    "-filter_complex",
    "[0:a]volume=0.025[a0];[1:a]volume=0.015[a1];[2:a]lowpass=f=300,volume=0.012[a2];[a0][a1][a2]amix=inputs=3:duration=first,volume=1.5,afade=t=in:st=0:d=1.5,afade=t=out:st=27.5:d=2.5,lowpass=f=800",
    MUSIC_PATH,
  )
  console.log("✓ music-bed.mp3")
}

/** SFX : whoosh, clicks UI, data pulse, impacts — synchronisés aux transitions */
function generateSfxLayer() {
  console.log("Génération sound design (SFX)…")
  const tmp = join(rawDir, "sfx-parts")
  mkdirSync(tmp, { recursive: true })

  const mk = (name, lavfiInput, afFilter, dur = 0.4) => {
    const p = join(tmp, `${name}.wav`)
    ffmpeg("-y", "-f", "lavfi", "-i", lavfiInput, "-af", afFilter, "-t", String(dur), p)
    return p
  }

  const whoosh = mk(
    "whoosh",
    "anoisesrc=color=white:duration=0.35:sample_rate=44100",
    "lowpass=f=1200,volume=0.35,afade=t=in:st=0:d=0.02,afade=t=out:st=0.2:d=0.15",
    0.35,
  )
  const click = mk(
    "click",
    "sine=frequency=1800:duration=0.08:sample_rate=44100",
    "volume=0.25,afade=t=out:st=0.02:d=0.06",
    0.08,
  )
  const impact = mk(
    "impact",
    "sine=frequency=80:duration=0.25:sample_rate=44100",
    "volume=0.4,afade=t=out:st=0.05:d=0.2",
    0.25,
  )
  const pulse = mk(
    "pulse",
    "sine=frequency=440:duration=0.3:sample_rate=44100",
    "tremolo=f=8:d=0.6,volume=0.2,afade=t=out:st=0.15:d=0.15",
    0.3,
  )

  const notif = mk(
    "notif",
    "sine=frequency=880:duration=0.15:sample_rate=44100",
    "volume=0.18,afade=t=in:st=0:d=0.01,afade=t=out:st=0.08:d=0.07",
    0.15,
  )

  // Timeline SFX (ms) — synchronisé aux transitions et micro-scènes
  const events = [
    [impact, 0],
    [notif, 800],
    [notif, 1400],
    [notif, 1800],
    [whoosh, 2000],
    [whoosh, 3000],
    [click, 3000],
    [click, 4500],
    [click, 6000],
    [whoosh, 7400],
    [whoosh, 8000],
    [pulse, 9000],
    [impact, 10000],
    [pulse, 11200],
    [whoosh, 13000],
    [click, 13700],
    [click, 14500],
    [click, 16100],
    [notif, 19000],
    [whoosh, 21000],
    [click, 21000],
    [click, 21800],
    [click, 22600],
    [click, 23400],
    [click, 24200],
    [whoosh, 26000],
    [impact, 27000],
    [pulse, 29600],
  ]

  const inputs = events.flatMap(([file]) => ["-i", file])
  const filters = events
    .map(([, delayMs], i) => `[${i}:a]adelay=${delayMs}|${delayMs},volume=0.85[s${i}]`)
    .join(";")
  const mixInputs = events.map((_, i) => `[s${i}]`).join("")

  ffmpeg(
    "-y",
    ...inputs,
    "-filter_complex",
    `${filters};${mixInputs}amix=inputs=${events.length}:duration=longest:dropout_transition=0,apad=pad_dur=30`,
    "-t",
    "30",
    SFX_PATH,
  )
  console.log("✓ sfx-layer.mp3")
}

async function recordVisual() {
  console.log(`Enregistrement visuel ${WIDTH}×${HEIGHT} @ ${FPS}fps (${DURATION_SEC}s)…`)
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: { width: WIDTH, height: HEIGHT } },
  })
  const page = await context.newPage()
  await page.goto(`${BASE}/reels-botoschool?record=1`, { waitUntil: "domcontentloaded" })
  await page.waitForSelector("[data-reel-stage]", { timeout: 30000 })
  await page.waitForSelector('[data-reel-ready="1"]', { timeout: 10000 })
  await sleep(50)
  await sleep(DURATION_SEC * 1000)
  const video = page.video()
  await context.close()
  await browser.close()
  if (video) {
    const p = await video.path()
    if (existsSync(p)) copyFileSync(p, VIDEO_RAW)
  }
  const webm = readdirSync(rawDir).find((f) => f.endsWith(".webm"))
  if (!webm) throw new Error("Aucune vidéo enregistrée")
  return join(rawDir, webm)
}

async function captureCover() {
  console.log("Capture cover…")
  try {
    const browser = await chromium.launch({ headless: true })
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } })
    await page.goto(`${BASE}/reels-botoschool/cover`, { waitUntil: "domcontentloaded", timeout: 45000 })
    await page.waitForSelector("[data-reel-cover]", { timeout: 15000 })
    await sleep(800)
    await page.locator("[data-reel-cover]").screenshot({ path: COVER_PNG, type: "png" })
    await browser.close()
    console.log("✓ cover-botoschool.png")
  } catch (e) {
    console.warn("⚠ cover non capturée — conservation cover existante si présente:", e.message)
  }
}

function ffprobeDuration(filePath) {
  const r = spawnSync(ffmpegStatic, ["-i", filePath], { encoding: "utf8" })
  const text = `${r.stderr || ""}${r.stdout || ""}`
  const m = text.match(/Duration:\s(\d+):(\d+):(\d+\.\d+)/)
  if (!m) return DURATION_SEC
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

function compositeFinal(webmPath) {
  console.log("Composition finale MP4 (loudnorm -15 LUFS)…")
  const hasVo = isValidAudio(VOICEOVER_PATH)
  const hasMusic = isValidAudio(MUSIC_PATH)
  const hasSfx = isValidAudio(SFX_PATH)

  if (!hasVo) console.warn("⚠ voiceover.mp3 absent/invalide — export sans voix off")

  // Playwright enregistre depuis l'ouverture du navigateur — garder les 30 dernières secondes
  const rawDuration = ffprobeDuration(webmPath)
  const trimStart = Math.max(0, rawDuration - DURATION_SEC - 0.2)

  const inputs = ["-y", "-ss", String(trimStart), "-i", webmPath]
  if (hasVo) inputs.push("-i", VOICEOVER_PATH)
  if (hasMusic) inputs.push("-i", MUSIC_PATH)
  if (hasSfx) inputs.push("-i", SFX_PATH)

  let filter = ""
  let idx = 1
  const parts = []

  if (hasVo) {
    parts.push(`[${idx}:a]volume=1.0,apad=pad_dur=30[vo]`)
    idx++
  }
  if (hasMusic) {
    parts.push(`[${idx}:a]volume=0.14,apad=pad_dur=30[mu]`)
    idx++
  }
  if (hasSfx) {
    parts.push(`[${idx}:a]volume=0.55,apad=pad_dur=30[sfx]`)
    idx++
  }

  const mixLabels = []
  if (hasVo) mixLabels.push("[vo]")
  if (hasMusic) mixLabels.push("[mu]")
  if (hasSfx) mixLabels.push("[sfx]")

  if (mixLabels.length) {
    filter = `${parts.join(";")};${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=2,` +
      `loudnorm=I=${TARGET_LUFS}:TP=-1.0:LRA=11[aout]`
  }

  const args = [
    ...inputs,
    "-map",
    "0:v",
    ...(filter ? ["-filter_complex", filter, "-map", "[aout]"] : []),
    "-ss",
    "0",
    "-t",
    String(DURATION_SEC),
    "-r",
    String(FPS),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "slow",
    "-crf",
    "15",
    "-b:v",
    "8M",
    "-maxrate",
    "10M",
    "-bufsize",
    "16M",
    ...(filter ? ["-c:a", "aac", "-b:a", "192k"] : ["-an"]),
    "-movflags",
    "+faststart",
    FINAL_MP4,
  ]

  ffmpeg(...args)
  console.log("✓ final-video.mp4")
}

function writeDeliverables() {
  writeFileSync(
    join(outDir, "storyboard-premium.md"),
    `# Storyboard Premium — BotoSchool Reel 30s · 9:16 · Motion Design SaaS

> Direction : bleu nuit #010812 · glow cyan #38BDF8 · glass morphism · profondeur 3D · jamais d'écran vide

---

## SCÈNE 1 — HOOK (0:00–0:03)

| Élément | Détail |
|---------|--------|
| **Visuel** | Chaos administratif : WhatsApp, Excel, papiers, appels, absences, retards, bulletins, transport. Pop-ups notifications. Assets : \`problem-scenes/*.png\` |
| **Texte écran** | « Votre école perd du temps chaque jour. » |
| **Voix off** | « Encore WhatsApp, Excel et papiers pour gérer votre école ? » |
| **Animation** | Entrée rapide stagger · cartes superposées · shake contrôlé · motion blur · particules fond |
| **SFX** | Impact 0s · notifications 0.8s / 1.6s |
| **Transition sortie** | Swipe blur + zoom out léger → scène 2 |

---

## SCÈNE 2 — PROBLÈMES (0:03–0:08)

| Élément | Détail |
|---------|--------|
| **Visuel** | 3 cartes glass avec icônes : Communication lente · Suivi compliqué · Organisation lourde |
| **Voix off** | « Communication lente, suivi complexe, organisation lourde… » |
| **Animation** | Push latéral · impact spring · orbes fantômes en mouvement · fond animé permanent |
| **SFX** | Click UI à 3s / 5s / 6.5s |
| **Transition sortie** | Whoosh préparation → aspiration scène 3 |

---

## SCÈNE 3 — TRANSFORMATION (0:08–0:13)

| Élément | Détail |
|---------|--------|
| **Visuel** | Chaos aspiré vers le centre → morphing dashboard BotoSchool (\`ui-screens/dashboard-admin.png\`) |
| **Texte écran** | « BotoSchool centralise tout. » |
| **Voix off** | « BotoSchool centralise et modernise la gestion de votre établissement. » |
| **Animation** | Aspiration · glow cyan · data lines · particules · zoom caméra · micro glitch IA 10–11.5s |
| **SFX** | Whoosh 8s · data pulse 10.5s |
| **Transition sortie** | Zoom caméra + pulse → plateforme |

---

## SCÈNE 4 — PLATEFORME (0:13–0:21)

| Élément | Détail |
|---------|--------|
| **Visuel** | 4 cartes UI connectées : Admin · Parents · Professeurs · Élèves. Micro-scènes : notif parent, dashboard admin, suivi prof, transport live |
| **Voix off** | « Administration, parents, élèves et professeurs : une seule plateforme. » |
| **Animation** | Floating cards · parallax · lignes cyan pulsantes · points de données · icônes allumées |
| **SFX** | Data pulse 13s · notification parent 15.5s |
| **Transition sortie** | Swipe doux + click → bénéfices |

---

## SCÈNE 5 — BÉNÉFICES (0:21–0:27)

| Élément | Détail |
|---------|--------|
| **Visuel** | 5 bénéfices (~1s chacun) : Gain de temps · Communication fluide · Transport live · Suivi scolaire clair · Pilotage intelligent |
| **Voix off** | « Gagnez du temps, améliorez la communication et pilotez mieux votre école. » |
| **Animation** | Push transition · glow actif · ring cyan · rythme dynamique |
| **SFX** | Click UI à chaque bénéfice (21s → 25.8s) |
| **Transition sortie** | Glow reveal → CTA |

---

## SCÈNE 6 — CTA (0:27–0:30)

| Élément | Détail |
|---------|--------|
| **Visuel** | Logo BotoSchool + plume IA (\`brand/plume-ia.png\`) + dashboard flou arrière-plan |
| **Texte écran** | BotoSchool · Le portail intelligent des écoles privées au Maroc · Demandez une démonstration |
| **Voix off** | « BotoSchool, pensé pour les écoles privées au Maroc. » |
| **Animation** | Logo reveal premium · plume draw clip-path · glow final · fade musique |
| **SFX** | Impact logo 27s |

---

## Transitions autorisées
Zoom in rapide · Morphing chaos→solution · Swipe doux · Push bénéfices · Micro glitch IA (reveal BotoSchool uniquement)

## Interdits
PowerPoint · glitch excessif · rotations inutiles · zooms agressifs · blocs noirs · zones vides · musique > voix
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "prompts-runway-kling.md"),
    `# Prompts Runway Gen-3 / Kling — Image-to-Video · BotoSchool 9:16

**Réglages recommandés :** 9:16 · 5s clip · motion 6/10 · camera subtle · seed fixe par scène

---

## Scène 1 — Hook (0–3s)
**Image source :** \`problem-scenes/whatsapp-ecole.png\` + composite chaos
**Prompt :** Organized chaos of floating UI elements: WhatsApp chat bubbles, green Excel spreadsheet, paper documents, phone call icons, absence alerts, school delay notifications. Dark premium blue night background #010812 with cyan glow particles #38BDF8. Vertical 9:16, cinematic motion design, controlled camera shake, elements flying in from edges, SaaS commercial style, depth of field, soft motion blur.
**Negative :** white background, static slide, PowerPoint, text watermark, low quality, cartoon

## Scène 2 — Problèmes (3–8s)
**Prompt :** Three frosted glass cards appearing one by one with soft impact: slow communication icon, complex tracking chart, heavy organization folder. Premium blue gradient background, cyan accent lighting, vertical motion graphics, smooth spring animation, subtle parallax, never empty frame.
**Negative :** flat 2D, harsh cuts, gaming UI, neon overload

## Scène 3 — Solution (8–13s)
**Image source :** \`ui-screens/dashboard-admin.png\`
**Prompt :** Problem cards sucked into a bright BotoSchool dashboard interface. Data flow lines in cyan connecting elements. Dashboard UI builds itself with glowing modules. Modern SaaS product reveal, depth and parallax, vertical 9:16, subtle AI micro-glitch at reveal moment only.
**Negative :** aggressive glitch, rotation spin, empty screen

## Scène 4 — Plateforme (13–21s)
**Image source :** grid 2×2 ui-screens
**Prompt :** Four connected UI cards: Administration dashboard, Parents notification popup, Teachers student tracking, Students live transport map. Camera slowly zooms, connection lines pulse between cards. Premium glass morphism, blue/cyan brand colors, vertical motion design, data dots traveling between cards.
**Negative :** disconnected cards, static screenshot, PowerPoint grid

## Scène 5 — Bénéfices (21–27s)
**Prompt :** Animated premium checklist lighting up one by one: time saved clock, smooth communication chat, live school transport bus, smart piloting chart, clear academic tracking. Each item glows cyan when activated. Clean SaaS motion graphics vertical, push transitions ~1s each.
**Negative :** long text blocks, black subtitle bars

## Scène 6 — CTA (27–30s)
**Image source :** \`brand/logo-botoschool.png\` + \`brand/plume-ia.png\`
**Prompt :** BotoSchool logo reveal on white card, AI feather plume drawing itself, dashboard blurred in background, cyan glow finale, call-to-action button glow. Premium startup commercial ending, vertical 9:16, Morocco school tech aesthetic.
**Negative :** generic stock school, watermark, slow fade in from black
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "prompts-images.md"),
    `# Prompts Images — Midjourney / Flux / DALL-E

Style global : premium SaaS motion design, bleu nuit #010812, glow cyan #38BDF8, glass morphism, vertical 9:16, no text watermark.

1. **Chaos hook** — Floating WhatsApp, Excel, papers, phone calls around empty center, dark blue gradient, cyan particles
2. **Problem card 1** — Frosted glass card "Communication lente", message icon, premium UI
3. **Problem card 2** — Frosted glass card "Suivi compliqué", chart icon
4. **Problem card 3** — Frosted glass card "Organisation lourde", folder icon
5. **BotoSchool dashboard** — Bright admin dashboard mockup, blue/cyan, school management SaaS
6. **Platform grid** — 2x2 grid of role cards: admin, parents, students, teachers
7. **Transport live** — Mini map with school bus icon, live tracking UI
8. **Benefits list** — Premium vertical list with icons, cyan glow accents
9. **CTA finale** — BotoSchool logo on white, AI feather, demo button, Morocco premium school tech
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "sound-design-plan.md"),
    `# Plan Sound Design — BotoSchool Reel 30s

## Mix cible
- **Niveau final :** -15 LUFS (plage -14 à -16)
- **True peak :** -1.0 dBTP max

## Couches audio
| Couche | Volume relatif | Description |
|--------|----------------|-------------|
| Voix off | 100% | FR premium, claire, rythme dynamique |
| Musique bed | 14% | Pad ambient 110/220 Hz + bruit rose filtré |
| SFX | 55% | Whoosh, clicks, pulse, impacts |

## SFX par scène (timeline complète)
| Timecode | SFX | Usage |
|----------|-----|-------|
| 0:00 | Impact doux | Entrée hook — frame 0, pas d'écran noir |
| 0:00.8 | Notification | Pop-up chaos WhatsApp |
| 0:01.6 | Notification | 2e alerte absences |
| 0:03 | Click UI | Carte Communication lente |
| 0:05 | Click UI | Carte Suivi compliqué |
| 0:06.5 | Click UI | Carte Organisation lourde |
| 0:08 | Whoosh | Transition aspiration → solution |
| 0:10.5 | Data pulse | Lignes lumineuses transformation |
| 0:13 | Data pulse | Connexion plateforme |
| 0:15.5 | Notification | Parent reçoit alerte |
| 0:21–0:26 | Click UI ×5 | Chaque bénéfice (~1.2s intervalle) |
| 0:27 | Impact + fade musique | CTA logo reveal |

## Musique
- Entrée fade 1.5s
- Sortie fade 2.5s à 27.5s
- Lowpass 800 Hz pour laisser place à la voix
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "montage-structure.md"),
    `# Structure Montage — CapCut / Premiere / After Effects

## Projet
- **Résolution :** 1080×1920 (ou 2160×3840 4K)
- **FPS :** 30
- **Durée :** 30:00 exact

## Pistes
1. **V1 Video** — Compositions motion (ou MP4 enregistré)
2. **A1 VO** — voiceover.mp3
3. **A2 Music** — music-bed.mp3 (-18 dB)
4. **A3 SFX** — sfx-layer.mp3 (-12 dB)
5. **T1 Subtitles** — subtitles.srt (style dynamique, pas de bloc noir)

## Markers
- M1 0:00 Hook
- M2 0:03 Problèmes
- M3 0:08 Solution
- M4 0:13 Plateforme
- M5 0:21 Bénéfices
- M6 0:27 CTA

## Effets recommandés
- Transitions : Optical Flow morph 8 frames ou swipe blur
- Texte : mots clés cyan #38BDF8, ombre portée légère
- Caméra : ease in/out zoom 102%–108% par scène
- Export : H.264 High Profile, CRF 15–18, AAC 192k
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "ffmpeg-export.md"),
    `# Commande FFmpeg — Export Final Social

## Export standard 1080×1920 @ 30fps
\`\`\`bash
ffmpeg -y -i visual.webm -i voiceover.mp3 -i music-bed.mp3 -i sfx-layer.mp3 \\
  -filter_complex "[1:a]volume=1.0[vo];[2:a]volume=0.14[mu];[3:a]volume=0.55[sfx];[vo][mu][sfx]amix=inputs=3:duration=first,loudnorm=I=-15:TP=-1.0:LRA=11[aout]" \\
  -map 0:v -map "[aout]" -ss 0 -t 30 -r 30 \\
  -c:v libx264 -pix_fmt yuv420p -preset slow -crf 15 -b:v 8M -maxrate 10M -bufsize 16M \\
  -c:a aac -b:a 192k -movflags +faststart \\
  final-video.mp4
\`\`\`

## Export 4K vertical (2160×3840)
\`\`\`bash
ffmpeg -y -i final-video.mp4 -vf "scale=1080:1920:flags=lanczos,scale=2160:3840:flags=lanczos" \\
  -c:v libx264 -crf 16 -preset slow -c:a copy final-video-4k.mp4
\`\`\`

## Burn-in sous-titres (optionnel)
\`\`\`bash
ffmpeg -y -i final-video.mp4 -vf "subtitles=subtitles.srt:force_style='FontName=Arial Bold,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=1'" \\
  -c:a copy final-video-subbed.mp4
\`\`\`

## Validation loudness
\`\`\`bash
ffmpeg -i final-video.mp4 -af loudnorm=print_format=json -f null -
\`\`\`
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "liste-plans.md"),
    `# Liste complète des plans — BotoSchool Reel 30s

| ID | Scène | Timecode | Plan |
|----|-------|----------|------|
| 1A | Hook | 0:00–0:01 | Fond bleu nuit + particules — chaos entre |
| 1B | Hook | 0:01–0:02 | WhatsApp + Excel + pop-ups notifications |
| 1C | Hook | 0:02–0:03 | Titre + transport/absences + shake |
| 2A | Problèmes | 0:03–0:05 | Carte Communication lente |
| 2B | Problèmes | 0:05–0:06.5 | Carte Suivi compliqué |
| 2C | Problèmes | 0:06.5–0:08 | Carte Organisation lourde |
| 3A | Transformation | 0:08–0:10 | Aspiration chaos + data lines |
| 3B | Transformation | 0:10–0:11.5 | Micro glitch IA + glow |
| 3C | Transformation | 0:11.5–0:13 | Dashboard reveal + zoom |
| 4A | Plateforme | 0:13–0:15 | Admin + capture dashboard |
| 4B | Plateforme | 0:15–0:17 | Parents + notification |
| 4C | Plateforme | 0:17–0:19 | Professeurs + suivi |
| 4D | Plateforme | 0:19–0:21 | Élèves + transport live + lignes |
| 5A | Bénéfices | 0:21–0:22 | Gain de temps |
| 5B | Bénéfices | 0:22–0:23 | Communication fluide |
| 5C | Bénéfices | 0:23–0:24 | Transport live |
| 5D | Bénéfices | 0:24–0:25.5 | Suivi scolaire clair |
| 5E | Bénéfices | 0:25.5–0:27 | Pilotage intelligent |
| 6A | CTA | 0:27–0:28.5 | Logo + plume + dashboard flou |
| 6B | CTA | 0:28.5–0:30 | Slogan Maroc + CTA démo |
`,
    "utf8",
  )

  writeFileSync(
    join(outDir, "export-notes.md"),
    `# Export Notes — BotoSchool Reel Premium v3

Généré le ${new Date().toISOString()}

## Livrables
- final-video.mp4 — 1080×1920 · 30fps · ~-15 LUFS
- cover-botoschool.png — miniature
- voiceover.mp3 · music-bed.mp3 · sfx-layer.mp3
- subtitles.srt · script-voiceover.txt
- liste-plans.md · storyboard-premium.md
- public/assets/video-botoschool/ — assets remplaçables
- sound-design-plan.md · montage-structure.md · ffmpeg-export.md

## Preview
http://localhost:3000/reels-botoschool?record=1

## Publication
Instagram Reels · TikTok · YouTube Shorts · Facebook — final-video.mp4

## ElevenLabs (optionnel)
ELEVENLABS_API_KEY dans .env.local puis npm run video:reel
`,
    "utf8",
  )

  console.log("✓ documentation livrables")
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  mkdirSync(rawDir, { recursive: true })

  console.log("Initialisation assets vidéo…")
  run("node", [join(__dirname, "setup-video-assets.mjs")])

  if (!(await waitForServer())) {
    console.error("Serveur inaccessible. Lancez: npm run dev")
    process.exit(1)
  }

  writeSubtitles()
  writeDeliverables()
  await generateVoiceover()
  generateMusicBed()
  generateSfxLayer()
  const webm = await recordVisual()
  await captureCover()
  compositeFinal(webm)

  const assetOut = join(root, "public", "assets", "video-botoschool", "output")
  mkdirSync(assetOut, { recursive: true })
  if (existsSync(FINAL_MP4)) copyFileSync(FINAL_MP4, join(assetOut, "final-video.mp4"))
  if (existsSync(COVER_PNG)) copyFileSync(COVER_PNG, join(assetOut, "cover-botoschool.png"))
  if (existsSync(SRT_PATH)) copyFileSync(SRT_PATH, join(assetOut, "subtitles.srt"))
  console.log("✓ copie vers public/assets/video-botoschool/output/")

  console.log(`\n✅ Reel Premium v3 finalisé : ${FINAL_MP4}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
