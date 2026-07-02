/**
 * Extraction bulletin scolaire scanné : PDF → OCR (pdf.co) → structuration (OpenAI) → Excel
 * Équivalent du workflow n8n « PDF to Excel Table Extraction ».
 */

import * as XLSX from "xlsx"
import OpenAI from "openai"

const PDF_CO_UPLOAD = "https://api.pdf.co/v1/file/upload"
const PDF_CO_TO_JSON = "https://api.pdf.co/v1/pdf/convert/to/json"

const EXTRACTION_MODEL = "gpt-4o"
const MAX_OCR_JSON_CHARS_FOR_LLM = 120_000

const EXTRACTION_INSTRUCTIONS = `Tu es un moteur d'extraction de bulletins scolaires scannés en français.

Ta mission :
- analyser le contenu OCR/JSON fourni
- extraire les informations générales de l'élève
- extraire le tableau des matières et des notes avec les VRAIES colonnes du bulletin
- ignorer les signatures, cachets, mentions décoratives, bruit OCR et éléments non utiles

Format de sortie obligatoire :
{
  "sheets": [
    {
      "name": "Infos_Eleve",
      "rows": [
        {
          "Etablissement": "",
          "Annee_scolaire": "",
          "Eleve": "",
          "Classe": "",
          "Absences": "",
          "Appreciation_generale": "",
          "Decision": ""
        }
      ]
    },
    {
      "name": "Notes",
      "rows": [
        {
          "Discipline": "",
          "Moyenne_eleve": "",
          "Coef_X": "",
          "Moyenne_classe": "",
          "Moyenne_haute": "",
          "Moyenne_basse": "",
          "Appreciation": ""
        }
      ]
    }
  ]
}

Règles absolues :
- retourner uniquement du JSON valide
- aucune phrase avant ou après
- aucun markdown
- aucun bloc \`\`\`json
- si une valeur est illisible, laisser une chaîne vide
- ne pas inventer de données
- chaque ligne de Notes doit correspondre à une matière réelle du tableau
- utiliser les VRAIES colonnes du bulletin : Discipline, Moyenne eleve, Coef X, Moyenne classe, Moyenne haute, Moyenne basse, Appreciation
- NE JAMAIS utiliser Note 1, Note 2, Moyenne comme colonnes`

export type BulletinInfoRow = {
  Etablissement: string
  "Annee scolaire": string
  Eleve: string
  Classe: string
  Absences: string
  "Appreciation generale": string
  Decision: string
}

export type BulletinNoteRow = {
  Discipline: string
  "Moyenne eleve": string
  "Coef X": string
  "Moyenne classe": string
  "Moyenne haute": string
  "Moyenne basse": string
  Appreciation: string
}

export type BulletinExtractResult = {
  sheets: {
    Infos_Eleve: BulletinInfoRow[]
    Notes: BulletinNoteRow[]
    Synthese: BulletinNoteRow[]
  }
}

function getOpenAiClient(): OpenAI {
  const key = process.env.OPENAI_API_KEY?.trim()
  if (!key) {
    throw new Error("OPENAI_API_KEY manquant. L'extraction IA nécessite OpenAI.")
  }
  return new OpenAI({ apiKey: key })
}

function toOpenAiUserError(error: unknown): Error {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: number }).status
    const message = (error as { message?: string }).message ?? ""
    if (status === 429 || /quota|rate limit/i.test(message)) {
      return new Error(
        "Quota OpenAI épuisé. Vérifiez votre facturation sur platform.openai.com (Billing → crédits ou limite de dépense), puis réessayez.",
      )
    }
    if (status === 401) {
      return new Error("Clé OpenAI invalide. Vérifiez OPENAI_API_KEY dans vos variables d'environnement.")
    }
  }
  if (error instanceof Error) return error
  return new Error("Erreur lors de l'appel OpenAI")
}

function getPdfCoApiKey(): string {
  const key = process.env.PDF_CO_API_KEY?.trim()
  if (!key) {
    throw new Error("PDF_CO_API_KEY manquant. Configurez la clé API pdf.co dans les variables d'environnement.")
  }
  return key
}

function buildOcrPayloadForLlm(ocrJson: unknown): string {
  const full = JSON.stringify(ocrJson)
  if (full.length <= MAX_OCR_JSON_CHARS_FOR_LLM) return full

  const extracted = collectStrings(ocrJson)
    .map((s) => s.trim())
    .filter((s) => s.length > 1)
    .join("\n")
  const condensed = extracted.slice(0, MAX_OCR_JSON_CHARS_FOR_LLM)

  if (condensed.length > 0) {
    return JSON.stringify({
      __truncated: true,
      note:
        "OCR JSON tronqué pour rester dans la limite de tokens. Contenu condensé issu des champs texte OCR.",
      text: condensed,
    })
  }

  return full.slice(0, MAX_OCR_JSON_CHARS_FOR_LLM)
}

export async function uploadPdfToPdfCo(buffer: Buffer, filename: string): Promise<string> {
  const apiKey = getPdfCoApiKey()
  const form = new FormData()
  form.append("file", new Blob([new Uint8Array(buffer)], { type: "application/pdf" }), filename || "bulletin.pdf")

  const res = await fetch(PDF_CO_UPLOAD, {
    method: "POST",
    headers: { "x-api-key": apiKey },
    body: form,
  })
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; message?: string }
  if (!res.ok || !data.url) {
    throw new Error(data.error || data.message || "Échec upload PDF vers pdf.co")
  }
  return data.url
}

export async function convertPdfUrlToJson(uploadedUrl: string): Promise<unknown> {
  const apiKey = getPdfCoApiKey()
  const res = await fetch(PDF_CO_TO_JSON, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url: uploadedUrl, async: false }),
  })
  const data = (await res.json().catch(() => ({}))) as { url?: string; body?: unknown; error?: string; message?: string }
  if (!res.ok) {
    throw new Error(data.error || data.message || "Échec conversion PDF → JSON")
  }

  if (data.body != null) return data.body
  if (!data.url) throw new Error("pdf.co n'a pas renvoyé d'URL JSON")

  const jsonRes = await fetch(data.url)
  if (!jsonRes.ok) throw new Error("Impossible de télécharger le JSON extrait")
  return jsonRes.json()
}

function collectStrings(node: unknown, seen = new Set<object>(), out: string[] = []): string[] {
  if (node == null) return out
  if (typeof node === "string") {
    out.push(node)
    return out
  }
  if (typeof node !== "object") return out
  if (seen.has(node as object)) return out
  seen.add(node as object)

  if (Array.isArray(node)) {
    for (const value of node) collectStrings(value, seen, out)
    return out
  }

  for (const value of Object.values(node as Record<string, unknown>)) {
    collectStrings(value, seen, out)
  }
  return out
}

export function findParsedSheetsJson(input: unknown): { sheets: Array<{ name?: string; rows?: Record<string, string>[] }> } | null {
  if (input && typeof input === "object" && Array.isArray((input as { sheets?: unknown }).sheets)) {
    return input as { sheets: Array<{ name?: string; rows?: Record<string, string>[] }> }
  }

  for (const raw of collectStrings(input)) {
    let cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim()
    const firstBrace = cleaned.indexOf("{")
    const lastBrace = cleaned.lastIndexOf("}")
    if (firstBrace === -1 || lastBrace <= firstBrace) continue
    cleaned = cleaned.slice(firstBrace, lastBrace + 1)
    try {
      const obj = JSON.parse(cleaned) as { sheets?: unknown }
      if (Array.isArray(obj.sheets)) return obj as { sheets: Array<{ name?: string; rows?: Record<string, string>[] }> }
    } catch {
      // continue
    }
  }
  return null
}

export async function extractBulletinStructureFromOcr(ocrJson: unknown): Promise<{ sheets: Array<{ name?: string; rows?: Record<string, string>[] }> }> {
  const openai = getOpenAiClient()
  const ocrPayload = buildOcrPayloadForLlm(ocrJson)

  let completion
  try {
    completion = await openai.chat.completions.create({
      model: EXTRACTION_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: EXTRACTION_INSTRUCTIONS },
        {
          role: "user",
          content: `Voici le contenu OCR/JSON du bulletin scolaire à extraire.\nAnalyse-le et retourne uniquement le JSON final au format imposé dans les instructions.\n\nDonnées source :\n${ocrPayload}`,
        },
      ],
    })
  } catch (e) {
    throw toOpenAiUserError(e)
  }

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error("Réponse OpenAI vide")

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    parsed = content
  }

  const sheetsDoc = findParsedSheetsJson(parsed)
  if (!sheetsDoc?.sheets?.length) {
    throw new Error("Impossible de trouver un JSON avec sheets dans la sortie OpenAI.")
  }
  return sheetsDoc
}

function str(v: unknown): string {
  return v == null ? "" : String(v).trim()
}

export function cleanAndFormatBulletinSheets(
  parsed: { sheets: Array<{ name?: string; rows?: Record<string, string>[] }> },
): BulletinExtractResult {
  const infosEleve: BulletinInfoRow[] = []
  const notes: BulletinNoteRow[] = []

  for (const sheet of parsed.sheets) {
    const sheetName = sheet.name ?? ""
    const rows = Array.isArray(sheet.rows) ? sheet.rows : []

    if (sheetName === "Infos_Eleve") {
      for (const row of rows) {
        infosEleve.push({
          Etablissement: str(row.Etablissement),
          "Annee scolaire": str(row.Annee_scolaire ?? row["Annee scolaire"]),
          Eleve: str(row.Eleve),
          Classe: str(row.Classe),
          Absences: str(row.Absences),
          "Appreciation generale": str(row.Appreciation_generale ?? row["Appreciation generale"]),
          Decision: str(row.Decision),
        })
      }
    } else if (sheetName === "Notes") {
      for (const row of rows) {
        notes.push({
          Discipline: str(row.Discipline ?? row.Matiere),
          "Moyenne eleve": str(row.Moyenne_eleve ?? row["Moyenne eleve"]),
          "Coef X": str(row.Coef_X ?? row["Coef X"]),
          "Moyenne classe": str(row.Moyenne_classe ?? row["Moyenne classe"]),
          "Moyenne haute": str(row.Moyenne_haute ?? row["Moyenne haute"]),
          "Moyenne basse": str(row.Moyenne_basse ?? row["Moyenne basse"]),
          Appreciation: str(row.Appreciation),
        })
      }
    }
  }

  const synthese: BulletinNoteRow[] = []
  let somme = 0
  let count = 0
  for (const note of notes) {
    const moyenneStr = note["Moyenne eleve"]
    if (!moyenneStr) continue
    const moyenneNum = parseFloat(moyenneStr.replace(",", "."))
    if (!Number.isNaN(moyenneNum)) {
      somme += moyenneNum
      count++
    }
  }
  if (count > 0) {
    const moyenneGenerale = somme / count
    synthese.push({
      Discipline: "Moyenne générale",
      "Moyenne eleve": moyenneGenerale.toFixed(2).replace(".", ","),
      "Coef X": "",
      "Moyenne classe": "",
      "Moyenne haute": "",
      "Moyenne basse": "",
      Appreciation: "",
    })
  }

  return { sheets: { Infos_Eleve: infosEleve, Notes: notes, Synthese: synthese } }
}

export function buildBulletinExtractXlsxBuffer(data: BulletinExtractResult): Buffer {
  const wb = XLSX.utils.book_new()

  const infos = data.sheets.Infos_Eleve.length
    ? data.sheets.Infos_Eleve
    : [
        {
          Etablissement: "",
          "Annee scolaire": "",
          Eleve: "",
          Classe: "",
          Absences: "",
          "Appreciation generale": "",
          Decision: "",
        },
      ]

  const notes = data.sheets.Notes
  const synthese = data.sheets.Synthese.length
    ? data.sheets.Synthese.map((r) => ({
        Discipline: r.Discipline,
        "Moyenne generale eleve": r["Moyenne eleve"],
      }))
    : [{ Discipline: "", "Moyenne generale eleve": "" }]

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(infos), "Infos_Eleve")
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      notes.length
        ? notes
        : [
            {
              Discipline: "",
              "Moyenne eleve": "",
              "Coef X": "",
              "Moyenne classe": "",
              "Moyenne haute": "",
              "Moyenne basse": "",
              Appreciation: "",
            },
          ],
    ),
    "Notes",
  )
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(synthese), "Synthese")

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer
}

/** Pipeline complet : PDF binaire → classeur Excel structuré */
export async function extractBulletinPdfToExcel(pdfBuffer: Buffer, filename: string): Promise<{
  data: BulletinExtractResult
  xlsx: Buffer
}> {
  const uploadedUrl = await uploadPdfToPdfCo(pdfBuffer, filename)
  const ocrJson = await convertPdfUrlToJson(uploadedUrl)
  const structured = await extractBulletinStructureFromOcr(ocrJson)
  const data = cleanAndFormatBulletinSheets(structured)
  const xlsx = buildBulletinExtractXlsxBuffer(data)
  return { data, xlsx }
}
