/**
 * Génère un guide Excel : chaque fonction du site + comment y accéder
 * (Admin, Élève, Parent, Prof, Chauffeur, Public)
 */
import * as XLSX from 'xlsx'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(__dirname, '..', 'deliverables', 'BoToSchool-Guide-Acces-Toutes-Fonctions.xlsx')

const HEADERS = [
  'Espace',
  'Module',
  'Fonction',
  'Qui peut y acceder',
  'Chemin menu / URL',
  'Comment acceder (etapes)',
  'Ce que vous pouvez faire',
  'Conseil pour tester',
]

/** @type {string[][]} */
const rows = []

function add(espace, module, fonction, qui, chemin, etapes, actions, conseil) {
  rows.push([espace, module, fonction, qui, chemin, etapes, actions, conseil])
}

// ===== INTRO / CONNEXIONS =====
add(
  'Tous',
  'Connexion',
  'Ouvrir le site',
  'Tout le monde',
  'URL du site (ex. https://votresite.vercel.app)',
  '1) Ouvrir Chrome ou Edge 2) Coller l URL fournie par l admin 3) Attendre le chargement',
  'Acceder a la page d accueil / login',
  'Garder l URL dans les favoris',
)
add(
  'Admin',
  'Connexion',
  'Se connecter en administrateur',
  'Admin / Scolarite',
  '/admin/login',
  '1) Aller sur /admin/login 2) Saisir email + mot de passe admin 3) Cliquer Connexion',
  'Entrer dans le panel admin (menu gauche)',
  'Si erreur : verifier email/mdp, pas d espaces, redeploy si variables changees',
)
add(
  'Eleve',
  'Connexion',
  'Se connecter en eleve',
  'Eleve',
  '/login',
  '1) Aller sur /login 2) Email eleve + mot de passe 3) Connexion',
  'Acceder au dashboard eleve',
  'Compte test seed : mohamed@ecole.ma / password123 (si seed actif)',
)
add(
  'Parent',
  'Connexion',
  'Se connecter en parent',
  'Parent',
  '/parent/login',
  '1) Aller sur /parent/login 2) Email parent + mdp 3) Connexion',
  'Voir les infos de(s) enfant(s)',
  'Le parent doit etre lie a un eleve en base',
)
add(
  'Professeur',
  'Connexion',
  'Se connecter en professeur',
  'Professeur',
  '/prof/login',
  '1) Aller sur /prof/login 2) Email prof + mdp 3) Connexion',
  'Voir emploi du temps, notes, absences de ses classes',
  'Le compte doit avoir le role PROFESSEUR',
)
add(
  'Chauffeur',
  'Connexion',
  'Se connecter chauffeur (transport live)',
  'Chauffeur',
  '/driver/login',
  '1) Aller sur /driver/login 2) Identifiants chauffeur 3) Connexion',
  'Demarrer / suivre un trajet GPS',
  'Utiliser un telephone avec GPS active',
)
add(
  'Public',
  'Inscription',
  'Demande d inscription en ligne',
  'Visiteur (sans compte)',
  '/inscription',
  '1) Ouvrir /inscription 2) Remplir le formulaire 3) Envoyer',
  'Creer une demande visible ensuite dans Admin > Inscriptions',
  'Tester avec un faux email puis valider cote admin',
)

// ===== ADMIN =====
add(
  'Admin',
  'Dashboard',
  'Tableau de bord admin',
  'Admin',
  'Menu : Dashboard  |  /admin/dashboard',
  'Apres login admin, cliquer Dashboard dans le menu gauche',
  'Voir vue d ensemble / indicateurs',
  'Point de depart apres connexion',
)
add(
  'Admin',
  'Tresorerie',
  'Gerer les paiements',
  'Admin',
  'Menu : Tresorerie  |  /admin/payments',
  '1) Menu Tresorerie 2) Choisir mois / eleve 3) Saisir ou consulter paiements',
  'Enregistrer paiements, voir historique, recap, analytics, exporter PDF',
  'Creer d abord des eleves puis saisir un paiement du mois',
)
add(
  'Admin',
  'Tresorerie',
  'Export / analytics paiements',
  'Admin',
  '/admin/payments (boutons export / analytics)',
  'Dans Tresorerie, utiliser les boutons Recap / Analytics / Export PDF',
  'Telecharger PDF recap ou analytics',
  'Verifier qu il y a au moins quelques paiements saisis',
)
add(
  'Admin',
  'Etudiants',
  'Creer / modifier un eleve',
  'Admin',
  'Menu : Etudiants  |  /admin/students',
  '1) Menu Etudiants 2) Ajouter ou ouvrir une fiche 3) Remplir infos 4) Enregistrer',
  'CRUD eleves, export PDF fiche / paiements',
  'Creer 15 eleves pour tester une classe de 15',
)
add(
  'Admin',
  'Inscriptions',
  'Traiter les demandes d inscription',
  'Admin',
  'Menu : Inscriptions  |  /admin/inscriptions',
  '1) Menu Inscriptions 2) Ouvrir une demande 3) Accepter / refuser',
  'Valider les inscriptions venues de /inscription',
  'Creer d abord une demande publique puis revenir ici',
)
add(
  'Admin',
  'Classes',
  'Creer une classe (capacite)',
  'Admin',
  'Menu : Classes  |  /admin/classes',
  '1) Classes 2) Filtrer Niveau puis Annee 3) Creer une classe 4) Capacité = ex. 15',
  'Creer groupe, capacite max eleves',
  'Pour test manager : capacite 15',
)
add(
  'Admin',
  'Classes',
  'Ajouter des eleves a une classe',
  'Admin',
  '/admin/classes (classe selectionnee)',
  '1) Cliquer la classe 2) Ajouter des eleves 3) Selectionner jusqu a la capacite',
  'Remplir l effectif (ex. 15/15)',
  'Impossible de depasser la capacite',
)
add(
  'Admin',
  'Classes',
  'Gerer les salles (capacite places)',
  'Admin',
  '/admin/classes section Salles',
  '1) Classes 2) Section Salles 3) Ajouter salle (nom, zone, places)',
  'Creer salles utilisees dans l EDT ; generation auto choisit selon effectif',
  'Creer salle 10 places + salle 20 places pour voir le filtre',
)
add(
  'Admin',
  'Classes',
  'Ajouter un creneau manuellement',
  'Admin',
  '/admin/classes > Emploi du temps',
  '1) Selectionner classe 2) Ajouter un creneau 3) Jour, heures, matiere, prof, salle',
  'Creer un cours dans la grille',
  'Salle trop petite pour 15 eleves = grisee',
)
add(
  'Admin',
  'Classes',
  'Generer emploi du temps automatiquement',
  'Admin',
  '/admin/classes > Generer automatiquement',
  '1) Classe selectionnee 2) Bouton Generer automatiquement 3) Attendre',
  'Remplir la grille selon modules + dispos profs + salles',
  'Preparer Modules par annee + Personnel (dispos) avant',
)
add(
  'Admin',
  'Classes',
  'Importer emploi du temps Excel',
  'Admin',
  '/admin/classes > Importer Excel',
  '1) Choisir fichier Excel 2) Attendre message succes 3) Verifier la grille',
  'Importer classes, profs, modules, salles, creneaux depuis Excel',
  'Formats : DATA_COURS ou grille Emploi du temps',
)
add(
  'Admin',
  'Classes',
  'Telecharger EDT PDF ou Excel',
  'Admin',
  '/admin/classes > boutons PDF / Excel',
  '1) Classe avec creneaux 2) Cliquer PDF ou Excel',
  'Exporter la grille (meme design que le site)',
  'Apparait seulement s il y a des creneaux',
)
add(
  'Admin',
  'Classes',
  'Gerer absences sur un creneau',
  'Admin',
  '/admin/classes (icone absences sur creneau)',
  '1) Sur un creneau cliquer icone absences 2) Cocher eleves 3) Enregistrer',
  'Pointer absences du jour pour un cours',
  'Aussi possible cote prof',
)
add(
  'Admin',
  'Archives',
  'Archives effectifs de classe',
  'Admin',
  'Menu : Archives effectifs  |  /admin/archives',
  '1) Menu Archives 2) Consulter / exporter snapshots',
  'Voir historiques d effectifs archives',
  'Archiver depuis une classe si besoin',
)
add(
  'Admin',
  'Absences',
  'Vue globale des absences',
  'Admin',
  'Menu : Gestion des absences  |  /admin/absences',
  '1) Menu Absences 2) Filtrer classe / date',
  'Suivre les absences au niveau etablissement',
  'Saisir d abord des absences via classes ou prof',
)
add(
  'Admin',
  'Bulletin',
  'Consulter / valider les notes',
  'Admin',
  'Menu : Bulletin  |  /admin/bulletin',
  '1) Bulletin 2) Choisir niveau + annee + classe 3) Voir notes 4) Valider',
  'Valider pour rendre notes visibles eleves/parents',
  'Sans validation, eleves ne voient pas les notes',
)
add(
  'Admin',
  'Bulletin',
  'Importer bulletin scanne PDF -> Excel',
  'Admin',
  '/admin/bulletin section Importer PDF',
  '1) Choisir un PDF scanne 2) Lancer extraction 3) Telecharger Excel',
  'OCR (pdf.co) + IA (OpenAI) -> fichier Excel',
  'Necessite PDF_CO_API_KEY et OPENAI_API_KEY ; n ecrit pas auto en base',
)
add(
  'Admin',
  'Communication',
  'Messages / rapports parents',
  'Admin',
  'Menu : Communication & rapports  |  /admin/parent-messages',
  '1) Menu Communication 2) Lire / repondre messages',
  'Suivre echanges avec les parents',
  'Creer un message parent test avant',
)
add(
  'Admin',
  'Association Parents',
  'Gerer association parents',
  'Admin',
  'Menu : Association Parents  |  /admin/association-parents',
  '1) Menu Association 2) Membres / reunions / evenements',
  'Organiser association parents',
  'Completer cote parent /parent/association',
)
add(
  'Admin',
  'Modules par annee',
  'Configurer matieres / coefficients / heures',
  'Admin',
  'Menu : Modules par annee  |  /admin/modules-par-annee',
  '1) Modules par annee 2) Choisir annee 3) Ajouter modules (heures, coef)',
  'Base pour notes et generation EDT',
  'Obligatoire avant Generer automatiquement',
)
add(
  'Admin',
  'Decisions',
  'Decisions fin d annee (passage / redoublement)',
  'Admin',
  'Menu : Decisions  |  /admin/decisions',
  '1) Decisions 2) Calculer 3) Appliquer affectations',
  'Proposer / appliquer passage ou redoublement',
  'Avoir des notes sur l annee avant',
)
add(
  'Admin',
  'Orientation',
  'Publier orientation & concours',
  'Admin',
  'Menu : Orientation & Concours  |  /admin/orientation',
  '1) Orientation 2) Nouveau post 3) Cibler niveaux 4) Publier',
  'Annonces, questions, reunions orientation',
  'Verifier ensuite cote eleve/parent/prof',
)
add(
  'Admin',
  'Attestations',
  'Traiter demandes d attestation',
  'Admin',
  'Menu : Attestations  |  /admin/attestations',
  '1) Attestations 2) Ouvrir demande 3) Valider / telecharger PDF',
  'Gerir demandes et PDF avec verification',
  'Creer demande depuis espace eleve d abord',
)
add(
  'Admin',
  'MASSAR',
  'Sync MASSAR (MEN)',
  'Admin',
  'Menu : MASSAR  |  /admin/massar',
  '1) MASSAR 2) Configurer / lancer file de sync',
  'Preparer envoi absences/notes vers MASSAR',
  'Necessite config MASSAR activee',
)
add(
  'Admin',
  'Calendrier',
  'Evenements scolaires',
  'Admin',
  'Menu : Calendrier  |  /admin/calendar',
  '1) Calendrier 2) Ajouter evenement (examen, sortie...)',
  'Publier evenements visibles eleves',
  'Verifier cote /dashboard calendrier eleve',
)
add(
  'Admin',
  'Galerie',
  'Albums photos',
  'Admin',
  'Menu : Galerie  |  /admin/gallery',
  '1) Galerie 2) Creer album 3) Ajouter photos 4) Cibler classes',
  'Partager photos aux eleves/parents concernes',
  'Tester avec une classe precise',
)
add(
  'Admin',
  'Cantine',
  'Menus et reservations cantine',
  'Admin',
  'Menu : Cantine  |  /admin/canteen',
  '1) Cantine 2) Saisir menu semaine / tarifs 3) Voir reservations',
  'Gerer menus et abonnements',
  'Reservation eleve souvent >= 24h a l avance',
)
add(
  'Admin',
  'Garde Dejeuner',
  'Inscriptions garde dejeuner',
  'Admin',
  'Menu : Garde Dejeuner  |  /admin/garde-dejeuner',
  '1) Garde Dejeuner 2) Inscrire / suivre paiements',
  'Gerer la garde apres dejeuner',
  'Verifier mois et tarif',
)
add(
  'Admin',
  'Transport',
  'Plans transport / demandes',
  'Admin',
  'Menu : Transport  |  /admin/transport',
  '1) Transport 2) Gerer plans et demandes eleves',
  'Accepter demandes, organiser lignes',
  'Lie ensuite a Transport live',
)
add(
  'Admin',
  'Transport live',
  'Suivi GPS des bus',
  'Admin',
  'Menu : Transport live  |  /admin/transport-live',
  '1) Transport live 2) Voir trajets en cours',
  'Suivre positions bus en direct',
  'Chauffeur doit avoir demarre un trajet',
)
add(
  'Admin',
  'Objets perdus',
  'Moderer objets perdus/trouves',
  'Admin',
  'Menu : Objets perdus  |  /admin/objets-perdus',
  '1) Objets perdus 2) Voir / gerer annonces',
  'Moderation des annonces',
  'Creer une annonce cote eleve/parent',
)
add(
  'Admin',
  'Personnel',
  'Gerer profs / staff / dispos',
  'Admin',
  'Menu : Personnel  |  /admin/personnel',
  '1) Personnel 2) Creer compte 3) Modules + disponibilites',
  'Comptes profs, EDT perso, dispos pour generation auto',
  'Necessaire pour Generer automatiquement',
)
add(
  'Admin',
  'Knowledge Base',
  'Documents pour le chat IA (RAG)',
  'Admin',
  'Menu : Knowledge Base  |  /admin/kb',
  '1) KB 2) Ajouter documents 3) Indexer',
  'Alimenter l assistant IA avec docs ecole',
  'Puis tester /assistant ou chat',
)
add(
  'Admin',
  'Audit Logs',
  'Journal des actions',
  'Admin',
  'Menu : Audit Logs  |  /admin/audit-logs',
  '1) Audit Logs 2) Filtrer par date / acteur',
  'Voir qui a fait quoi (tracabilite)',
  'Utile apres un test sensible (paiement, validation notes)',
)
add(
  'Admin',
  'Parametres',
  'Config generale (periode, etc.)',
  'Admin',
  'Menu : Parametres  |  /admin/settings',
  '1) Parametres 2) Modifier periode courante (S1/S2/fin annee)',
  'Regler annee scolaire / periode affichage bulletin',
  'Impacte Bulletin et vues notes',
)

// ===== ELEVE =====
add(
  'Eleve',
  'Dashboard',
  'Tableau de bord eleve',
  'Eleve',
  '/dashboard',
  'Apres login eleve, page d accueil',
  'Vue d ensemble scolarite',
  'Verifier que la classe est assignee',
)
add(
  'Eleve',
  'Notes',
  'Voir mes notes / bulletin',
  'Eleve',
  'Menu : Mes notes  |  /dashboard?section=notes',
  '1) Menu Mes notes 2) Consulter (si validees par admin)',
  'Voir notes et moyennes',
  'Si vide : admin n a pas encore valide le bulletin',
)
add(
  'Eleve',
  'Absences',
  'Voir mes absences',
  'Eleve',
  'Menu : Absences',
  '1) Menu Absences',
  'Consulter historique absences',
  'Saisir absences cote admin/prof d abord',
)
add(
  'Eleve',
  'Messages classe',
  'Lire messages de la classe',
  'Eleve',
  'Menu : Messages de la classe',
  '1) Messages de la classe',
  'Lire communications admin/classe',
  'Admin envoie un message depuis Classes',
)
add(
  'Eleve',
  'Calendrier',
  'Voir calendrier scolaire',
  'Eleve',
  'Menu : Calendrier',
  '1) Calendrier',
  'Evenements (examens, sorties...)',
  'Crees dans Admin > Calendrier',
)
add(
  'Eleve',
  'Galerie',
  'Voir albums photos',
  'Eleve',
  '/dashboard/gallery',
  '1) Menu Galerie',
  'Voir photos des albums ciblant sa classe',
  'Album doit cibler sa classe',
)
add(
  'Eleve',
  'Orientation',
  'Orientation & concours',
  'Eleve',
  '/dashboard/orientation',
  '1) Menu Orientation 2) Lire posts / poser questions',
  'Infos orientation, marque comme lu / compris',
  'Posts publies par admin',
)
add(
  'Eleve',
  'Attestations',
  'Demander une attestation',
  'Eleve',
  'Menu : Attestations',
  '1) Attestations 2) Nouvelle demande 3) Suivre statut',
  'Demander attestation de scolarite etc.',
  'Admin traite ensuite dans Attestations',
)
add(
  'Eleve',
  'Documents',
  'Documents scolaires',
  'Eleve',
  'Menu : Documents',
  '1) Documents',
  'Consulter documents mis a disposition',
  '-',
)
add(
  'Eleve',
  'Inscriptions',
  'Suivre inscriptions',
  'Eleve',
  '/dashboard/inscriptions',
  '1) Menu Inscriptions',
  'Suivre demarches inscription',
  '-',
)
add(
  'Eleve',
  'Cantine',
  'Reserver / voir menu cantine',
  'Eleve',
  'Menu : Cantine',
  '1) Cantine 2) Voir menu 3) Reserver (si ouvert)',
  'Reservations repas',
  'Souvent reservation au moins 24h avant',
)
add(
  'Eleve',
  'Transport',
  'Demande / suivi transport',
  'Eleve',
  '/dashboard/transport',
  '1) Menu Transport',
  'Choisir plan transport / suivre',
  'Admin valide cote Transport',
)
add(
  'Eleve',
  'Objets perdus',
  'Declarer / consulter objets perdus',
  'Eleve',
  '/dashboard/objets-perdus',
  '1) Objets perdus 2) Ajouter annonce ou consulter',
  'Annonces objets perdus/trouves',
  'Ajouter une photo si possible',
)
add(
  'Eleve',
  'Support / Chat IA',
  'Assistant IA',
  'Eleve',
  '/assistant ou Support',
  '1) Ouvrir Assistant / Support 2) Poser une question',
  'Aide automatique (FAQ + OpenAI + RAG)',
  'Tester aussi apres ajout docs dans Knowledge Base',
)
add(
  'Eleve',
  'Emploi du temps',
  'Voir mon emploi du temps',
  'Eleve',
  'Dashboard (section calendrier / EDT selon UI)',
  '1) Se connecter 2) Consulter la grille d emploi du temps de sa classe',
  'Voir creneaux, salles, profs',
  'EDT doit etre cree cote Admin > Classes',
)

// ===== PARENT =====
add(
  'Parent',
  'Dashboard',
  'Tableau de bord parent',
  'Parent',
  '/parent/dashboard',
  'Apres login parent',
  'Vue enfant(s) : notes, EDT, infos',
  'Compte parent lie a l eleve',
)
add(
  'Parent',
  'Absences',
  'Voir absences de l enfant',
  'Parent',
  '/parent/absences',
  '1) Menu Absences',
  'Suivre absences',
  'Absences saisies par admin/prof',
)
add(
  'Parent',
  'Communication',
  'Echanges ecole / reclamations',
  'Parent',
  '/parent/communication',
  '1) Communication 2) Lire / envoyer',
  'Messages avec l ecole',
  'Admin voit dans Communication & rapports',
)
add(
  'Parent',
  'Orientation',
  'Orientation & concours',
  'Parent',
  '/parent/orientation',
  '1) Orientation',
  'Lire annonces, reunions',
  'Publiees par admin',
)
add(
  'Parent',
  'Galerie',
  'Photos',
  'Parent',
  '/parent/gallery',
  '1) Galerie',
  'Voir albums de la classe de l enfant',
  'Album cible la bonne classe',
)
add(
  'Parent',
  'Transport',
  'Suivi transport enfant',
  'Parent',
  '/parent/transport',
  '1) Transport',
  'Suivre bus / notifications trajet',
  'Trajet demarre par chauffeur',
)
add(
  'Parent',
  'Association',
  'Association des parents',
  'Parent',
  '/parent/association',
  '1) Association parents',
  'Membres, reunions, evenements',
  'Gere aussi cote admin',
)
add(
  'Parent',
  'Objets perdus',
  'Objets perdus',
  'Parent',
  '/parent/objets-perdus',
  '1) Objets perdus',
  'Consulter / declarer',
  '-',
)
add(
  'Parent',
  'Notes / Bulletin',
  'Voir notes validees de l enfant',
  'Parent',
  '/parent/dashboard (notes / bulletin)',
  '1) Dashboard parent 2) Section notes / telecharger bulletin PDF si dispo',
  'Notes seulement si admin a valide',
  'Meme regle que cote eleve',
)

// ===== PROF =====
add(
  'Professeur',
  'Dashboard',
  'Tableau de bord professeur',
  'Professeur',
  '/prof/dashboard',
  'Apres login prof',
  'Voir classes, EDT, saisir notes/absences/retards selon UI',
  'Modules assignes dans Admin > Personnel',
)
add(
  'Professeur',
  'Absences / retards',
  'Pointer absences / retards',
  'Professeur',
  '/prof/dashboard (creneaux)',
  '1) Ouvrir un creneau 2) Absences ou retards 3) Enregistrer',
  'Pointer presence sur ses cours',
  'Parents/eleves voient ensuite les absences',
)
add(
  'Professeur',
  'Notes',
  'Saisir notes',
  'Professeur',
  '/prof/dashboard (notes / config)',
  '1) Choisir classe / module 2) Saisir notes',
  'Saisie notes (visibles apres validation admin)',
  'Admin valide dans Bulletin',
)
add(
  'Professeur',
  'Orientation',
  'Voir orientation & concours',
  'Professeur',
  '/prof/orientation',
  '1) Menu Orientation',
  'Consulter publications orientation',
  'Publiees par admin',
)

// ===== CHAUFFEUR =====
add(
  'Chauffeur',
  'Transport live',
  'Demarrer / terminer un trajet',
  'Chauffeur',
  '/driver/transport (apres login driver)',
  '1) Login chauffeur 2) Demarrer trajet 3) GPS actif 4) Terminer',
  'Envoyer positions GPS ; parents notifies',
  'Autoriser la localisation du telephone',
)

// ===== PUBLIC / DIVERS =====
add(
  'Public',
  'Verification attestation',
  'Verifier une attestation (QR)',
  'Tout le monde',
  '/verify/attestation/[id]',
  '1) Scanner QR du PDF 2) Ou ouvrir le lien de verification',
  'Confirmer authenticite attestation',
  'Generer d abord une attestation validee',
)
add(
  'Public',
  'Assistant',
  'Chat IA public / eleve',
  'Eleve (et selon config)',
  '/assistant',
  '1) Ouvrir /assistant 2) Poser question',
  'Aide portail (OpenAI + FAQ + RAG)',
  'Tester apres documents KB',
)

// ===== SCENARIO TEST MANAGER 15 =====
add(
  'Scenario test',
  'Manager - Classe 15 eleves',
  'Parcours complet EDT (recommandé)',
  'Admin (manager)',
  '/admin/classes',
  '1) Login admin 2) Classes 3) Creer classe capacite 15 4) Creer salles 10/20/30 places 5) Ajouter jusqu a 15 eleves 6) Generer auto OU importer Excel OU ajouter creneau 7) Verifier salle 10 refusee 8) Telecharger PDF/Excel',
  'Valider capacite classe + capacite salle + grille EDT',
  'Ne tester que Classes pour ce scenario ; ignorer le reste du menu',
)

function autoWidth(data) {
  const cols = HEADERS.map((_, i) => {
    let max = HEADERS[i].length
    for (const row of data) {
      const len = String(row[i] ?? '').length
      if (len > max) max = len
    }
    return { wch: Math.min(Math.max(max + 2, 12), 70) }
  })
  return cols
}

function main() {
  const wb = XLSX.utils.book_new()

  // Feuille 1 : guide complet
  const aoa = [HEADERS, ...rows]
  const wsAll = XLSX.utils.aoa_to_sheet(aoa)
  wsAll['!cols'] = autoWidth(rows)
  XLSX.utils.book_append_sheet(wb, wsAll, 'Guide complet')

  // Feuilles par espace
  const espaces = ['Admin', 'Eleve', 'Parent', 'Professeur', 'Chauffeur', 'Public', 'Scenario test', 'Tous']
  for (const esp of espaces) {
    const filtered = rows.filter((r) => r[0] === esp)
    if (!filtered.length) continue
    const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...filtered])
    ws['!cols'] = autoWidth(filtered)
    const name = esp.length > 28 ? esp.slice(0, 28) : esp
    XLSX.utils.book_append_sheet(wb, ws, name)
  }

  // Feuille mode d emploi
  const notice = [
    ['BoToSchool - Guide d acces a toutes les fonctions'],
    [''],
    ['Comment utiliser ce fichier'],
    ['1. Ouvrir la feuille "Guide complet" pour tout voir'],
    ['2. Ou ouvrir une feuille par role (Admin, Eleve, Parent...)'],
    ['3. Colonnes importantes : Chemin menu / URL + Comment acceder (etapes)'],
    ['4. Pour un manager debutant : commencer par la feuille "Scenario test"'],
    [''],
    ['Roles'],
    ['Admin = back-office ecole (menu gauche apres /admin/login)'],
    ['Eleve = /login puis /dashboard'],
    ['Parent = /parent/login'],
    ['Professeur = /prof/login'],
    ['Chauffeur = /driver/login'],
    ['Public = pages sans compte (/inscription, verification attestation)'],
    [''],
    ['Astuce'],
    ['Remplacer l URL de base par celle de votre deploiement Vercel'],
    ['Exemple : https://votresite.vercel.app/admin/classes'],
  ]
  const wsNotice = XLSX.utils.aoa_to_sheet(notice)
  wsNotice['!cols'] = [{ wch: 90 }]
  XLSX.utils.book_append_sheet(wb, wsNotice, 'Lire en premier')

  // Mettre "Lire en premier" en premiere position : recreer book ordonne
  const wb2 = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb2, wsNotice, 'Lire en premier')
  XLSX.utils.book_append_sheet(wb2, wsAll, 'Guide complet')
  for (const esp of espaces) {
    const filtered = rows.filter((r) => r[0] === esp)
    if (!filtered.length) continue
    const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...filtered])
    ws['!cols'] = autoWidth(filtered)
    XLSX.utils.book_append_sheet(wb2, ws, esp.length > 28 ? esp.slice(0, 28) : esp)
  }

  const dir = dirname(outPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  XLSX.writeFile(wb2, outPath)
  console.log('Excel ecrit :', outPath)
  console.log('Lignes fonctions :', rows.length)
}

main()
