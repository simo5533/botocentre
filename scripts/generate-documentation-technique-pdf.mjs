/**
 * Génère le PDF de documentation technique complète (soutenance BoToSchool).
 * Source : docs/DOCUMENTATION_TECHNIQUE_COMPLETE.md (contenu structuré ici pour pdf-lib).
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'deliverables', 'BoToSchool-Documentation-Technique-Complete.pdf')

const PAGE = { w: 595.28, h: 841.89 }
const MARGIN = { l: 48, r: 48, t: 52, b: 48 }
const COLORS = {
  text: rgb(0.12, 0.14, 0.18),
  muted: rgb(0.35, 0.38, 0.42),
  accent: rgb(0.05, 0.35, 0.55),
  line: rgb(0.82, 0.85, 0.88),
  headerBg: rgb(0.05, 0.35, 0.55),
  white: rgb(1, 1, 1),
  soft: rgb(0.94, 0.96, 0.98),
}

/** Contenu PDF (ASCII-safe pour WinAnsi) */
const sections = [
  {
    title: '1. Vue d ensemble',
    blocks: [
      {
        type: 'p',
        text:
          'BoToSchool est un portail scolaire fullstack. Une seule application Next.js contient l interface (app/, frontend/), l API (app/api), la logique metier (lib/), et l acces donnees (Prisma + PostgreSQL). Deploiement typique : Vercel.',
      },
      {
        type: 'h',
        text: 'Flux typique',
      },
      {
        type: 'bullets',
        items: [
          'Navigateur -> page React -> fetch /api/...',
          'requireAuth / requireAdmin (JWT cookie httpOnly)',
          'lib/ (regles metier) -> Prisma -> PostgreSQL',
          'Reponse JSON ou fichier (PDF, Excel)',
        ],
      },
    ],
  },
  {
    title: '2. Architecture et stack',
    blocks: [
      {
        type: 'table',
        headers: ['Couche', 'Dossier', 'Role'],
        rows: [
          ['UI', 'app/, frontend/', 'Pages par role'],
          ['API', 'app/api/**/route.ts', 'REST handlers'],
          ['Metier', 'lib/', 'Auth, EDT, notes, IA...'],
          ['Donnees', 'prisma/', 'Schema PostgreSQL'],
        ],
      },
      {
        type: 'bullets',
        items: [
          'Next.js App Router + TypeScript',
          'Prisma ORM, Zod validation, bcryptjs',
          'JWT + cookies httpOnly par role',
          'OpenAI (chat/RAG/OCR structure), pdf.co (OCR)',
          'pdf-lib / jspdf / xlsx pour exports',
          'Tailwind + Radix UI',
        ],
      },
      {
        type: 'h',
        text: 'Roles',
      },
      {
        type: 'table',
        headers: ['Role', 'Garde', 'Espace'],
        rows: [
          ['Admin', 'requireAdmin()', '/admin'],
          ['Eleve', 'requireAuth()', 'dashboard eleve'],
          ['Parent', 'requireParent()', '/parent'],
          ['Prof', 'requireProf()', '/prof'],
          ['Chauffeur', 'requireDriver()', 'transport'],
        ],
      },
    ],
  },
  {
    title: '3. Authentification - fonctions',
    blocks: [
      {
        type: 'h',
        text: 'lib/auth.ts',
      },
      {
        type: 'bullets',
        items: [
          'generateToken : cree JWT access/refresh (studentId ou adminId)',
          'verifyToken : decode et valide ; erreurs expire/invalide',
          'setAuthCookie / clearAuthCookie : cookie auth-token httpOnly',
          'requireAuth : impose une session eleve valide',
        ],
      },
      {
        type: 'h',
        text: 'lib/admin-auth.ts (et parent/prof/driver)',
      },
      {
        type: 'bullets',
        items: [
          'requireAdmin : cookie admin + verifyAdminToken + Admin.isActive en base',
          'Meme pattern pour parent, professeur, chauffeur',
          'Pourquoi httpOnly : le JS navigateur ne lit pas le token (anti XSS)',
        ],
      },
      {
        type: 'p',
        text:
          'Routes : POST /api/auth/login, /api/admin/auth/login, logout par role, GET /api/auth/me, POST /api/auth/refresh.',
      },
    ],
  },
  {
    title: '4. Base de donnees Prisma',
    blocks: [
      {
        type: 'p',
        text:
          'Le fichier prisma/schema.prisma definit les modeles. Prisma genere un client TypeScript. On utilise findMany/create/update/transactions plutot que du SQL brut.',
      },
      {
        type: 'table',
        headers: ['Modele', 'Role metier'],
        rows: [
          ['Student / Parent / Admin', 'Acteurs'],
          ['Classe / Room', 'Groupes et salles (capacite)'],
          ['ClassScheduleSlot', 'Creneaux EDT'],
          ['StudentGrade / Module*', 'Notes et modules'],
          ['StudentMonthlyPaymentEntry', 'Paiements'],
          ['ChatMessage / Knowledge*', 'Chat + RAG'],
          ['TransportTrip / Bus*', 'Transport live'],
          ['Orientation* / Gallery*', 'Orientation, galerie'],
          ['AttestationRequest', 'Attestations'],
          ['ClassRosterArchive', 'Archives listes'],
        ],
      },
    ],
  },
  {
    title: '5. Classes, salles, emploi du temps',
    blocks: [
      {
        type: 'h',
        text: 'lib/schedule-config.ts',
      },
      {
        type: 'bullets',
        items: [
          'normalizeScheduleTime : 8h00 -> 08:00',
          'buildScheduleTimeAxis : grille = base + heures des creneaux (alignement Excel)',
          'timeToRowIndex : position d un creneau sur l axe',
          'timeOverlap / overlapsLunchBreak : conflits et pause',
        ],
      },
      {
        type: 'h',
        text: 'lib/schedule-room.ts',
      },
      {
        type: 'bullets',
        items: [
          'classHeadcountForRoom : effectif reel ou capacite prevue',
          'pickRoomForClassHeadcount : plus petite salle libre assez grande',
          'isRoomLargeEnoughForHeadcount : controle a la creation manuelle',
        ],
      },
      {
        type: 'h',
        text: 'lib/edt-xlsx-import.ts',
      },
      {
        type: 'bullets',
        items: [
          'detectWorkbookFormat : DATA_COURS ou grille Emploi du temps',
          'parseGridCell : matiere + prof + salle',
          'resolveClassDef : 6e A -> filiere College',
          'ensureClasses / Professors / Rooms : creation auto',
          'importEdtFromExcelBuffer : orchestration complete vers la base',
        ],
      },
      {
        type: 'h',
        text: 'lib/schedule-export.ts',
      },
      {
        type: 'bullets',
        items: [
          'buildScheduleExportGrid : meme grille que le site (fusion lignes)',
          'downloadSchedulePdf / downloadScheduleExcel : export client',
        ],
      },
      {
        type: 'p',
        text:
          'API : import-xlsx, generate schedule, CRUD slots, rooms. UI : admin/classes (filtres niveau/annee, grille, boutons PDF/Excel).',
      },
    ],
  },
  {
    title: '6. Notes et bulletins',
    blocks: [
      {
        type: 'bullets',
        items: [
          'Saisie notes -> StudentGrade',
          'Validation admin par semestre avant diffusion eleve/parent',
          'Bulletin page admin : filtres, validation, import PDF scanne',
        ],
      },
      {
        type: 'h',
        text: 'lib/bulletin-pdf-extract.ts',
      },
      {
        type: 'bullets',
        items: [
          'isPdfCoApiKeyConfigured / isOpenAiApiKeyConfigured',
          'uploadPdfToPdfCo puis OCR (json/text)',
          'OpenAI structure le bulletin -> Excel .xlsx',
          'N importe PAS automatiquement les notes en base (par design)',
        ],
      },
      {
        type: 'p',
        text:
          'GET extract-pdf : ready si cles presentes. POST : fichier PDF -> Excel. Le bandeau config ne s affiche que si une cle manque vraiment.',
      },
    ],
  },
  {
    title: '7. Paiements, IA, transport',
    blocks: [
      {
        type: 'h',
        text: 'Paiements',
      },
      {
        type: 'bullets',
        items: [
          'payments-recap / treasury-analytics : agregats et stats',
          'Exports PDF : student-payment-pdf, payments-recap-pdf, treasury-analytics-pdf',
          'API /api/admin/payments/*',
        ],
      },
      {
        type: 'h',
        text: 'Intelligence artificielle',
      },
      {
        type: 'bullets',
        items: [
          'openai.ts : client OpenAI',
          'ai-assistant*.ts : chat contextuel',
          'RAG : KnowledgeDocument + KnowledgeChunk + embeddings',
          'API /api/chat, /api/rag/ingest',
        ],
      },
      {
        type: 'h',
        text: 'Transport',
      },
      {
        type: 'bullets',
        items: [
          'trip-service : demarrer / terminer trajet',
          'haversine : distance GPS',
          'Espaces admin live, parent suivi, chauffeur',
        ],
      },
    ],
  },
  {
    title: '8. Autres domaines',
    blocks: [
      {
        type: 'table',
        headers: ['Domaine', 'Role'],
        rows: [
          ['Cantine / garde dejeuner', 'Menus, reservations, paiements'],
          ['Orientation', 'Annonces, questions, RDV'],
          ['Galerie', 'Albums photos par classe'],
          ['Absences / retards', 'Suivi presence'],
          ['Attestations', 'Demandes + PDF'],
          ['Objets trouves', 'Annonces'],
          ['Massar', 'File de sync externe'],
          ['Archives listes', 'Snapshot fin annee'],
          ['Messages / calendrier', 'Com et evenements'],
        ],
      },
    ],
  },
  {
    title: '9. Securite et patterns API',
    blocks: [
      {
        type: 'bullets',
        items: [
          'CSRF middleware, rate-limit, sanitize, file-validation',
          'audit.ts : journal d actions sensibles',
          'api-response : successResponse / errorResponse uniformes',
          'env.ts : validation Zod des variables',
        ],
      },
      {
        type: 'h',
        text: 'Pattern Route Handler',
      },
      {
        type: 'bullets',
        items: [
          '1. await requireAdmin() (ou autre role)',
          '2. Valider body avec Zod',
          '3. Appeler Prisma / lib metier',
          '4. Retourner successResponse ou errorResponse',
        ],
      },
      {
        type: 'p',
        text:
          'Separation : React = affichage + fetch ; route = auth + validation ; lib = regles ; Prisma = persistance.',
      },
    ],
  },
  {
    title: '10. Inventaire API (prefixe)',
    blocks: [
      {
        type: 'table',
        headers: ['Prefixe', 'Contenu'],
        rows: [
          ['/api/auth', 'Login eleve, me, refresh'],
          ['/api/admin/*', 'Back-office complet'],
          ['/api/parent/*', 'Espace parent'],
          ['/api/prof/*', 'Espace professeur'],
          ['/api/student/*', 'Espace eleve'],
          ['/api/canteen', 'Menus / reservations'],
          ['/api/transport', 'Trips chauffeur'],
          ['/api/chat / rag', 'Assistant IA'],
          ['/api/attestations', 'Demandes'],
          ['/api/health', 'Sante serveur'],
        ],
      },
      {
        type: 'p',
        text:
          'Chaque fichier route.ts exporte GET, POST, PUT, PATCH et/ou DELETE selon le besoin REST. Plus de 170 routes couvrent le metier scolaire.',
      },
    ],
  },
  {
    title: '11. Variables d environnement',
    blocks: [
      {
        type: 'bullets',
        items: [
          'DATABASE_URL / DATABASE_DIRECT_URL : PostgreSQL',
          'JWT_SECRET : signature des tokens (obligatoire en prod)',
          'OPENAI_API_KEY : chat et extraction bulletin',
          'PDF_CO_API_KEY : OCR bulletins',
          'Vercel : Settings -> Environment Variables -> Redeploy apres ajout',
        ],
      },
    ],
  },
  {
    title: '12. Plan de presentation jury',
    blocks: [
      {
        type: 'bullets',
        items: [
          '1. Probleme : multi-acteurs (admin, eleve, parent, prof, chauffeur)',
          '2. Solution : portail unique avec droits par role',
          '3. Architecture : monolite Next.js en couches',
          '4. Demo EDT : import Excel -> classes/profs/salles -> grille -> export',
          '5. Demo IA : PDF scanne -> OCR -> Excel',
          '6. Securite : JWT cookie, Zod, rate limit, CSRF',
          '7. Qualite : TypeScript, tests, logs, audit',
        ],
      },
      {
        type: 'p',
        text:
          'Note : commenter chaque ligne de chaque fichier rendrait le depot illisible. Cette documentation centralise l explication pour la soutenance. Detail fichier par fichier disponible sur demande pour un module precis.',
      },
    ],
  },
  {
    title: 'Annexe A - Cookies JWT et RBAC',
    blocks: [
      {
        type: 'bullets',
        items: [
          'Eleve : auth-token ; Admin : admin-token ; Prof : prof-token ; Parent : parent-token ; Chauffeur : driver-token',
          'middleware.ts protege /admin, /prof, /driver (cookie) ; JWT verifie dans layouts/API',
          'Roles Admin : ADMIN, SUPER_ADMIN, SCOLARITE, STAFF, PROFESSEUR',
          'lib/admin/rbac.ts : can(role), permissions students/attestations/messages/kb/settings',
          'lib/2fa.ts : double authentification TOTP eleve',
        ],
      },
    ],
  },
  {
    title: 'Annexe B - IA (dossier ai/)',
    blocks: [
      {
        type: 'bullets',
        items: [
          'assistant/ : intent, FAQ, tools OpenAI, memoire conversation',
          'rag/ : embeddings, chunking, ingestion, retrieval + citations',
          'voice/ : STT, TTS, state machine idle/listening/speaking',
          'Pages /assistant ; API /api/chat, /api/tts, /api/rag/ingest',
          'Assistant admin : guides features + tools stats',
        ],
      },
    ],
  },
  {
    title: 'Annexe C - Carte admin complete',
    blocks: [
      {
        type: 'bullets',
        items: [
          'Classes, EDT, bulletin OCR, paiements, fin annee, absences',
          'Personnel, transport GPS, cantine, garde dejeuner, orientation',
          'Galerie, calendrier, objets perdus, association, attestations QR',
          'MASSAR (file sync MEN), archives, KB/RAG, audit, inscriptions',
        ],
      },
      {
        type: 'p',
        text:
          'Volumes : 170+ routes API, 150+ modules lib/, 250+ composants frontend/, 40+ modeles Prisma. Voir aussi docs/DOCUMENTATION_TECHNIQUE_COMPLETE.md.',
      },
    ],
  },
]

function wrapText(text, font, size, maxWidth) {
  const words = String(text).split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

async function main() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxW = PAGE.w - MARGIN.l - MARGIN.r

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - MARGIN.t

  const newPage = () => {
    page = doc.addPage([PAGE.w, PAGE.h])
    y = PAGE.h - MARGIN.t
    page.drawText('BoToSchool - Documentation technique', {
      x: MARGIN.l,
      y: PAGE.h - 28,
      size: 8,
      font,
      color: COLORS.muted,
    })
    y = PAGE.h - MARGIN.t
  }

  const ensure = (need) => {
    if (y - need < MARGIN.b) newPage()
  }

  // Cover
  page.drawRectangle({ x: 0, y: PAGE.h - 120, width: PAGE.w, height: 120, color: COLORS.headerBg })
  page.drawText('BoToSchool', {
    x: MARGIN.l,
    y: PAGE.h - 55,
    size: 28,
    font: fontBold,
    color: COLORS.white,
  })
  page.drawText('Documentation technique complete', {
    x: MARGIN.l,
    y: PAGE.h - 85,
    size: 14,
    font,
    color: COLORS.white,
  })
  y = PAGE.h - 150
  const intro =
    'Document de soutenance : architecture, modules, fonctions cles et explication du code. Couvre auth, Prisma, EDT, notes/bulletins, paiements, IA, transport, securite et inventaire API.'
  for (const line of wrapText(intro, font, 11, maxW)) {
    page.drawText(line, { x: MARGIN.l, y, size: 11, font, color: COLORS.text })
    y -= 16
  }
  y -= 12

  for (const section of sections) {
    ensure(40)
    page.drawText(section.title, {
      x: MARGIN.l,
      y,
      size: 14,
      font: fontBold,
      color: COLORS.accent,
    })
    y -= 8
    page.drawLine({
      start: { x: MARGIN.l, y },
      end: { x: PAGE.w - MARGIN.r, y },
      thickness: 1,
      color: COLORS.line,
    })
    y -= 18

    for (const block of section.blocks) {
      if (block.type === 'h') {
        ensure(24)
        page.drawText(block.text, {
          x: MARGIN.l,
          y,
          size: 11,
          font: fontBold,
          color: COLORS.text,
        })
        y -= 16
      } else if (block.type === 'p') {
        for (const line of wrapText(block.text, font, 10, maxW)) {
          ensure(14)
          page.drawText(line, { x: MARGIN.l, y, size: 10, font, color: COLORS.text })
          y -= 13
        }
        y -= 6
      } else if (block.type === 'bullets') {
        for (const item of block.items) {
          const lines = wrapText(`- ${item}`, font, 10, maxW - 8)
          for (const line of lines) {
            ensure(14)
            page.drawText(line, { x: MARGIN.l + 4, y, size: 10, font, color: COLORS.text })
            y -= 13
          }
        }
        y -= 6
      } else if (block.type === 'table') {
        const cols = block.headers.length
        const colW = maxW / cols
        const rowH = 16
        ensure(rowH * (block.rows.length + 2))
        // header
        page.drawRectangle({
          x: MARGIN.l,
          y: y - 4,
          width: maxW,
          height: rowH,
          color: COLORS.soft,
        })
        block.headers.forEach((h, i) => {
          page.drawText(String(h).slice(0, 28), {
            x: MARGIN.l + 3 + i * colW,
            y: y,
            size: 8,
            font: fontBold,
            color: COLORS.text,
          })
        })
        y -= rowH
        for (const row of block.rows) {
          ensure(rowH + 4)
          row.forEach((cell, i) => {
            page.drawText(String(cell).slice(0, 32), {
              x: MARGIN.l + 3 + i * colW,
              y,
              size: 8,
              font,
              color: COLORS.text,
            })
          })
          y -= rowH
        }
        y -= 8
      }
    }
    y -= 10
  }

  const dir = dirname(outPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  const bytes = await doc.save()
  writeFileSync(outPath, bytes)
  console.log('PDF ecrit :', outPath)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
