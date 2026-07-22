/**
 * PDF : Qu'est-ce qu'on a integre + explication du code (chaque fonction importante)
 * Soutenance BoToSchool - style pedagogique
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'deliverables', 'BoToSchool-Integrations-et-Fonctions.pdf')

const PAGE = { w: 595.28, h: 841.89 }
const M = { l: 44, r: 44, t: 48, b: 40 }
const C = {
  text: rgb(0.12, 0.14, 0.18),
  muted: rgb(0.38, 0.4, 0.44),
  accent: rgb(0.05, 0.35, 0.55),
  line: rgb(0.82, 0.85, 0.88),
  header: rgb(0.05, 0.35, 0.55),
  white: rgb(1, 1, 1),
  soft: rgb(0.94, 0.96, 0.98),
}

function ascii(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E\n]/g, '?')
}

function wrap(text, font, size, maxW) {
  const words = ascii(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (font.widthOfTextAtSize(t, size) > maxW && line) {
      lines.push(line)
      line = w
    } else line = t
  }
  if (line) lines.push(line)
  return lines
}

async function main() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxW = PAGE.w - M.l - M.r

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - M.t
  let pageNo = 1

  const footer = () => {
    page.drawText(`BoToSchool - Integrations et fonctions - p.${pageNo}`, {
      x: M.l,
      y: 18,
      size: 8,
      font,
      color: C.muted,
    })
  }
  const newPage = () => {
    footer()
    page = doc.addPage([PAGE.w, PAGE.h])
    pageNo++
    y = PAGE.h - M.t
  }
  const ensure = (n) => {
    if (y - n < M.b + 8) newPage()
  }
  const title = (t) => {
    ensure(36)
    page.drawText(ascii(t), { x: M.l, y, size: 13, font: bold, color: C.accent })
    y -= 5
    page.drawLine({ start: { x: M.l, y }, end: { x: PAGE.w - M.r, y }, thickness: 1, color: C.line })
    y -= 14
  }
  const h = (t) => {
    ensure(22)
    page.drawText(ascii(t), { x: M.l, y, size: 11, font: bold, color: C.text })
    y -= 14
  }
  const p = (t, size = 10) => {
    for (const line of wrap(t, font, size, maxW)) {
      ensure(13)
      page.drawText(line, { x: M.l, y, size, font, color: C.text })
      y -= 12
    }
    y -= 3
  }
  const bullet = (t, size = 9.5) => {
    for (const line of wrap(`- ${t}`, font, size, maxW - 4)) {
      ensure(12)
      page.drawText(line, { x: M.l + 3, y, size, font, color: C.text })
      y -= 11
    }
  }
  const fn = (name, explain) => {
    ensure(28)
    page.drawRectangle({ x: M.l, y: y - 1, width: maxW, height: 12, color: C.soft })
    page.drawText(ascii(name), { x: M.l + 3, y, size: 9, font: bold, color: C.accent })
    y -= 14
    p(explain, 9)
  }

  // COVER
  page.drawRectangle({ x: 0, y: PAGE.h - 140, width: PAGE.w, height: 140, color: C.header })
  page.drawText('BoToSchool', { x: M.l, y: PAGE.h - 55, size: 28, font: bold, color: C.white })
  page.drawText('Ce qu on a integre + explication du code', {
    x: M.l,
    y: PAGE.h - 85,
    size: 13,
    font,
    color: C.white,
  })
  page.drawText('Chaque integration, chaque fonction importante', {
    x: M.l,
    y: PAGE.h - 108,
    size: 10,
    font,
    color: C.white,
  })
  y = PAGE.h - 170
  p(
    'Ce document repond a deux questions de soutenance : 1) Quelles technologies et services a-t-on integres ? 2) Que fait chaque fonction importante du code ?',
  )

  // ========== PARTIE 1 INTEGRATIONS ==========
  title('PARTIE 1 - Qu est-ce qu on a integre ?')
  p(
    'Integre = bibliotheque ou service externe branche dans le projet, utilise par notre code.',
  )

  h('A. Socle applicatif')
  ;[
    'Next.js (App Router) : framework UI + API dans un seul projet',
    'React + TypeScript : composants pages et typage strict',
    'Tailwind CSS + Radix UI : design et composants accessibles',
    'Vercel : hebergement / deploiement production',
  ].forEach((x) => bullet(x))

  h('B. Base de donnees')
  ;[
    'PostgreSQL : base relationnelle (souvent Neon en cloud)',
    'Prisma ORM : schema.prisma -> client TypeScript (findMany, create...)',
    'On n ecrit presque pas de SQL brut : Prisma genere les requetes',
  ].forEach((x) => bullet(x))

  h('C. Authentification / securite')
  ;[
    'jsonwebtoken (JWT) : tokens signes pour les sessions',
    'bcryptjs : hash des mots de passe (jamais en clair)',
    'Cookies httpOnly : le navigateur envoie le token, le JS ne le lit pas',
    'Zod : validation des entrees (body, env)',
    'CSRF + rate-limit (+ Redis optionnel) : anti abus',
  ].forEach((x) => bullet(x))

  h('D. Intelligence artificielle')
  ;[
    'OpenAI API : chat assistant, tools, embeddings RAG, structuration bulletin',
    'Variable : OPENAI_API_KEY',
    'RAG : documents scolaires -> chunks -> vecteurs -> reponse citee',
  ].forEach((x) => bullet(x))

  h('E. OCR bulletins scannes')
  ;[
    'pdf.co : OCR (PDF image -> texte/JSON)',
    'Variable : PDF_CO_API_KEY',
    'Puis OpenAI structure le resultat -> Excel telechargeable',
  ].forEach((x) => bullet(x))

  h('F. Fichiers Excel / PDF')
  ;[
    'xlsx : lire/ecrire Excel (import EDT, export EDT, extract bulletin)',
    'pdf-lib : PDF serveur (bulletins, attestations, recaps)',
    'jspdf + jspdf-autotable : export EDT PDF cote navigateur',
    'qrcode (via attestations) : verification publique',
  ].forEach((x) => bullet(x))

  h('G. Autres integrations')
  ;[
    'Redis (optionnel) : cache / rate-limit partage',
    'Email (Gmail/Resend selon config) : notifications',
    'OpenStreetMap / GPS haversine : transport live',
    'MASSAR (file sync) : preparation envoi vers systeme MEN',
    'Sentry (optionnel) : erreurs production',
  ].forEach((x) => bullet(x))

  // ========== PARTIE 2 COMMENT LE CODE MARCHE ==========
  newPage()
  title('PARTIE 2 - Comment une requete passe dans le code')
  ;[
    '1. L utilisateur clique (ex. Importer Excel EDT)',
    '2. La page React fait fetch("/api/admin/classes/schedule/import-xlsx")',
    '3. La route appelle requireAdmin() -> verifie JWT cookie',
    '4. Elle lit le fichier et appelle importEdtFromExcelBuffer() dans lib/',
    '5. Cette fonction parse Excel, cree classes/profs/salles, puis Prisma createMany creneaux',
    '6. successResponse renvoie un JSON ; l UI affiche le message et recharge',
  ].forEach((x) => bullet(x))
  p('Regle : UI = affichage ; route.ts = auth+orchestration ; lib/ = logique ; Prisma = DB.')

  // ========== AUTH FONCTIONS ==========
  title('PARTIE 3 - Fonctions Auth (lib/auth.ts, admin-auth.ts...)')
  fn(
    'generateToken(userId, email, type, expiresIn, userType)',
    'Cree un JWT signe avec JWT_SECRET. Pour un eleve : payload { studentId, email }. Pour admin : { adminId, email }. type=access (~7j) ou refresh (~30j). Integre : jsonwebtoken.',
  )
  fn(
    'verifyToken(token)',
    'Decode et verifie le JWT. Si expire ou invalide -> AuthenticationError. Utilise a chaque requete protegee.',
  )
  fn(
    'setAuthCookie(token) / clearAuthCookie()',
    'Ecrit ou efface le cookie httpOnly "auth-token". Secure en production. Integre : Next.js cookies().',
  )
  fn(
    'requireAuth()',
    'Lit le cookie, verifyToken, retourne le payload. Si echec -> erreur 401. Toutes les API eleve commencent par ca.',
  )
  fn(
    'requireAdmin()  [lib/admin-auth.ts]',
    'Lit admin-token, verifyAdminToken, puis prisma.admin.findUnique pour confirmer isActive. Retourne { adminId, email, role }. Integre : Prisma + JWT.',
  )
  fn(
    'requireParent() / requireProfessor() / requireDriver()',
    'Meme idee pour parent, prof, chauffeur avec leur cookie respectif.',
  )
  fn(
    'can(role) / getRolePermissions(role)  [lib/admin/rbac.ts]',
    'Controle fin des droits admin (students, attestations, kb...). RBAC = Role-Based Access Control.',
  )
  fn(
    'generate2FASecret / verify2FACode  [lib/2fa.ts]',
    'Double authentification TOTP (application type Google Authenticator).',
  )

  // ========== EDT ==========
  newPage()
  title('PARTIE 4 - Fonctions EDT / Salles (ce qu on a branche)')
  p('Integre ici : xlsx (Excel), Prisma (Room, ClassScheduleSlot), jspdf (export PDF).')

  fn(
    'normalizeScheduleTime(raw)',
    'Transforme "8h00" ou "8:00" en "08:00" pour comparer correctement les horaires.',
  )
  fn(
    'buildScheduleTimeAxis(slots)',
    'Construit la colonne Heure de la grille : horaires de base + toutes les heures start/end des creneaux. Evite le decalage apres import Excel.',
  )
  fn(
    'timeToRowIndex(time, axis)',
    'Donne la ligne de la grille pour un horaire (exact ou derniere heure <= time). Sert au rowspan des blocs bleus.',
  )
  fn(
    'classHeadcountForRoom(studentCount, classCapacity)',
    'Effectif pour choisir une salle : eleves inscrits, sinon capacite prevue de la classe.',
  )
  fn(
    'pickRoomForClassHeadcount(rooms, headcount, isBusy)',
    'Parmi les salles libres assez grandes, prend la plus petite (moins de gaspillage de places). Utilise a la generation auto EDT.',
  )
  fn(
    'detectWorkbookFormat / parseDataCoursFormat / parseGridFormat',
    'Detecte si Excel est DATA_COURS ou grille "Emploi du temps", puis lit les lignes/cellules. Integre : bibliotheque xlsx.',
  )
  fn(
    'parseGridCell(raw)',
    'Dans une cellule grille : ligne1=matiere, puis prof, puis salle (Salle 201, Labo...).',
  )
  fn(
    'resolveClassDef(excelName)',
    'Ex. "6e A" -> { filiere: College, annee: 1ere annee college }. Sert a ranger la classe au bon niveau.',
  )
  fn(
    'ensureClasses / ensureProfessors / ensureRooms',
    'Si absents en base : cree classe, compte prof (email genere), salle (capacite defaut 30).',
  )
  fn(
    'importEdtFromExcelBuffer(prisma, buffer)',
    'Orchestrateur : parse -> ensure* -> upsert modules -> remplace les creneaux de la classe. C est LA fonction d import EDT.',
  )
  fn(
    'buildScheduleExportGrid / downloadSchedulePdf / downloadScheduleExcel',
    'Meme grille que le site ; export PDF (jspdf) ou Excel (xlsx + merges). Integre : jspdf, jspdf-autotable, xlsx.',
  )

  // ========== BULLETIN ==========
  title('PARTIE 5 - Fonctions Bulletin / OCR')
  p('Integre : pdf.co (OCR) + OpenAI (structuration) + xlsx (Excel sorti).')

  fn(
    'isPdfCoApiKeyConfigured / isOpenAiApiKeyConfigured',
    'Verifie que PDF_CO_API_KEY et OPENAI_API_KEY sont presentes (sans afficher la cle).',
  )
  fn(
    'verifyPdfCoApiKey()',
    'Test leger vers pdf.co. Informatif seulement : l UI n bloque plus si le test echoue mais les cles existent.',
  )
  fn(
    'uploadPdfToPdfCo(buffer, filename)',
    'Envoie le PDF a pdf.co (upload direct ou URL presignee si fichier gros).',
  )
  fn(
    'convertPdfUrlToJson / convertPdfUrlToText',
    'Demande a pdf.co l OCR (JSON structure ou texte). Langue : francais.',
  )
  fn(
    'extractBulletinStructureFromOcr(ocrJson)',
    'Appelle OpenAI avec le JSON OCR pour produire des feuilles (infos eleve + tableau notes).',
  )
  fn(
    'buildBulletinExtractXlsxBuffer(data)',
    'Construit le Buffer .xlsx a telecharger. Integre : xlsx.',
  )
  fn(
    'extractBulletinPdfToExcel(pdfBuffer, filename)',
    'Pipeline complet OCR->IA->Excel. N IMPORTE PAS les notes dans le portail (par design).',
  )
  fn(
    'computeStudentAverage / computeStudentAverageBySemester',
    'Calcule moyennes ponderees a partir de StudentGrade + coefficients modules.',
  )
  fn(
    'generateBulletinPDF / generateAttestationPDF',
    'PDF scolarite cote serveur (pdf-lib). Attestation avec URL/QR de verification.',
  )

  // ========== PAIEMENTS ==========
  newPage()
  title('PARTIE 6 - Fonctions Paiements')
  fn(
    'fetchPaymentsRecap(...)',
    'Agrege les paiements du mois par eleve (paye / reste / motifs). Lit StudentMonthlyPaymentEntry via Prisma.',
  )
  fn(
    'fetchTreasuryAnalytics(...)',
    'Indicateurs tresorerie pour graphiques admin (totaux, tendances).',
  )
  fn(
    'buildPaymentsRecapPdfBytes / buildTreasuryAnalyticsPdfBytes / buildStudentPaymentPdfBytes',
    'Exports PDF (pdf-lib) pour impression / archive.',
  )
  fn(
    'paymentMethodLabel(code)',
    'Traduit CASH/CHEQUE/TRANSFER/OTHER en libelle francais.',
  )

  // ========== IA ==========
  title('PARTIE 7 - Fonctions Chat IA / RAG (integre OpenAI)')
  p('Integre : package openai. Cle OPENAI_API_KEY.')

  fn(
    'analyzeQuestionIntent / getLocalAssistantAnswer / getFallbackAnswer',
    'Avant d appeler le LLM : detecte l intention, cherche une FAQ locale, propose un fallback si hors sujet.',
  )
  fn(
    'executeTool / toolsToOpenAIFunctions  [ai/assistant/ai-tools.ts]',
    'Function calling : le modele peut demander getStudentGrades, createAttestation... Le serveur execute le tool puis renvoie le resultat au chat.',
  )
  fn(
    'chunkText / smartChunkText',
    'Decoupe un document KB en morceaux (chunks) pour l indexation.',
  )
  fn(
    'generateEmbedding(text)',
    'Transforme un texte en vecteur numerique via OpenAI Embeddings. Integre : OpenAI embeddings API.',
  )
  fn(
    'cosineSimilarity(a, b)',
    'Mesure la similarite entre deux vecteurs (1 = tres proche). Sert a retrouver les bons chunks.',
  )
  fn(
    'ingestDocument(...)',
    'Pipeline indexation : texte -> chunks -> embeddings -> KnowledgeChunk en base.',
  )
  fn(
    'retrieveChunks(question)',
    'Embedding de la question + recherche des chunks proches + format pour le prompt LLM.',
  )
  fn(
    'formatChunksForContext / generateCitations',
    'Prepare le contexte pour OpenAI et les citations sources affichees a l utilisateur.',
  )
  fn(
    'listenOnce / getTTSController / createVoiceStateMachine',
    'Mode vocal : micro (STT navigateur) -> chat API -> voix (TTS).',
  )

  // ========== TRANSPORT ==========
  title('PARTIE 8 - Fonctions Transport GPS')
  fn(
    'startTrip / pauseTrip / finishTrip / recordTripLocation',
    'Cycle d un trajet chauffeur. Enregistre positions TransportLocation.',
  )
  fn(
    'haversineMeters(lat1, lon1, lat2, lon2)',
    'Distance GPS en metres (formule haversine). Pour "proche de l arret".',
  )
  fn(
    'notifyParentsOnTrip / checkNearStopNotifications',
    'Envoie des notifications parents (depart, approche).',
  )
  fn(
    'osmEmbedUrl(...)',
    'URL carte OpenStreetMap pour affichage dans l UI.',
  )

  // ========== UTILS ==========
  newPage()
  title('PARTIE 9 - Fonctions transverses (integrees partout)')
  fn(
    'env (lib/env.ts)',
    'Au demarrage, Zod valide DATABASE_URL, JWT_SECRET, OPENAI_API_KEY, PDF_CO_API_KEY... Si invalide -> erreur claire.',
  )
  fn(
    'successResponse(data) / errorResponse(message, status)',
    'Format uniforme JSON { success, data } ou { success:false, error }. Toutes les API l utilisent.',
  )
  fn(
    'checkRateLimit(...)',
    'Limite le nombre de requetes (ex. login). Redis si configure, sinon memoire.',
  )
  fn(
    'sanitizeInput / sanitizeHtml',
    'Nettoie les entrees utilisateur contre XSS.',
  )
  fn(
    'logAuditEvent(...)',
    'Ecrit dans AuditLog (qui a fait quoi). Utile pour la tracabilite / jury.',
  )
  fn(
    'prisma (database/db.ts)',
    'Client Prisma singleton. Exemple : await prisma.student.findMany({ where: { classId } }).',
  )

  // ========== TABLEAU RECAP ==========
  title('PARTIE 10 - Tableau recap : Integration -> Fonctions')
  ;[
    'JWT + cookies -> generateToken, verifyToken, requireAuth/Admin/...',
    'bcryptjs -> login routes (compare password hash)',
    'Prisma/PostgreSQL -> tous les ensure*, fetch*, createMany',
    'xlsx -> importEdtFromExcelBuffer, buildBulletinExtractXlsxBuffer, downloadScheduleExcel',
    'pdf.co -> uploadPdfToPdfCo, convertPdfUrlToJson, verifyPdfCoApiKey',
    'OpenAI chat/tools -> executeTool, analyzeQuestionIntent, extractBulletinStructureFromOcr',
    'OpenAI embeddings -> generateEmbedding, retrieveChunks, ingestDocument',
    'pdf-lib -> generateBulletinPDF, generateAttestationPDF, exports paiements',
    'jspdf -> downloadSchedulePdf',
    'GPS haversine + OSM -> haversineMeters, recordTripLocation, osmEmbedUrl',
    'Zod -> env.ts + schemas de validation API',
  ].forEach((x) => bullet(x))

  title('Comment repondre au jury en 30 secondes')
  p(
    'On a integre Next.js + Prisma/PostgreSQL + JWT/bcrypt pour le socle. Puis OpenAI (chat/RAG) et pdf.co (OCR bulletins), xlsx/pdf pour imports-exports, et GPS pour le transport. Chaque fonction de lib/ encapsule une etape : auth, metier, ou appel au service externe. Les pages React appellent les API ; les API appellent ces fonctions.',
  )

  footer()
  const dir = dirname(outPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(outPath, await doc.save())
  console.log('OK', outPath, 'pages', pageNo)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
