/**
 * Génère un PDF soutenance : exigences fonctionnelles / non fonctionnelles
 * + aspects techniques / non techniques - BoToSchool
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'deliverables', 'BoToSchool-Exigences-Soutenance.pdf')

const PAGE = { w: 595.28, h: 841.89 } // A4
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

const sections = [
  {
    title: '1. Introduction',
    blocks: [
      {
        type: 'p',
        text:
          'Ce document presente les exigences et dimensions du projet BoToSchool (portail scolaire fullstack). Il distingue clairement : exigences fonctionnelles, exigences non fonctionnelles, aspects techniques et aspects non techniques.',
      },
      {
        type: 'table',
        headers: ['Dimension', 'Question', 'Exemple'],
        rows: [
          ['Fonctionnel', 'Que fait le systeme ?', 'Notes, paiements, chat IA'],
          ['Non fonctionnel', 'Comment se comporte-t-il ?', 'Securite, performance'],
          ['Technique', 'Avec quels outils ?', 'Next.js, Prisma, JWT'],
          ['Non technique', 'Organisation / metier ?', 'Process validation notes'],
        ],
      },
    ],
  },
  {
    title: '2. Exigences fonctionnelles',
    blocks: [
      {
        type: 'h',
        text: '2.1 Authentification et comptes',
      },
      {
        type: 'bullets',
        items: [
          'F01 - Se connecter avec identifiants (tous les roles)',
          'F02 - Se deconnecter et invalider la session',
          'F03 - Acceder uniquement a son espace selon le role',
          'F04 - Creer / gerer comptes admin, eleves, parents, profs',
          'F05 - Definir ou reinitialiser un mot de passe',
          'F06 - Double authentification (si activee)',
        ],
      },
      {
        type: 'h',
        text: '2.2 Gestion scolaire',
      },
      {
        type: 'bullets',
        items: [
          'F10 - CRUD eleves (fiche, classe, annee)',
          'F11 - Gerer classes, niveaux, sections',
          'F12 - Gerer annee scolaire et periodes',
          'F13 - Consulter / editer emploi du temps',
          'F14 - Saisir et modifier des notes',
          'F15 - Valider les notes avant diffusion (regle cle)',
          'F16 - Consulter notes / moyennes / bulletin si valide',
          'F17 - Gerer les absences',
          'F18 - Demandes d inscription',
          'F19 - Demandes d attestation',
          'F20 - Module orientation',
          'F21 - Archivage / export de fin d annee',
        ],
      },
      {
        type: 'note',
        text:
          'Regle metier F15 : une note n est visible eleve/parent que si validatedAt est renseigne.',
      },
      {
        type: 'h',
        text: '2.3 Espace parent',
      },
      {
        type: 'bullets',
        items: [
          'F30 - Voir le(s) enfant(s) lies',
          'F31 - Suivre notes, absences, emploi du temps',
          'F32 - Voir situation des paiements',
          'F33 - Recevoir notifications / emails',
          'F34 - Suivre le transport de l enfant',
        ],
      },
      {
        type: 'h',
        text: '2.4 Espace professeur',
      },
      {
        type: 'bullets',
        items: [
          'F40 - Voir ses classes / modules',
          'F41 - Saisir notes et rapports',
          'F42 - Consulter effectifs / planning',
        ],
      },
      {
        type: 'h',
        text: '2.5 Tresorerie et paiements',
      },
      {
        type: 'bullets',
        items: [
          'F50 - Enregistrer un paiement mensuel (motif, montant, methode)',
          'F51 - Consulter l historique (sans ecrasement silencieux)',
          'F52 - Recaps par mois / eleve / classe',
          'F53 - Exporter PDF recus / recaps',
          'F54 - Bot analytics : KPI, graphiques, export PDF dashboard',
        ],
      },
      {
        type: 'note',
        text:
          'Regle metier : paiements append-only - on ajoute des ecritures, on conserve l historique comptable.',
      },
      {
        type: 'h',
        text: '2.6 Transport scolaire',
      },
      {
        type: 'bullets',
        items: [
          'F60 - Creer / gerer trajets',
          'F61 - Chauffeur demarre / termine un trajet',
          'F62 - Envoi periodique de position GPS',
          'F63 - Admin / parent visualisent la position live',
          'F64 - Notifications liees au transport',
        ],
      },
      {
        type: 'h',
        text: '2.7 Communication, IA et contenu',
      },
      {
        type: 'bullets',
        items: [
          'F70 - Chat / assistant sur contenu ecole',
          'F71 - RAG : reponses basees sur documents indexes',
          'F72 - Synthese vocale TTS (si active)',
          'F73 - Notifications in-app',
          'F74 - Envoi d emails (reclamation, scolarite...)',
          'F75 - Galerie photos / albums',
          'F76 - Contenus / liens portail',
        ],
      },
      {
        type: 'h',
        text: '2.8 Documents et outils admin',
      },
      {
        type: 'bullets',
        items: [
          'F80 - Generer PDF (bulletin, carte eleve, recus, exports)',
          'F81 - Extraire bulletin PDF vers Excel (OCR + IA)',
          'F82 - Export archives Excel / PDF',
          'F83 - QR codes',
          'F84 - Sync Massar (si configure)',
          'F85 - Tableau de bord admin (stats, alertes)',
        ],
      },
      {
        type: 'note',
        text:
          'Pipeline F81 : Upload PDF -> OCR pdf.co -> structuration OpenAI -> Excel. Verification humaine obligatoire avant import notes.',
      },
    ],
  },
  {
    title: '3. Exigences non fonctionnelles',
    blocks: [
      {
        type: 'h',
        text: '3.1 Securite',
      },
      {
        type: 'bullets',
        items: [
          'NF01 - Authentification obligatoire sur zones privees',
          'NF02 - Isolation stricte des roles (RBAC)',
          'NF03 - Mots de passe hashes (bcrypt), jamais en clair',
          'NF04 - Tokens JWT en cookies httpOnly',
          'NF05 - Validation des entrees (Zod)',
          'NF06 - Rate limiting (login, TTS, APIs sensibles)',
          'NF07 - Protection CSRF sur mutations',
          'NF08 - Secrets hors code (variables d environnement)',
          'NF09 - Audit logs des actions sensibles',
          'NF10 - Sanitization anti-XSS',
        ],
      },
      {
        type: 'h',
        text: '3.2 Performance',
      },
      {
        type: 'bullets',
        items: [
          'NF20 - Portails utilisables rapidement apres chargement',
          'NF21 - APIs metier reactives (hors IA/OCR)',
          'NF22 - OCR/IA : latence acceptable (30s-2min), timeout gere',
          'NF23 - Cache Redis / LRU pour rate-limit et caches',
        ],
      },
      {
        type: 'h',
        text: '3.3 Fiabilite et disponibilite',
      },
      {
        type: 'bullets',
        items: [
          'NF30 - Erreurs API renvoyees proprement (JSON + message)',
          'NF31 - Panne OpenAI/pdf.co ne bloque pas la scolarite de base',
          'NF32 - Deploiement cloud stable (Vercel + Neon)',
          'NF33 - Migrations base de donnees versionnees (Prisma)',
        ],
      },
      {
        type: 'h',
        text: '3.4 Usabilite',
      },
      {
        type: 'bullets',
        items: [
          'NF40 - Navigation claire par role',
          'NF41 - Responsive desktop + mobile',
          'NF42 - Messages d erreur comprehensibles (FR)',
          'NF43 - UI coherente (design system / Radix)',
        ],
      },
      {
        type: 'h',
        text: '3.5 Maintenabilite, observabilite, scalabilite',
      },
      {
        type: 'bullets',
        items: [
          'NF50 - TypeScript strict',
          'NF51 - Separation UI / API / lib / Prisma',
          'NF52 - ESLint + Prettier',
          'NF53 - Tests Jest + Playwright',
          'NF54 - Hooks Git (Husky)',
          'NF60 - Logs structures + redaction secrets',
          'NF61 - Monitoring Sentry',
          'NF62 - Metriques Prometheus / analytics',
          'NF63 - Correlation ID des requetes',
          'NF64 - Minimisation acces donnees personnelles',
          'NF70 - Support multi-utilisateurs ecole',
          'NF71 - Scaling via plateforme serverless',
          'NF72 - Navigateurs modernes supportes',
        ],
      },
    ],
  },
  {
    title: '4. Aspects techniques',
    blocks: [
      {
        type: 'h',
        text: '4.1 Architecture',
      },
      {
        type: 'p',
        text:
          'Architecture monolithe fullstack Next.js App Router, organisee en couches : interface React -> Route Handlers (API) -> logique metier (lib/) -> Prisma ORM -> PostgreSQL (Neon). Middleware Edge pour filtrer les prefixes proteges (/admin, /prof, etc.).',
      },
      {
        type: 'p',
        text:
          'Flux : [UI roles] -> [API JWT + Zod] -> [lib metier] -> [Prisma] -> [PostgreSQL] + services externes (OpenAI, pdf.co, Redis, email).',
      },
      {
        type: 'h',
        text: '4.2 Stack principale',
      },
      {
        type: 'table',
        headers: ['Couche', 'Technologies'],
        rows: [
          ['Langage', 'TypeScript'],
          ['Frontend', 'React 19, Next.js 16, Tailwind 4, Radix, Framer Motion'],
          ['Data client', 'TanStack React Query, React Hook Form'],
          ['Backend', 'Route Handlers, Zod'],
          ['ORM / DB', 'Prisma 5, PostgreSQL (Neon)'],
          ['Auth', 'jsonwebtoken, bcryptjs, cookies httpOnly'],
          ['IA', 'OpenAI, RAG, @xenova/transformers, pdf.co'],
          ['Documents', 'pdf-lib, @react-pdf/renderer, xlsx, qrcode'],
          ['Charts', 'Recharts'],
          ['Infra', 'Vercel, ioredis, Sentry, prom-client'],
          ['Qualite', 'Jest, Playwright, ESLint, Prettier, Husky'],
        ],
      },
      {
        type: 'h',
        text: '4.3 Techniques et patterns cles',
      },
      {
        type: 'bullets',
        items: [
          'JWT multi-cookies : isolation eleve / admin / parent / prof / driver',
          'requireAdmin() / requireAuth() : verification reelle cote API',
          'RBAC admin pour droits fins',
          'Paiements append-only (integrite comptable)',
          'Workflow validatedAt pour diffusion des notes',
          'RAG : embeddings + retrieval + generation',
          'Pipeline OCR -> LLM -> Excel pour bulletins',
          'Analytics tresorerie + export PDF dashboard',
          'Rate limiting anti-bruteforce',
          'CSRF middleware sur mutations',
          'Feature flags pour activer des modules',
          'Correlation ID pour debug production',
        ],
      },
      {
        type: 'h',
        text: '4.4 Entites de donnees centrales',
      },
      {
        type: 'p',
        text:
          'Student, Parent, Admin, Classe, StudentGrade, StudentMonthlyPaymentEntry, ClassScheduleSlot, KnowledgeDocument / KnowledgeChunk, trajets transport, galerie, inscriptions, attestations.',
      },
    ],
  },
  {
    title: '5. Aspects non techniques',
    blocks: [
      {
        type: 'h',
        text: '5.1 Organisation scolaire',
      },
      {
        type: 'bullets',
        items: [
          'Roles humains : direction, scolarite, professeurs, parents, eleves, chauffeurs',
          'Responsabilites : qui valide les notes ? qui saisit les paiements ?',
          'Calendrier scolaire : periodes, cloture d annee',
          'Communication : qui recoit quelles alertes',
        ],
      },
      {
        type: 'h',
        text: '5.2 Processus metier',
      },
      {
        type: 'bullets',
        items: [
          'Publication notes : saisie -> controle -> validation -> diffusion',
          'Encaissement : paiement -> recu -> suivi impayes',
          'Inscription : demande -> etude -> creation de comptes',
          'Transport : planning -> suivi live -> incidents',
          'Bulletin OCR : PDF -> extraction -> verification humaine -> Excel',
        ],
      },
      {
        type: 'h',
        text: '5.3 Conduite de projet',
      },
      {
        type: 'bullets',
        items: [
          'Methode iterative, Git, branches, revues de code',
          'Livrables : application web, seeds, scripts, documentation, soutenance',
          'Repartition : frontend, backend, IA, tests, docs',
          'Risques : cles API, quotas OpenAI, variables Vercel, donnees sensibles',
          'Formation utilisateurs (admins / parents)',
        ],
      },
      {
        type: 'h',
        text: '5.4 Juridique, ethique et budget',
      },
      {
        type: 'bullets',
        items: [
          'Donnees personnelles (notes, photos, GPS) : acces restreint par role',
          'L IA assiste ; elle ne remplace pas la validation humaine',
          'Couts : Vercel, Neon, OpenAI, pdf.co',
          'Documentation utilisateur et slides de soutenance',
        ],
      },
    ],
  },
  {
    title: '6. Tableau croise (exemples)',
    blocks: [
      {
        type: 'table',
        headers: ['Exemple', 'Fonctionnel', 'Non fonct.', 'Technique', 'Non technique'],
        rows: [
          ['Notes', 'Saisir/voir/valider', 'Confidentialite', 'validatedAt, Zod, JWT', 'Process scolarite'],
          ['Paiements', 'Historiser / PDF', 'Tracabilite', 'Append-only, pdf-lib', 'Regles comptables'],
          ['Login', 'Se connecter', 'Securite', 'bcrypt, JWT, rate-limit', 'Politique MDP'],
          ['Chat IA', 'Poser une question', 'Pertinence', 'RAG, OpenAI', 'Contenu fourni'],
          ['OCR', 'PDF -> Excel', 'Robustesse', 'pdf.co + GPT + xlsx', 'Verif. humaine'],
          ['Transport', 'Bus en live', 'Fraicheur GPS', 'API GPS, Haversine', 'Organisation trajets'],
        ],
      },
    ],
  },
  {
    title: '7. Synthese orale (jury)',
    blocks: [
      {
        type: 'p',
        text:
          'Fonctionnel : le systeme couvre la scolarite multi-acteurs (notes, paiements, transport, documents, assistant IA).',
      },
      {
        type: 'p',
        text:
          'Non fonctionnel : priorite a la securite (JWT, RBAC, validation), la performance, la maintenabilite et l observabilite.',
      },
      {
        type: 'p',
        text:
          'Technique : monolithe Next.js en couches, Prisma/PostgreSQL, IA (RAG/OCR), exports PDF/Excel, deploiement Vercel.',
      },
      {
        type: 'p',
        text:
          'Non technique : processus ecole (validation des notes, controle des extractions), roles humains et conduite de projet.',
      },
    ],
  },
]

function wrapText(text, font, size, maxWidth) {
  const words = text.split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      line = test
    } else {
      if (line) lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

async function main() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - MARGIN.t
  let pageNum = 1

  const contentWidth = PAGE.w - MARGIN.l - MARGIN.r

  function drawFooter() {
    page.drawLine({
      start: { x: MARGIN.l, y: 34 },
      end: { x: PAGE.w - MARGIN.r, y: 34 },
      thickness: 0.5,
      color: COLORS.line,
    })
    page.drawText('BoToSchool - Exigences soutenance', {
      x: MARGIN.l,
      y: 20,
      size: 8,
      font,
      color: COLORS.muted,
    })
    const label = `Page ${pageNum}`
    const w = font.widthOfTextAtSize(label, 8)
    page.drawText(label, {
      x: PAGE.w - MARGIN.r - w,
      y: 20,
      size: 8,
      font,
      color: COLORS.muted,
    })
  }

  function newPage() {
    drawFooter()
    page = doc.addPage([PAGE.w, PAGE.h])
    pageNum += 1
    y = PAGE.h - MARGIN.t
  }

  function ensureSpace(needed) {
    if (y - needed < MARGIN.b + 20) newPage()
  }

  function drawTitlePage() {
    page.drawRectangle({
      x: 0,
      y: PAGE.h - 160,
      width: PAGE.w,
      height: 160,
      color: COLORS.headerBg,
    })
    page.drawText('BoToSchool', {
      x: MARGIN.l,
      y: PAGE.h - 70,
      size: 28,
      font: fontBold,
      color: COLORS.white,
    })
    page.drawText('Portail scolaire fullstack', {
      x: MARGIN.l,
      y: PAGE.h - 98,
      size: 12,
      font,
      color: COLORS.white,
    })
    page.drawText('Document de soutenance', {
      x: MARGIN.l,
      y: PAGE.h - 130,
      size: 14,
      font: fontBold,
      color: COLORS.white,
    })

    y = PAGE.h - 200
    const titleLines = [
      'Exigences fonctionnelles',
      'Exigences non fonctionnelles',
      'Aspects techniques',
      'Aspects non techniques',
    ]
    for (const t of titleLines) {
      page.drawText('-  ' + t, {
        x: MARGIN.l,
        y,
        size: 13,
        font,
        color: COLORS.text,
      })
      y -= 28
    }

    y -= 20
    page.drawText('Projet : student-portal-app / BoToSchool', {
      x: MARGIN.l,
      y,
      size: 10,
      font,
      color: COLORS.muted,
    })
    y -= 18
    page.drawText('Format : A4  |  Usage : preparation jury / slides', {
      x: MARGIN.l,
      y,
      size: 10,
      font,
      color: COLORS.muted,
    })
    drawFooter()
    newPage()
  }

  function drawSectionTitle(title) {
    ensureSpace(40)
    page.drawRectangle({
      x: MARGIN.l,
      y: y - 8,
      width: contentWidth,
      height: 26,
      color: COLORS.headerBg,
    })
    page.drawText(title, {
      x: MARGIN.l + 10,
      y: y,
      size: 12,
      font: fontBold,
      color: COLORS.white,
    })
    y -= 36
  }

  function drawHeading(text) {
    ensureSpace(28)
    page.drawText(text, {
      x: MARGIN.l,
      y,
      size: 11,
      font: fontBold,
      color: COLORS.accent,
    })
    y -= 18
  }

  function drawParagraph(text) {
    const lines = wrapText(text, font, 9.5, contentWidth)
    for (const line of lines) {
      ensureSpace(14)
      page.drawText(line, {
        x: MARGIN.l,
        y,
        size: 9.5,
        font,
        color: COLORS.text,
      })
      y -= 13
    }
    y -= 6
  }

  function drawNote(text) {
    const lines = wrapText(text, font, 9, contentWidth - 16)
    const boxH = lines.length * 12 + 14
    ensureSpace(boxH + 8)
    page.drawRectangle({
      x: MARGIN.l,
      y: y - boxH + 12,
      width: contentWidth,
      height: boxH,
      color: COLORS.soft,
    })
    let ty = y
    for (const line of lines) {
      page.drawText(line, {
        x: MARGIN.l + 8,
        y: ty,
        size: 9,
        font,
        color: COLORS.accent,
      })
      ty -= 12
    }
    y -= boxH + 8
  }

  function drawBullets(items) {
    for (const item of items) {
      const lines = wrapText(item, font, 9, contentWidth - 14)
      ensureSpace(lines.length * 12 + 4)
      page.drawText('-', {
        x: MARGIN.l,
        y,
        size: 9,
        font,
        color: COLORS.accent,
      })
      let first = true
      for (const line of lines) {
        page.drawText(line, {
          x: MARGIN.l + 12,
          y,
          size: 9,
          font,
          color: COLORS.text,
        })
        y -= 12
        first = false
      }
      y -= 2
    }
    y -= 4
  }

  function drawTable(headers, rows) {
    const cols = headers.length
    const colW = contentWidth / cols
    const rowH = 28
    const headerH = 22

    ensureSpace(headerH + 8)
    page.drawRectangle({
      x: MARGIN.l,
      y: y - 6,
      width: contentWidth,
      height: headerH,
      color: COLORS.headerBg,
    })
    headers.forEach((h, i) => {
      const cellLines = wrapText(h, fontBold, 7.5, colW - 6)
      page.drawText(cellLines[0] || h, {
        x: MARGIN.l + i * colW + 3,
        y: y,
        size: 7.5,
        font: fontBold,
        color: COLORS.white,
      })
    })
    y -= headerH + 4

    for (const row of rows) {
      ensureSpace(rowH + 4)
      // soft zebra
      page.drawRectangle({
        x: MARGIN.l,
        y: y - rowH + 12,
        width: contentWidth,
        height: rowH,
        color: COLORS.soft,
      })
      row.forEach((cell, i) => {
        const lines = wrapText(String(cell), font, 7, colW - 6).slice(0, 2)
        let cy = y
        for (const line of lines) {
          page.drawText(line, {
            x: MARGIN.l + i * colW + 3,
            y: cy,
            size: 7,
            font,
            color: COLORS.text,
          })
          cy -= 9
        }
      })
      y -= rowH
    }
    y -= 10
  }

  drawTitlePage()

  for (const section of sections) {
    drawSectionTitle(section.title)
    for (const block of section.blocks) {
      if (block.type === 'h') drawHeading(block.text)
      else if (block.type === 'p') drawParagraph(block.text)
      else if (block.type === 'note') drawNote(block.text)
      else if (block.type === 'bullets') drawBullets(block.items)
      else if (block.type === 'table') drawTable(block.headers, block.rows)
    }
    y -= 8
  }

  drawFooter()

  mkdirSync(dirname(outPath), { recursive: true })
  const bytes = await doc.save()
  writeFileSync(outPath, bytes)
  console.log('PDF genere:', outPath)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
