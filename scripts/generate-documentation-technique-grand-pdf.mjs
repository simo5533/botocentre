/**
 * Grand PDF soutenance : documentation technique + annexes fichier-par-fichier
 * Modules : Auth, EDT, Bulletin, Paiements, Chat IA / RAG, Transport, Cantine, Autres, Utils
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const outPath = join(root, 'deliverables', 'BoToSchool-Documentation-Technique-Grand.pdf')
const inventoryPath = join(__dirname, '_doc-inventory.json')

const PAGE = { w: 595.28, h: 841.89 }
const MARGIN = { l: 42, r: 42, t: 48, b: 42 }
const COLORS = {
  text: rgb(0.12, 0.14, 0.18),
  muted: rgb(0.38, 0.4, 0.44),
  accent: rgb(0.05, 0.35, 0.55),
  line: rgb(0.82, 0.85, 0.88),
  headerBg: rgb(0.05, 0.35, 0.55),
  white: rgb(1, 1, 1),
  soft: rgb(0.94, 0.96, 0.98),
  code: rgb(0.15, 0.25, 0.35),
}

/** Explications detaillees par fichier (prioritaires) */
const FILE_BLURBS = {
  'lib/auth.ts':
    'Auth eleve : generation/verification JWT, cookies httpOnly auth-token et refresh-token, requireAuth pour proteger les API eleve.',
  'lib/admin-auth.ts':
    'Garde admin : lit admin-token, verifyAdminToken, controle Admin.isActive en base, requireSuperAdmin pour actions sensibles.',
  'lib/parent-auth.ts':
    'Garde parent : cookie parent-token (Bearer optionnel), charge le Parent et ses enfants associes.',
  'lib/prof-auth.ts':
    'Garde professeur : cookie prof-token, role PROFESSEUR sur le modele Admin.',
  'lib/driver-auth.ts':
    'Garde chauffeur : cookie driver-token pour demarrer/suivre les trajets GPS.',
  'lib/admin/token.ts':
    'JWT specifique admin (payload adminId + role).',
  'lib/admin/session.ts':
    'Session panel admin : getAdminSession / requireAdminSession pour les layouts serveur.',
  'lib/admin/rbac.ts':
    'RBAC : permissions students/attestations/messages/kb/settings selon le role.',
  'lib/2fa.ts':
    'Double authentification TOTP pour les eleves (secret, QR, verification code).',
  'lib/security/csrf.ts':
    'Generation et validation de tokens CSRF pour les POST sensibles.',
  'lib/schedule-config.ts':
    'Grille horaire scolaire : normalisation 08:00, axe dynamique (import Excel), pause dejeuner, overlaps.',
  'lib/schedule-room.ts':
    'Choix de salle selon effectif classe et capacite salle ; affichage Nom.Zone.',
  'lib/schedule-export.ts':
    'Export EDT PDF/Excel avec la meme grille que le site (cellules fusionnees).',
  'lib/edt-xlsx-import.ts':
    'Import Excel : formats DATA_COURS et grille ; cree classes, profs, modules, salles, creneaux.',
  'lib/professor-modules.ts':
    'Regles : quel professeur enseigne quel module pour quelle annee.',
  'lib/school-levels.ts':
    'Niveaux Primaire/College/Lycee, annees, parcours scolaire marocain.',
  'lib/bulletin-pdf-extract.ts':
    'Pipeline PDF scanné : upload pdf.co -> OCR -> OpenAI structure -> Excel. N ecrit pas les notes en base.',
  'lib/pdf-generator.ts':
    'Generation PDF bulletin classe/eleve et attestations (avec QR de verification).',
  'lib/student-average.ts':
    'Calcul moyennes ponderees (semestre / globale) a partir des notes et coefficients.',
  'lib/payments-recap.ts':
    'Agrege les paiements mensuels par eleve pour le recap tresorerie.',
  'lib/treasury-analytics.ts':
    'Analytics tresorerie (totaux, tendances) pour le dashboard admin.',
  'lib/payments-recap-pdf.ts':
    'Construit le PDF du recapitulatif des paiements.',
  'lib/treasury-analytics-pdf.ts':
    'Construit le PDF analytics tresorerie.',
  'lib/student-payment-pdf.ts':
    'PDF historique de paiements pour un eleve.',
  'lib/payment-methods.ts':
    'Codes methodes : CASH, CHEQUE, TRANSFER, OTHER + libelles.',
  'lib/payment-motifs.ts':
    'Suggestions de motifs de remise / paiement.',
  'lib/transport/trip-service.ts':
    'Cycle trajet : startTrip, recordTripLocation, pauseTrip, finishTrip.',
  'lib/transport/notification-service.ts':
    'Notifie les parents (depart, proche arret) et purge anciennes positions.',
  'lib/transport/sync-accepted-to-live.ts':
    'Synchronise eleves acceptes transport vers les routes live.',
  'lib/geo/haversine.ts':
    'Distance en metres entre deux points GPS (formule haversine).',
  'lib/geo/osm-embed.ts':
    'URLs OpenStreetMap pour carte embarquee / externe.',
  'lib/canteen-utils.ts':
    'Regles cantine : debut de semaine, reservation >= 24h a l avance.',
  'lib/garde-dejeuner/utils.ts':
    'Inscriptions garde dejeuner : mois applicable, format DH, mois courant.',
  'lib/admin-fin-annee.ts':
    'Calcule et applique passage / redoublement / affectation classes.',
  'lib/orientation-rules.ts':
    'Affectation options selon moyennes modules.',
  'lib/massar/queue.ts':
    'File de sync MASSAR (absences, notes) vers API MEN.',
  'lib/class-roster-archive.ts':
    'Snapshot effectifs de classe pour archives fin d annee.',
  'ai/rag/embeddings.ts':
    'Embeddings OpenAI + cosineSimilarity pour le RAG.',
  'ai/rag/chunking.ts':
    'Decoupe texte en chunks (simple / intelligent).',
  'ai/rag/ingestion.ts':
    'Ingere documents KB : chunks + embeddings en base.',
  'ai/rag/retrieval.ts':
    'Recupere chunks proches + format contexte + citations.',
  'ai/assistant/ai-tools.ts':
    'Tools OpenAI eleve : profil, notes, attestation, etc.',
  'ai/assistant/ai-assistant-enhanced.ts':
    'Pipeline chat : intent, FAQ locale, fallback, prompt systeme.',
  'ai/assistant/admin-ai-tools.ts':
    'Tools assistant admin : stats, explication features.',
  'ai/assistant/conversation-memory.ts':
    'Memoire conversationnelle (contexte + resume).',
  'ai/voice/stt.ts':
    'Speech-to-text navigateur.',
  'ai/voice/tts.ts':
    'Text-to-speech + sanitization pour lecture vocale.',
  'ai/voice/stateMachine.ts':
    'Etats vocal : idle / listening / speaking.',
  'lib/env.ts':
    'Validation Zod des variables d environnement au demarrage.',
  'lib/api-response.ts':
    'successResponse / errorResponse : format JSON uniforme.',
  'lib/audit.ts':
    'Journal d audit (auth, securite, actions sensibles).',
  'lib/rate-limit.ts':
    'Limitation de debit (anti brute-force login / API).',
  'lib/sanitize.ts':
    'Nettoyage XSS des entrees utilisateur.',
}

const FN_BLURBS = {
  generateToken: 'Cree un JWT (access ou refresh) avec studentId ou adminId.',
  verifyToken: 'Verifie signature et expiration du JWT.',
  setAuthCookie: 'Pose le cookie httpOnly auth-token.',
  requireAuth: 'Impose une session eleve valide ou throw.',
  requireAdmin: 'Impose admin actif (cookie + DB) ou throw.',
  requireParent: 'Impose session parent valide.',
  requireProfessor: 'Impose session professeur.',
  requireDriver: 'Impose session chauffeur.',
  buildScheduleTimeAxis: 'Construit l axe horaire (base + heures des creneaux).',
  timeToRowIndex: 'Index de ligne pour un horaire sur l axe.',
  pickRoomForClassHeadcount: 'Choisit la plus petite salle libre assez grande.',
  importEdtFromExcelBuffer: 'Import complet Excel -> classes/profs/modules/salles/creneaux.',
  resolveClassDef: 'Mappe un nom Excel (ex. 6e A) vers filiere/annee.',
  previewEdtExcelBuffer: 'Apercu import sans ecrire en base.',
  downloadSchedulePdf: 'Telecharge EDT en PDF (grille fusionnee).',
  downloadScheduleExcel: 'Telecharge EDT en Excel (merges).',
  extractBulletinPdfToExcel: 'OCR + IA -> fichier Excel bulletin.',
  uploadPdfToPdfCo: 'Upload PDF vers pdf.co (petit fichier ou presigned).',
  extractBulletinStructureFromOcr: 'OpenAI structure le JSON OCR en feuilles.',
  generateBulletinPDF: 'Genere le PDF bulletin eleve.',
  generateAttestationPDF: 'Genere PDF attestation + QR.',
  fetchPaymentsRecap: 'Agrege paiements du mois / periode.',
  fetchTreasuryAnalytics: 'Calcule indicateurs tresorerie.',
  startTrip: 'Demarre un trajet transport live.',
  recordTripLocation: 'Enregistre une position GPS.',
  finishTrip: 'Termine le trajet.',
  haversineMeters: 'Distance GPS en metres.',
  generateEmbedding: 'Vecteur embedding OpenAI pour un texte.',
  cosineSimilarity: 'Similarite cosinus entre deux vecteurs.',
  chunkText: 'Decoupe un document en chunks.',
  ingestDocument: 'Indexe un document dans la KB (chunks+embeddings).',
  retrieveChunks: 'Recherche les chunks les plus proches de la question.',
  executeTool: 'Execute un tool OpenAI cote serveur.',
  analyzeQuestionIntent: 'Detecte l intention de la question chat.',
  getLocalAssistantAnswer: 'Reponse FAQ locale sans appeler le LLM.',
  computeFinAnneeDecisions: 'Calcule decisions passage/redoublement.',
  enqueueMassarAbsence: 'Ajoute une absence dans la file MASSAR.',
  successResponse: 'JSON { success: true, data }.',
  errorResponse: 'JSON erreur avec status HTTP.',
  checkRateLimit: 'Verifie / incremente le compteur rate limit.',
  sanitizeInput: 'Nettoie une chaine contre XSS.',
}

const MODULE_INTROS = {
  auth: [
    'Module Authentification et autorisation.',
    'Chaque role a son cookie JWT. Les API commencent par requireXxx().',
    'Routes : /api/auth/*, /api/admin/auth/*, /api/parent/auth/*, /api/prof/auth/*, /api/driver/auth/*.',
    'middleware.ts protege /admin, /prof, /driver (presence cookie).',
  ],
  edt: [
    'Module Emploi du temps, salles et niveaux scolaires.',
    'Flux : import Excel OU generation auto OU saisie manuelle -> ClassScheduleSlot.',
    'UI : app/admin/(panel)/classes/page.tsx (grille, PDF, Excel).',
    'API : /api/admin/classes/.../schedule, import-xlsx, generate, rooms, conflicts.',
  ],
  bulletin: [
    'Module Notes, bulletins et extraction OCR.',
    'Regle cle : notes visibles eleve/parent seulement apres validation admin.',
    'Extract PDF : pdf.co OCR + OpenAI -> Excel (pas d import auto en base).',
    'API : /api/admin/bulletin/*, extract-pdf ; PDF eleve/parent.',
  ],
  payments: [
    'Module Paiements et tresorerie.',
    'Saisies mensuelles StudentMonthlyPaymentEntry ; recaps et analytics.',
    'API : /api/admin/payments/{month,history,recap,analytics,export-pdf,analytics-pdf}.',
  ],
  ia: [
    'Module Intelligence artificielle : chat, RAG, voix, tools.',
    'Dossier ai/assistant, ai/rag, ai/voice (+ miroirs lib/ai-*).',
    'API : /api/chat, /api/chat/history, /api/chat/suggestions, /api/tts, /api/rag/ingest.',
    'Principe RAG : document -> chunks -> embeddings -> retrieval -> LLM + citations.',
  ],
  transport: [
    'Module Transport scolaire (plans + live GPS).',
    'Chauffeur demarre trajet ; positions GPS ; parents notifies.',
    'API : /api/transport/trips/{start,pause,finish,location} ; admin transport-live.',
  ],
  cantine: [
    'Module Cantine et garde dejeuner.',
    'Menus hebdomadaires, reservations (delai 24h), inscriptions garde + paiements.',
  ],
  autre_metier: [
    'Autres domaines metier : orientation, galerie, archives, MASSAR, fin annee, objets perdus, association, inscriptions.',
  ],
  util: [
    'Utilitaires transverses : env, reponses API, logs, audit, rate-limit, sanitize, email, metrics, feature flags.',
  ],
}

const API_ANNEX = [
  {
    title: 'API Auth',
    items: [
      'POST /api/auth/login - connexion eleve (bcrypt + cookie)',
      'GET /api/auth/me - profil session',
      'POST /api/auth/refresh - renouvellement token',
      'POST /api/auth/logout - clear cookie',
      'POST /api/admin/auth/login|logout ; GET me',
      'POST /api/parent/auth/login|logout',
      'POST /api/prof/auth/login|logout ; GET me',
      'POST /api/driver/auth/login|logout ; GET me',
    ],
  },
  {
    title: 'API EDT / Classes',
    items: [
      'GET/POST /api/admin/classes - liste / creation classe',
      'GET/PATCH/DELETE /api/admin/classes/[id]',
      'GET/POST /api/admin/classes/[id]/schedule - creneaux',
      'POST .../schedule/generate - generation auto + salles',
      'POST /api/admin/classes/schedule/import-xlsx - import Excel',
      'GET /api/admin/classes/schedule/conflicts - conflits salles/profs',
      'GET/POST /api/admin/rooms - salles (capacite)',
    ],
  },
  {
    title: 'API Bulletin / Notes',
    items: [
      'GET /api/admin/bulletin - notes classe / semestre',
      'POST /api/admin/bulletin/validate - validation diffusion',
      'GET/POST /api/admin/bulletin/extract-pdf - config + OCR->Excel',
      'GET /api/student/bulletin/pdf ; /api/parent/bulletin/pdf',
      'API prof grades + config modules',
    ],
  },
  {
    title: 'API Paiements',
    items: [
      'GET/POST /api/admin/payments/month',
      'GET /api/admin/payments/history',
      'GET /api/admin/payments/recap',
      'GET /api/admin/payments/analytics (+ analytics-pdf)',
      'GET /api/admin/payments/export-pdf',
    ],
  },
  {
    title: 'API Chat IA',
    items: [
      'POST /api/chat - message assistant (tools + RAG)',
      'GET /api/chat/history - historique',
      'GET /api/chat/suggestions - suggestions',
      'POST /api/tts - synthese vocale',
      'POST /api/rag/ingest - ingestion documents KB',
      'API admin/kb - gestion knowledge base',
    ],
  },
  {
    title: 'API Transport',
    items: [
      'POST /api/transport/trips/start|pause|finish',
      'POST /api/transport/trips/location - GPS',
      'Admin transport + transport-live',
      'Parent / student transport lecture',
    ],
  },
]

function ascii(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E\n]/g, '?')
}

function wrapText(text, font, size, maxWidth) {
  const words = ascii(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

async function main() {
  const inv = JSON.parse(readFileSync(inventoryPath, 'utf8'))
  const modules = inv.modules

  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxW = PAGE.w - MARGIN.l - MARGIN.r

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - MARGIN.t
  let pageNo = 1

  const footer = () => {
    page.drawText(`BoToSchool - Doc technique grand format - p.${pageNo}`, {
      x: MARGIN.l,
      y: 22,
      size: 8,
      font,
      color: COLORS.muted,
    })
  }

  const newPage = () => {
    footer()
    page = doc.addPage([PAGE.w, PAGE.h])
    pageNo++
    y = PAGE.h - MARGIN.t
    page.drawText('BoToSchool - Documentation technique (annexes)', {
      x: MARGIN.l,
      y: PAGE.h - 28,
      size: 8,
      font,
      color: COLORS.muted,
    })
    y = PAGE.h - MARGIN.t
  }

  const ensure = (need) => {
    if (y - need < MARGIN.b + 10) newPage()
  }

  const drawTitle = (t, size = 14) => {
    ensure(size + 20)
    page.drawText(ascii(t), { x: MARGIN.l, y, size, font: fontBold, color: COLORS.accent })
    y -= 6
    page.drawLine({
      start: { x: MARGIN.l, y },
      end: { x: PAGE.w - MARGIN.r, y },
      thickness: 1,
      color: COLORS.line,
    })
    y -= 16
  }

  const drawP = (t, size = 10) => {
    for (const line of wrapText(t, font, size, maxW)) {
      ensure(14)
      page.drawText(line, { x: MARGIN.l, y, size, font, color: COLORS.text })
      y -= 13
    }
    y -= 4
  }

  const drawBullet = (t, size = 9.5) => {
    for (const line of wrapText(`- ${t}`, font, size, maxW - 6)) {
      ensure(13)
      page.drawText(line, { x: MARGIN.l + 4, y, size, font, color: COLORS.text })
      y -= 12
    }
  }

  const drawH = (t) => {
    ensure(20)
    page.drawText(ascii(t), { x: MARGIN.l, y, size: 11, font: fontBold, color: COLORS.text })
    y -= 15
  }

  // ===== COVER =====
  page.drawRectangle({ x: 0, y: PAGE.h - 160, width: PAGE.w, height: 160, color: COLORS.headerBg })
  page.drawText('BoToSchool', {
    x: MARGIN.l,
    y: PAGE.h - 60,
    size: 30,
    font: fontBold,
    color: COLORS.white,
  })
  page.drawText('Documentation technique GRAND FORMAT', {
    x: MARGIN.l,
    y: PAGE.h - 92,
    size: 14,
    font,
    color: COLORS.white,
  })
  page.drawText('Architecture + annexes fichier-par-fichier', {
    x: MARGIN.l,
    y: PAGE.h - 115,
    size: 11,
    font,
    color: COLORS.white,
  })
  y = PAGE.h - 190
  drawP(
    'Document de soutenance. Contient : architecture, roles, Prisma, puis annexes detaillees Auth, EDT, Bulletin, Paiements, Chat IA/RAG, Transport, Cantine, Autres metiers, Utilitaires, et inventaire API.',
  )
  drawP(
    `Inventaire auto : ${Object.values(inv.counts).reduce((a, b) => a + b, 0)} fichiers lib/ai analyses. Date : ${new Date().toLocaleDateString('fr-FR')}.`,
  )
  drawH('Sommaire')
  ;[
    '1. Architecture et flux',
    '2. Roles et securite',
    '3. Modeles Prisma (resume)',
    '4. Annexe Auth (fichier par fichier)',
    '5. Annexe EDT / salles',
    '6. Annexe Bulletin / notes',
    '7. Annexe Paiements',
    '8. Annexe Chat IA / RAG / voix',
    '9. Annexe Transport',
    '10. Annexe Cantine',
    '11. Annexe Autres metiers',
    '12. Annexe Utilitaires',
    '13. Inventaire API par domaine',
    '14. Guide presentation jury',
  ].forEach((s) => drawBullet(s))

  // ===== 1 ARCHITECTURE =====
  newPage()
  drawTitle('1. Architecture et flux')
  drawP(
    'Application monolite Next.js App Router : UI (app/, frontend/) + API (app/api) + metier (lib/, ai/) + Prisma/PostgreSQL. Deploiement Vercel.',
  )
  drawH('Flux typique')
  ;[
    '1. Navigateur charge une page React (role)',
    '2. fetch(/api/...) avec credentials (cookie JWT)',
    '3. Route Handler : requireAuth/Admin/Parent/Prof/Driver',
    '4. Validation Zod du body / query',
    '5. Appel lib/ ou ai/ (regles metier)',
    '6. Prisma lit/ecrit PostgreSQL',
    '7. Reponse JSON ou fichier (PDF, Excel)',
  ].forEach((x) => drawBullet(x))
  drawH('Separation des responsabilites')
  ;[
    'Page React = affichage + appels reseau',
    'route.ts = auth + validation + orchestration',
    'lib/ et ai/ = logique reutilisable',
    'Prisma = persistance typee',
  ].forEach((x) => drawBullet(x))

  // ===== 2 ROLES =====
  drawTitle('2. Roles et securite')
  ;[
    'Eleve : auth-token - lib/auth.ts',
    'Admin : admin-token - lib/admin-auth.ts + rbac',
    'Prof : prof-token - lib/prof-auth.ts (Admin.role=PROFESSEUR)',
    'Parent : parent-token - lib/parent-auth.ts',
    'Chauffeur : driver-token - lib/driver-auth.ts',
    'Cookies httpOnly : non accessibles en JS (anti XSS)',
    'CSRF + rate-limit + sanitize + audit sur actions sensibles',
  ].forEach((x) => drawBullet(x))

  // ===== 3 PRISMA =====
  drawTitle('3. Modeles Prisma (resume)')
  ;[
    'Identites : Student, Parent, Admin',
    'Scolarite : Classe, Room, ClassScheduleSlot, absences/retards, notes, modules',
    'Finance : StudentMonthlyPaymentEntry',
    'IA : ChatMessage, KnowledgeDocument, KnowledgeChunk',
    'Transport : Bus, routes, trips, locations, notifs',
    'Orientation, Galerie, Cantine, Garde, Archives, MASSAR, Attestations...',
  ].forEach((x) => drawBullet(x))

  // ===== MODULE ANNEXES =====
  const order = ['auth', 'edt', 'bulletin', 'payments', 'ia', 'transport', 'cantine', 'autre_metier', 'util']
  const titles = {
    auth: '4. Annexe Auth - fichier par fichier',
    edt: '5. Annexe EDT / salles - fichier par fichier',
    bulletin: '6. Annexe Bulletin / notes - fichier par fichier',
    payments: '7. Annexe Paiements - fichier par fichier',
    ia: '8. Annexe Chat IA / RAG / voix - fichier par fichier',
    transport: '9. Annexe Transport - fichier par fichier',
    cantine: '10. Annexe Cantine - fichier par fichier',
    autre_metier: '11. Annexe Autres metiers - fichier par fichier',
    util: '12. Annexe Utilitaires - fichier par fichier',
  }

  for (const key of order) {
    newPage()
    drawTitle(titles[key])
    for (const line of MODULE_INTROS[key] || []) drawP(line, 10)

    const files = modules[key] || []
    drawP(`Nombre de fichiers dans cette annexe : ${files.length}.`, 9)

    for (const entry of files) {
      ensure(55)
      page.drawRectangle({
        x: MARGIN.l,
        y: y - 2,
        width: maxW,
        height: 14,
        color: COLORS.soft,
      })
      page.drawText(ascii(entry.file).slice(0, 90), {
        x: MARGIN.l + 3,
        y,
        size: 9,
        font: fontBold,
        color: COLORS.code,
      })
      y -= 16

      const blurb = FILE_BLURBS[entry.file] || entry.purpose || 'Module utilitaire / support du domaine.'
      drawP(blurb, 9)

      const exports = (entry.exports || []).filter(Boolean)
      if (exports.length === 0) {
        drawBullet('(pas d export de fonction detecte - types/constantes)')
      } else {
        drawH('Exports')
        for (const fn of exports.slice(0, 35)) {
          const explain = FN_BLURBS[fn]
          drawBullet(explain ? `${fn} : ${explain}` : fn)
        }
        if (exports.length > 35) drawBullet(`... + ${exports.length - 35} autres exports`)
      }
      y -= 6
    }
  }

  // ===== API =====
  newPage()
  drawTitle('13. Inventaire API par domaine')
  for (const block of API_ANNEX) {
    drawH(block.title)
    block.items.forEach((i) => drawBullet(i))
  }
  drawP(
    'Plus de 170 Route Handlers au total sous app/api (admin, parent, prof, student, public, health...).',
  )

  // ===== JURY =====
  newPage()
  drawTitle('14. Guide presentation jury')
  ;[
    '1. Probleme : multi-acteurs (admin, eleve, parent, prof, chauffeur)',
    '2. Solution : un portail unique avec droits par role (JWT cookies)',
    '3. Architecture : Next.js couches UI -> API -> lib/ai -> Prisma -> PostgreSQL',
    '4. Demo EDT : import Excel -> creation auto -> grille alignee -> export PDF/Excel',
    '5. Demo Bulletin : validation notes ; OCR PDF -> Excel (pdf.co + OpenAI)',
    '6. Demo IA : chat + tools + RAG (chunks/embeddings)',
    '7. Demo Transport : trajet live GPS + distance haversine + notifs',
    '8. Securite : httpOnly, RBAC, Zod, CSRF, rate-limit, audit',
    '9. Qualite : TypeScript, tests Jest/Playwright, logs structures',
  ].forEach((x) => drawBullet(x))
  drawP(
    'Ce PDF detaille volontairement les fichiers et fonctions. Pour une question jury sur un module, ouvrir l annexe correspondante et citer le fichier + la fonction.',
  )
  drawP(
    'Sources : docs/DOCUMENTATION_TECHNIQUE_COMPLETE.md + inventaire automatique scripts/_doc-inventory.json.',
  )

  footer()
  const dir = dirname(outPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  writeFileSync(outPath, await doc.save())
  console.log('PDF:', outPath, 'pages:', pageNo)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
