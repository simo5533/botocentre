/**
 * PDF detaille : chaque role — interfaces (UI) + services
 * Sources : docs/FONCTIONS_APP.md, lib/*-dashboard-nav.ts, AdminShell, portal-guides
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'deliverables')
const outPath = join(outDir, 'BoToSchool-Roles-Interfaces-Services.pdf')

const PAGE = { w: 595.28, h: 841.89 }
const M = { l: 42, r: 42, t: 48, b: 40 }
const C = {
  text: rgb(0.12, 0.14, 0.18),
  muted: rgb(0.38, 0.4, 0.44),
  accent: rgb(0.05, 0.35, 0.55),
  roleBg: rgb(0.05, 0.35, 0.55),
  line: rgb(0.82, 0.85, 0.88),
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

/** @type {Array<{ role: string, login: string, compte: string, interface: string[], services: Array<{menu:string, path:string, ui:string, actions:string}> }>} */
const ROLES = [
  {
    role: 'ADMINISTRATION (SUPER_ADMIN)',
    login: '/admin/login',
    compte: 'admin@ecole.ma / admin123',
    interface: [
      'Sidebar gauche (272px) : logo BotoSchool + menu par rubriques repliables',
      'Topbar : titre page + Administration | recherche Ctrl+K | notifications | profil',
      'Mobile : menu Tous les services (drawer) + meme rubriques que PC',
      'Agent IA : page /admin/agent + bouton flottant vers la page Agent',
      'Footer connecte sur toutes les pages',
    ],
    services: [
      { menu: 'Dashboard', path: '/admin/dashboard', ui: 'KPI, cartes, assistant Ask BotoSchool', actions: 'Stats eleves, attestations, tresorerie' },
      { menu: 'Agent IA', path: '/admin/agent', ui: 'Chat pleine page + sidebar actions', actions: 'CRUD eleves, classes, paiements, absences, EDT...' },
      { menu: 'Tresorerie', path: '/admin/payments', ui: 'Tableau paiements + bot comptable analytics', actions: 'Saisie mensuelle, impayes, export PDF' },
      { menu: 'Eleves', path: '/admin/students', ui: 'Liste filtres + fiche eleve', actions: 'Creer, modifier, photo, classe, blocage login' },
      { menu: 'Inscriptions', path: '/admin/inscriptions', ui: 'Liste demandes + formulaire ajout', actions: 'Approuver, refuser, creer compte' },
      { menu: 'Classes', path: '/admin/classes', ui: 'Grille classes + detail EDT', actions: 'CRUD, creneaux, import Excel EDT, messages' },
      { menu: 'Archives', path: '/admin/archives', ui: 'Export effectifs', actions: 'PDF / Excel archives' },
      { menu: 'Absences', path: '/admin/absences', ui: 'Tableau filtres classe/date', actions: 'Saisir, justifier, supprimer' },
      { menu: 'Base de donnees', path: '/admin/base-donnees', ui: 'Import / OCR bulletin', actions: 'Extraction PDF vers Excel' },
      { menu: 'Bulletin', path: '/admin/bulletin', ui: 'Notes par classe/semestre', actions: 'Validation, publication eleves' },
      { menu: 'Modules par annee', path: '/admin/modules-par-annee', ui: 'Coefficients matieres', actions: 'Configurer modules par niveau' },
      { menu: 'Decisions', path: '/admin/decisions', ui: 'Passage / redoublement', actions: 'Decisions fin annee' },
      { menu: 'Attestations', path: '/admin/attestations', ui: 'File demandes', actions: 'Traiter, PDF, statuts' },
      { menu: 'MASSAR', path: '/admin/massar', ui: 'Sync export', actions: 'Notes et absences vers MEN' },
      { menu: 'Calendrier', path: '/admin/calendar', ui: 'Liste evenements', actions: 'Examens, vacances, excursions' },
      { menu: 'Communication', path: '/admin/parent-messages', ui: 'Messages + rapports prof', actions: 'Echanges parents / rapports' },
      { menu: 'Association parents', path: '/admin/association-parents', ui: 'Membres, reunions', actions: 'Gestion association' },
      { menu: 'Orientation', path: '/admin/orientation', ui: 'Annonces concours', actions: 'Publications, reunions, Q/R' },
      { menu: 'Cantine', path: '/admin/canteen', ui: 'Menus semaine', actions: 'Tarifs, reservations' },
      { menu: 'Garde dejeuner', path: '/admin/garde-dejeuner', ui: 'Inscriptions garde', actions: 'Suivi paiements garde' },
      { menu: 'Transport', path: '/admin/transport', ui: 'Lignes, bus, groupes', actions: 'Plans transport, demandes' },
      { menu: 'Transport live', path: '/admin/transport-live', ui: 'Carte GPS temps reel', actions: 'Suivi trajets chauffeurs' },
      { menu: 'Objets perdus', path: '/admin/objets-perdus', ui: 'Liste signalements', actions: 'Perdu / trouve' },
      { menu: 'Galerie', path: '/admin/gallery', ui: 'Albums photos', actions: 'Publication medias' },
      { menu: 'Personnel', path: '/admin/personnel', ui: 'Liste staff', actions: 'Profs, secretaires, chauffeurs (SUPER_ADMIN)' },
      { menu: 'Knowledge Base', path: '/admin/kb', ui: 'Documents RAG', actions: 'Alimentation IA eleve' },
      { menu: 'Audit logs', path: '/admin/audit-logs', ui: 'Journal actions', actions: 'Tracabilite (SUPER_ADMIN)' },
      { menu: 'Parametres', path: '/admin/settings', ui: 'Config ecole', actions: 'Annee scolaire, profil (SUPER_ADMIN)' },
    ],
  },
  {
    role: 'SECRETARIAT (SCOLARITE)',
    login: '/admin/login ou /secretaire/login',
    compte: 'scolarite@ecole.ma / admin123 (si cree via seed script)',
    interface: [
      'Meme shell admin que SUPER_ADMIN',
      'Menu identique SAUF : pas Personnel, Parametres, Audit logs',
      'Topbar + sidebar + mobile drawer identiques',
    ],
    services: [
      { menu: 'Tous modules admin', path: '(voir admin)', ui: 'Memes ecrans admin', actions: 'Scolarite, inscriptions, absences, bulletins...' },
      { menu: 'Exclu', path: '-', ui: '-', actions: 'Personnel, Parametres systeme, Audit logs' },
    ],
  },
  {
    role: 'ELEVE',
    login: '/login (onglet Eleve)',
    compte: 'adam@ecole.ma / adam1234',
    interface: [
      'Desktop : sidebar navigation (sous-pages) ou sections sur /dashboard',
      'Topbar : logo BotoSchool + recherche + notifications + avatar',
      'Mobile : barre Tous les services + menu drawer',
      'Agent IA : bouton flottant (panneau chat)',
      'Assistant vocal optionnel : /assistant',
    ],
    services: [
      { menu: 'Tableau de bord', path: '/dashboard', ui: 'KPI, actions rapides, carte Agent IA', actions: 'Vue globale scolarite' },
      { menu: 'Mes notes', path: '/dashboard?section=notes', ui: 'Grille notes / moyennes', actions: 'Consulter notes publiees' },
      { menu: 'Absences', path: '/dashboard?section=absences', ui: 'Liste par date/matiere', actions: 'Voir justifie / non justifie' },
      { menu: 'Messages classe', path: '/dashboard?section=class', ui: 'Fil annonces classe', actions: 'Lire messages prof/admin' },
      { menu: 'Calendrier', path: '/dashboard?section=calendar', ui: 'Calendrier evenements', actions: 'Examens, vacances' },
      { menu: 'Galerie', path: '/dashboard/gallery', ui: 'Albums photos', actions: 'Consulter medias ecole' },
      { menu: 'Orientation', path: '/dashboard/orientation', ui: 'Annonces concours', actions: 'Mes demandes, Je n ai pas compris' },
      { menu: 'Attestations', path: '/dashboard?section=attestations', ui: 'Liste demandes', actions: 'Demander + telecharger PDF' },
      { menu: 'Documents', path: '/dashboard?section=documents', ui: 'Fichiers ecole', actions: 'Telecharger documents' },
      { menu: 'Inscriptions', path: '/dashboard/inscriptions', ui: 'Suivi dossier', actions: 'Reinscription portail' },
      { menu: 'Cantine', path: '/dashboard?section=canteen', ui: 'Menu semaine', actions: 'Consulter menus' },
      { menu: 'Transport', path: '/dashboard/transport', ui: 'Carte bus (si actif)', actions: 'Suivi trajet' },
      { menu: 'Objets perdus', path: '/dashboard/objets-perdus', ui: 'Liste + signalement', actions: 'Signaler objet perdu' },
      { menu: 'Support', path: '/dashboard?section=support', ui: 'Contact scolarite', actions: 'Demande aide admin' },
      { menu: 'Agent IA', path: 'FAB chat', ui: 'Panneau chat flottant', actions: 'Notes, bulletin PDF, EDT, absences, FAQ' },
      { menu: 'Parametres', path: '/settings/appearance', ui: 'Theme / apparence', actions: 'Preferences affichage' },
    ],
  },
  {
    role: 'PARENT',
    login: '/parent/login',
    compte: 'parent.alami@ecole.ma / parent123',
    interface: [
      'Sidebar gauche : logo + menu services parent',
      'Topbar : nom parent + role Parent | avatar | deconnexion',
      'Mobile : drawer Tous les services',
      'Agent IA : bouton flottant',
    ],
    services: [
      { menu: 'Tableau de bord', path: '/parent/dashboard', ui: 'Cartes enfants rattaches', actions: 'Vue synthese par enfant' },
      { menu: 'Absences', path: '/parent/absences', ui: 'Liste absences enfant', actions: 'Suivi assiduite' },
      { menu: 'Communication', path: '/parent/communication', ui: 'Messages ecole', actions: 'Echanges avec administration' },
      { menu: 'Orientation', path: '/parent/orientation', ui: 'Annonces concours', actions: 'Reunions, concours' },
      { menu: 'Galerie', path: '/parent/gallery', ui: 'Photos ecole', actions: 'Consulter albums' },
      { menu: 'Transport', path: '/parent/transport', ui: 'Infos transport enfant', actions: 'Ligne, horaires' },
      { menu: 'Association parents', path: '/parent/association', ui: 'Espace association', actions: 'Activites, membres' },
      { menu: 'Objets perdus', path: '/parent/objets-perdus', ui: 'Signalements', actions: 'Consulter / signaler' },
      { menu: 'Agent IA', path: 'FAB chat', ui: 'Chat assistant', actions: 'Notes enfant, absences, EDT, bulletins' },
    ],
  },
  {
    role: 'PROFESSEUR',
    login: '/prof/login',
    compte: 'prof@ecole.ma / prof123',
    interface: [
      'Sidebar : logo + menu prof',
      'Topbar : nom prof + Professeur | avatar | deconnexion',
      'Dashboard sections via ?section= (classes, notes, absences...)',
      'Agent IA : bouton flottant (actions sur SES classes uniquement)',
    ],
    services: [
      { menu: 'Tableau de bord', path: '/prof/dashboard', ui: 'Vue classes affectees', actions: 'Acces rapide services' },
      { menu: 'Mes classes', path: '/prof/dashboard?section=classes', ui: 'Liste classes', actions: 'Effectifs par classe' },
      { menu: 'Notes', path: '/prof/dashboard?section=notes', ui: 'Saisie notes', actions: 'Agent IA : note Omar 15' },
      { menu: 'Rapports', path: '/prof/dashboard?section=rapports', ui: 'Rapports parents', actions: 'Communication pedagogique' },
      { menu: 'Communication parents', path: '/prof/dashboard?section=communication', ui: 'Messages parents', actions: 'Envoi infos classe' },
      { menu: 'Absences & retards', path: '/prof/dashboard?section=absences', ui: 'Liste + saisie', actions: 'Agent IA : ajoute absence [nom]' },
      { menu: 'Emploi du temps', path: '/prof/dashboard?section=schedule', ui: 'Grille EDT', actions: 'Cours jour / semaine' },
      { menu: 'Orientation', path: '/prof/orientation', ui: 'Publications', actions: 'Consulter annonces' },
      { menu: 'Agent IA', path: 'FAB chat', ui: 'Chat operationnel', actions: 'EDT, eleves, absences, notes aleatoires' },
    ],
  },
  {
    role: 'CHAUFFEUR',
    login: '/driver/login',
    compte: 'chauffeur@ecole.ma / chauffeur123',
    interface: [
      'Header simplifie chauffeur',
      'Page transport principale',
      'Pas de sidebar multi-services (focus trajet)',
    ],
    services: [
      { menu: 'Transport', path: '/driver/transport', ui: 'Liste trajets + carte', actions: 'Demarrer/pause/fin trajet, GPS live' },
      { menu: 'Eleves ligne', path: '/driver/transport', ui: 'Liste embarques', actions: 'Voir eleves du bus' },
      { menu: 'Suivi live', path: '/driver/transport', ui: 'Position GPS', actions: 'Notifications parents approche arret' },
    ],
  },
  {
    role: 'INSCRIPTION PUBLIQUE',
    login: '/inscription (sans compte)',
    compte: 'Aucun — formulaire public',
    interface: [
      'Page publique hors portail connecte',
      'Formulaire demande inscription ecole',
    ],
    services: [
      { menu: 'Inscription ecole', path: '/inscription', ui: 'Formulaire multi-etapes', actions: 'Deposer demande inscription' },
      { menu: 'Suivi', path: '-', ui: '-', actions: 'Traitement cote admin Inscriptions' },
    ],
  },
]

async function main() {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxW = PAGE.w - M.l - M.r

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - M.t
  let pageNo = 1

  const footer = () => {
    page.drawText(`BoToSchool - Roles, interfaces et services - p.${pageNo}`, {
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

  const drawLines = (lines, size, f, color, indent = 0) => {
    for (const line of lines) {
      ensure(12)
      page.drawText(line, { x: M.l + indent, y, size, font: f, color })
      y -= size + 2
    }
  }

  const sectionTitle = (t) => {
    ensure(40)
    page.drawRectangle({ x: M.l, y: y - 4, width: maxW, height: 22, color: C.roleBg })
    page.drawText(ascii(t), { x: M.l + 8, y: y + 2, size: 12, font: bold, color: C.white })
    y -= 32
  }

  const subTitle = (t) => {
    ensure(24)
    page.drawText(ascii(t), { x: M.l, y, size: 10, font: bold, color: C.accent })
    y -= 14
  }

  const paragraph = (t, size = 9.5) => {
    drawLines(wrap(t, font, size, maxW), size, font, C.text)
    y -= 4
  }

  const bullet = (t) => {
    for (const line of wrap(`- ${t}`, font, 9, maxW - 8)) {
      ensure(12)
      page.drawText(line, { x: M.l + 4, y, size: 9, font, color: C.text })
      y -= 11
    }
  }

  // Cover
  page.drawRectangle({ x: 0, y: PAGE.h - 150, width: PAGE.w, height: 150, color: C.roleBg })
  page.drawText('BoToSchool', { x: M.l, y: PAGE.h - 58, size: 30, font: bold, color: C.white })
  page.drawText('Chaque role : interfaces et services', { x: M.l, y: PAGE.h - 92, size: 14, font, color: C.white })
  page.drawText('Guide UI/UX + fonctionnalites par portail', { x: M.l, y: PAGE.h - 115, size: 10, font, color: C.white })
  y = PAGE.h - 175
  paragraph(
    'Document de reference : pour chaque role (Admin, Secretariat, Eleve, Parent, Prof, Chauffeur), description de l interface (navigation, ecrans) et des services disponibles avec chemins URL.',
  )
  paragraph('Comptes demo : npx prisma db seed | Source : docs/FONCTIONS_APP.md')

  for (const roleData of ROLES) {
    newPage()
    sectionTitle(roleData.role)

    subTitle('Connexion')
    bullet(`URL : ${roleData.login}`)
    bullet(`Compte demo : ${roleData.compte}`)
    y -= 6

    subTitle('Interface (navigation et ecrans)')
    roleData.interface.forEach(bullet)
    y -= 6

    subTitle('Services — menu, chemin, interface, actions')
    ensure(20)
    page.drawText(ascii('Menu'), { x: M.l, y, size: 8, font: bold, color: C.muted })
    page.drawText(ascii('Chemin'), { x: M.l + 95, y, size: 8, font: bold, color: C.muted })
    y -= 12

    for (const svc of roleData.services) {
      ensure(36)
      page.drawRectangle({ x: M.l, y: y - 2, width: maxW, height: 1, color: C.line })
      y -= 8
      page.drawText(ascii(svc.menu).slice(0, 28), { x: M.l, y, size: 8.5, font: bold, color: C.text })
      page.drawText(ascii(svc.path).slice(0, 32), { x: M.l + 95, y, size: 8, font, color: C.accent })
      y -= 11
      for (const line of wrap(`UI: ${svc.ui}`, font, 8, maxW - 4)) {
        ensure(11)
        page.drawText(line, { x: M.l + 4, y, size: 8, font, color: C.text })
        y -= 10
      }
      for (const line of wrap(`Services: ${svc.actions}`, font, 8, maxW - 4)) {
        ensure(11)
        page.drawText(line, { x: M.l + 4, y, size: 8, font, color: C.muted })
        y -= 10
      }
      y -= 4
    }
  }

  newPage()
  sectionTitle('RECAPITULATIF AGENT IA PAR ROLE')
  ;[
    'Admin : page /admin/agent + FAB — CRUD complet ecole (eleves, classes, paiements, absences, personnel...)',
    'Eleve : FAB chat — consultation notes, bulletins, EDT, absences, attestations, FAQ portail',
    'Parent : FAB chat — donnees enfants rattaches uniquement',
    'Prof : FAB chat — ses classes : notes, absences, EDT, listes eleves',
    'Chauffeur : pas d Agent IA dedie — interface transport uniquement',
    'Detail admin : docs/admin-assistant-fonctions.md',
    'Detail prof : docs/prof-assistant-fonctions.md',
  ].forEach(bullet)

  footer()
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })
  writeFileSync(outPath, await doc.save())
  console.log('OK', outPath, 'pages', pageNo)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
