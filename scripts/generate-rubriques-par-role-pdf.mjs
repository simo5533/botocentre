/**
 * PDF : Rubriques et fonctions par role (BoToSchool)
 * Source : docs/FONCTIONS_APP.md + menus lib/*-dashboard-nav.ts + prisma/seed.ts
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'deliverables', 'BoToSchool-Rubriques-Par-Role.pdf')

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

const PORTAILS = [
  ['Administration', '/admin/login', 'SUPER_ADMIN, SCOLARITE'],
  ['Eleve', '/login', 'Compte eleve'],
  ['Parent', '/parent/login', 'Compte parent'],
  ['Professeur', '/prof/login', 'PROFESSEUR'],
  ['Chauffeur', '/driver/login', 'DRIVER'],
  ['Inscription publique', '/inscription', 'Sans compte'],
]

const COMPTES_DEMO = [
  ['Administration', 'admin@ecole.ma', 'admin123', '/admin/login'],
  ['Secretariat (si cree)', 'scolarite@ecole.ma', 'admin123', '/admin/login ou /secretaire/login'],
  ['Professeur', 'prof@ecole.ma', 'prof123', '/prof/login'],
  ['Eleve', 'adam@ecole.ma', 'adam1234', '/login (onglet Eleve)'],
  ['Parent', 'parent.alami@ecole.ma', 'parent123', '/parent/login'],
  ['Chauffeur', 'chauffeur@ecole.ma', 'chauffeur123', '/driver/login'],
  ['Autres eleves (seed)', '*@ecole.ma (classes)', 'password123', '/login'],
]

const ADMIN_SCOLARITE = [
  ['Etudiants', '/admin/students', 'CRUD, photo, classe, export, blocage connexion'],
  ['Demandes inscription', '/admin/inscriptions', 'Lister, approuver, refuser'],
  ['Classes', '/admin/classes', 'CRUD, capacite, EDT, messages classe'],
  ['Archives effectifs', '/admin/archives', 'Effectifs archives PDF/Excel'],
  ['Absences', '/admin/absences', 'Saisir, justifier, filtrer'],
  ['Base de donnees', '/admin/base-donnees', 'Import/extraction PDF, Excel, OCR'],
  ['Bulletin', '/admin/bulletin', 'Notes, validation, publication'],
  ['Modules par annee', '/admin/modules-par-annee', 'Matieres par niveau'],
  ['Decisions', '/admin/decisions', 'Passage, redoublement, fin annee'],
  ['Attestations', '/admin/attestations', 'Traiter demandes, PDF, statuts'],
  ['MASSAR', '/admin/massar', 'Sync notes/absences'],
  ['Calendrier', '/admin/calendar', 'Evenements, examens, vacances'],
]

const ADMIN_TRESORERIE = [
  ['Tresorerie', '/admin/payments', 'Paiements mensuels, impayes, historique'],
  ['Communication parents', '/admin/parent-messages', 'Messages + rapports prof'],
  ['Association parents', '/admin/association-parents', 'Membres, reunions'],
]

const ADMIN_SERVICES = [
  ['Orientation & concours', '/admin/orientation', 'Publications, reunions'],
  ['Cantine', '/admin/canteen', 'Menus, tarifs, reservations'],
  ['Garde dejeuner', '/admin/garde-dejeuner', 'Inscriptions garde'],
  ['Transport', '/admin/transport', 'Lignes, bus, demandes'],
  ['Transport live', '/admin/transport-live', 'Suivi GPS trajets'],
  ['Objets perdus', '/admin/objets-perdus', 'Signalements'],
  ['Galerie', '/admin/gallery', 'Albums photos'],
]

const ADMIN_ORG = [
  ['Dashboard', '/admin/dashboard', 'KPI + Agent IA'],
  ['Agent IA', '/admin/agent', 'Assistant operationnel complet'],
  ['Personnel', '/admin/personnel', 'Profs, secretaires, chauffeurs (SUPER_ADMIN)'],
  ['Knowledge Base', '/admin/kb', 'Documents RAG IA eleve'],
  ['Audit logs', '/admin/audit-logs', 'Journal actions (SUPER_ADMIN)'],
  ['Parametres', '/admin/settings', 'Annee scolaire, profil (SUPER_ADMIN)'],
]

const ELEVE = [
  ['Tableau de bord', '/dashboard', 'KPI, actions rapides'],
  ['Mes notes', '/dashboard?section=notes', 'Consulter notes publiees'],
  ['Absences', '/dashboard?section=absences', 'Justifiee / non justifiee'],
  ['Messages classe', '/dashboard?section=class', 'Messages admin/prof'],
  ['Calendrier', '/dashboard?section=calendar', 'Evenements ecole'],
  ['Galerie', '/dashboard/gallery', 'Photos'],
  ['Orientation', '/dashboard/orientation', 'Concours, reunions'],
  ['Attestations', '/dashboard?section=attestations', 'Demander PDF'],
  ['Documents', '/dashboard?section=documents', 'Fichiers scolaires'],
  ['Inscriptions', '/dashboard/inscriptions', 'Suivi / reinscription'],
  ['Cantine', '/dashboard?section=canteen', 'Menus / reservations'],
  ['Transport', '/dashboard/transport', 'Choix de ligne'],
  ['Objets perdus', '/dashboard/objets-perdus', 'Signaler / consulter'],
  ['Support', '/dashboard?section=support', 'Aide scolarite'],
  ['Agent IA', 'Bouton flottant', 'Notes, bulletin, EDT, absences...'],
]

const PARENT = [
  ['Tableau de bord', '/parent/dashboard', 'Vue enfants rattaches'],
  ['Absences', '/parent/absences', 'Absences de l eleve'],
  ['Communication', '/parent/communication', 'Messages ecole'],
  ['Orientation', '/parent/orientation', 'Concours / reunions'],
  ['Galerie', '/parent/gallery', 'Photos'],
  ['Transport', '/parent/transport', 'Infos transport'],
  ['Association parents', '/parent/association', 'Espace association'],
  ['Objets perdus', '/parent/objets-perdus', 'Signalements'],
  ['Agent IA', 'Bouton flottant', 'Notes enfants, absences, EDT...'],
]

const PROF = [
  ['Tableau de bord', '/prof/dashboard', 'Classes affectees'],
  ['Mes classes', '/prof/dashboard?section=classes', 'Liste classes'],
  ['Notes', '/prof/dashboard?section=notes', 'Saisie notes (Agent IA: note Omar 15)'],
  ['Rapports', '/prof/dashboard?section=rapports', 'Rapports parents'],
  ['Communication parents', '/prof/dashboard?section=communication', 'Messages'],
  ['Absences & retards', '/prof/dashboard?section=absences', 'Consulter + saisir (Agent IA)'],
  ['Emploi du temps', '/prof/dashboard?section=schedule', 'Cours jour/semaine'],
  ['Orientation', '/prof/orientation', 'Publications'],
  ['Agent IA', 'Bouton flottant', 'EDT, eleves, absences, notes (ses classes)'],
]

const CHAUFFEUR = [['Transport', '/driver/transport', 'Trajets, eleves ligne, suivi live']]

async function main() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxW = PAGE.w - M.l - M.r

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - M.t
  let pageNo = 1

  const footer = () => {
    page.drawText(`BoToSchool - Rubriques par role - p.${pageNo}`, {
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
  const table3 = (rows, colW = [120, 130, maxW - 250]) => {
    for (const row of rows) {
      ensure(14)
      let x = M.l
      for (let i = 0; i < 3; i++) {
        const cellFont = i === 0 ? bold : font
        const cellSize = i === 0 ? 9 : 8.5
        const lines = wrap(row[i] ?? '', cellFont, cellSize, colW[i] - 4)
        page.drawText(lines[0] ?? '', { x: x + 2, y, size: cellSize, font: cellFont, color: C.text })
        x += colW[i]
      }
      y -= 12
    }
    y -= 6
  }

  // Cover
  page.drawRectangle({ x: 0, y: PAGE.h - 140, width: PAGE.w, height: 140, color: C.header })
  page.drawText('BoToSchool', { x: M.l, y: PAGE.h - 55, size: 28, font: bold, color: C.white })
  page.drawText('Rubriques et fonctions par role', { x: M.l, y: PAGE.h - 85, size: 13, font, color: C.white })
  page.drawText('Guide portails : Admin, Eleve, Parent, Prof, Chauffeur', {
    x: M.l,
    y: PAGE.h - 108,
    size: 10,
    font,
    color: C.white,
  })
  y = PAGE.h - 170
  p('Catalogue des menus et rubriques par portail. Comptes de demonstration inclus.')
  p('Source markdown : docs/FONCTIONS_APP.md — Septembre 2026')

  title('Portails et connexion')
  table3([['Portail', 'URL connexion', 'Role']], [100, 140, maxW - 240])
  table3(PORTAILS, [100, 140, maxW - 240])

  title('Comptes de demonstration (seed)')
  p('Ces comptes existent apres : npx prisma db seed')
  table3([['Role', 'Email', 'Mot de passe / URL']], [90, 150, maxW - 240])
  for (const [role, email, pwd, url] of COMPTES_DEMO) {
    table3([[role, email, `${pwd} — ${url}`]], [90, 150, maxW - 240])
  }
  p('SCOLARITE : pas de Personnel, Parametres, Audit logs.', 9)

  title('1. Administration — Scolarite')
  table3([['Rubrique', 'Chemin', 'Fonctions']], [115, 115, maxW - 230])
  table3(ADMIN_SCOLARITE, [115, 115, maxW - 230])

  h('Tresorerie et communication')
  table3(ADMIN_TRESORERIE, [115, 115, maxW - 230])

  h('Vie scolaire et services')
  table3(ADMIN_SERVICES, [115, 115, maxW - 230])

  h('Organisation et Agent IA')
  table3(ADMIN_ORG, [115, 115, maxW - 230])

  newPage()
  title('2. Portail eleve')
  table3([['Rubrique', 'Chemin', 'Description']], [115, 130, maxW - 245])
  table3(ELEVE, [115, 130, maxW - 245])

  title('3. Portail parent')
  table3(PARENT, [115, 130, maxW - 245])

  title('4. Portail professeur')
  table3(PROF, [115, 130, maxW - 245])
  p('Agent IA prof : notes, absences, EDT, listes eleves — uniquement ses classes.', 9)

  title('5. Portail chauffeur')
  table3(CHAUFFEUR, [115, 130, maxW - 245])

  title('6. Agent IA administration (resume)')
  ;[
    'Eleves : ajouter, modifier, supprimer, lister (ex. Ajoute Sara Benali sara@test.com)',
    'Paiements : impayes, enregistrer, supprimer',
    'Inscriptions : demandes en attente, approuver, refuser',
    'Classes : lister, creer, modifier, supprimer',
    'Absences : lister, ajouter, justifier, supprimer',
    'Attestations, calendrier, personnel, stats dashboard',
    'Suppressions : confirmation UI obligatoire',
    'Detail complet : docs/admin-assistant-fonctions.md',
  ].forEach((line) => {
    ensure(12)
    for (const l of wrap(`- ${line}`, font, 9, maxW - 4)) {
      ensure(12)
      page.drawText(l, { x: M.l + 3, y, size: 9, font, color: C.text })
      y -= 11
    }
  })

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
