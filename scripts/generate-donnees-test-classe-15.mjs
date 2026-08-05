/**
 * Excel de donnees de test : classe de 15 eleves
 * Variables necessaires pour tester EDT / classes / salles / notes / etc.
 */
import * as XLSX from 'xlsx'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outPath = join(
  __dirname,
  '..',
  'deliverables',
  'BoToSchool-Donnees-Test-Classe-15.xlsx',
)

function sheet(aoa, cols) {
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!cols'] = cols.map((w) => ({ wch: w }))
  return ws
}

function main() {
  const wb = XLSX.utils.book_new()

  // 0) Lire en premier
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['BoToSchool - Donnees de test pour 1 classe de 15 eleves'],
        [''],
        ['Objectif'],
        ['Fournir TOUTES les variables a saisir pour tester une classe de 15 eleves (EDT, salles, notes...).'],
        [''],
        ['Ordre recommande de saisie sur le site'],
        ['1. Admin > Modules par annee (feuille Modules)'],
        ['2. Admin > Personnel (feuille Professeurs)'],
        ['3. Admin > Classes > Salles (feuille Salles)'],
        ['4. Admin > Classes > Creer classe capacite 15 (feuille Classe)'],
        ['5. Admin > Etudiants puis affecter a la classe (feuille Eleves)'],
        ['6. Admin > Classes > Generer EDT OU saisir creneaux (feuille Creneaux_EDT)'],
        ['7. Option : Parents, Notes, Absences, Paiements (feuilles correspondantes)'],
        [''],
        ['Identifiants de connexion TEST (si seed / comptes crees)'],
        ['Admin : admin@ecole.ma / (mdp fourni par vous)'],
        ['Prof exemple : voir feuille Professeurs'],
        ['Eleves : email colonne Email / mdp suggere password123'],
        [''],
        ['Important'],
        ['Ces donnees sont FICTIVES pour test. Remplacez le domaine @ecole-test.ma si besoin.'],
        ['Capacite classe = 15. Au moins une salle >= 15 places.'],
      ],
      [95],
    ),
    'Lire_en_premier',
  )

  // 1) Classe
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Variable', 'Valeur a saisir', 'Ou saisir sur le site', 'Obligatoire'],
        ['Nom classe (auto ou libre)', '6e A Test Manager', 'Admin > Classes > Creer', 'Oui'],
        ['Niveau / Filiere', 'College', 'Admin > Classes (filtre + creation)', 'Oui'],
        ['Annee', '1ere annee college', 'Admin > Classes', 'Oui'],
        ['Capacite (nb max eleves)', '15', 'Champ Capacite a la creation', 'Oui'],
        ['Effectif cible test', '15', 'Ajouter 15 eleves dans la classe', 'Oui'],
        ['Annee scolaire', '2026-2027', 'Parametres / contexte', 'Recommande'],
        ['Periode bulletin', 'Semestre 1', 'Admin > Parametres', 'Pour notes'],
        ['Frais mensuel reference (option)', '800', 'Classe si champ disponible', 'Non'],
      ],
      [32, 28, 40, 14],
    ),
    'Classe',
  )

  // 2) Salles
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Nom_salle', 'Zone', 'Capacite_places', 'Usage_test', 'Ou saisir'],
        ['Salle 101', 'Batiment A', 10, 'Trop petite pour 15 -> doit etre refusee', 'Admin > Classes > Salles'],
        ['Salle 201', 'Batiment A', 20, 'OK pour 15 eleves', 'Admin > Classes > Salles'],
        ['Salle 202', 'Batiment B', 15, 'Exactement 15 places (limite)', 'Admin > Classes > Salles'],
        ['Salle 301', 'Batiment B', 30, 'Grande salle', 'Admin > Classes > Salles'],
        ['Laboratoire SVT', 'Batiment C', 18, 'OK sciences', 'Admin > Classes > Salles'],
        ['Terrain EPS', 'Exterieur', 40, 'EPS', 'Admin > Classes > Salles'],
      ],
      [18, 14, 16, 42, 28],
    ),
    'Salles',
  )

  // 3) Professeurs
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        [
          'N',
          'Civilite',
          'Prenom',
          'Nom',
          'Email',
          'Mot_de_passe_suggere',
          'Role',
          'Matieres_modules',
          'Telephone',
          'Ou saisir',
        ],
        [1, 'Mme', 'Salma', 'El Idrissi', 'salma.elidrissi@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Mathematiques', '0600000001', 'Admin > Personnel'],
        [2, 'M.', 'Youssef', 'Amrani', 'youssef.amrani@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Francais', '0600000002', 'Admin > Personnel'],
        [3, 'Mme', 'Nadia', 'Benali', 'nadia.benali@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Arabe', '0600000003', 'Admin > Personnel'],
        [4, 'M.', 'Karim', 'Alaoui', 'karim.alaoui@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'SVT', '0600000004', 'Admin > Personnel'],
        [5, 'Mme', 'Imane', 'Chraibi', 'imane.chraibi@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Anglais', '0600000005', 'Admin > Personnel'],
        [6, 'M.', 'Omar', 'Tazi', 'omar.tazi@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Histoire-Geo / HG-EMC', '0600000006', 'Admin > Personnel'],
        [7, 'Mme', 'Sara', 'Bennani', 'sara.bennani@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'Physique-Chimie', '0600000007', 'Admin > Personnel'],
        [8, 'M.', 'Hassan', 'Mansouri', 'hassan.mansouri@ecole-test.ma', 'ProfTest123!', 'PROFESSEUR', 'EPS', '0600000008', 'Admin > Personnel'],
      ],
      [4, 10, 12, 14, 36, 18, 12, 24, 12, 22],
    ),
    'Professeurs',
  )

  // 4) Eleves (15)
  const eleves = [
    ['N', 'Prenom', 'Nom', 'Email', 'Mot_de_passe_suggere', 'Sexe', 'Date_naissance', 'Classe_cible', 'Telephone_parent', 'Ville', 'Ou saisir'],
  ]
  const prenoms = [
    ['Adam', 'Alaoui'],
    ['Ines', 'Benjelloun'],
    ['Yanis', 'Cherkaoui'],
    ['Lina', 'Daoudi'],
    ['Rayan', 'El Fassi'],
    ['Sara', 'Fakir'],
    ['Mehdi', 'Ghazi'],
    ['Nora', 'Hajji'],
    ['Anas', 'Idrissi'],
    ['Yasmine', 'Kabbaj'],
    ['Ilyas', 'Lahlou'],
    ['Hiba', 'Mansouri'],
    ['Zakaria', 'Naciri'],
    ['Aya', 'Ouazzani'],
    ['Amine', 'Tazi'],
  ]
  prenoms.forEach(([prenom, nom], i) => {
    const n = i + 1
    const email = `eleve${String(n).padStart(2, '0')}.${prenom.toLowerCase()}@ecole-test.ma`
    eleves.push([
      n,
      prenom,
      nom,
      email,
      'password123',
      n % 2 === 0 ? 'F' : 'M',
      `2013-0${(n % 9) + 1}-${10 + (n % 18)}`,
      '6e A Test Manager',
      `06100000${String(n).padStart(2, '0')}`,
      'Casablanca',
      'Admin > Etudiants puis Classes > Ajouter',
    ])
  })
  XLSX.utils.book_append_sheet(wb, sheet(eleves, [4, 12, 14, 40, 16, 6, 14, 20, 14, 12, 36]), 'Eleves_15')

  // 5) Parents (lies aux eleves)
  const parents = [
    ['N', 'Prenom_parent', 'Nom_parent', 'Email_parent', 'Mot_de_passe_suggere', 'Eleve_lie_prenom', 'Eleve_lie_nom', 'Telephone', 'Ou saisir'],
  ]
  prenoms.forEach(([prenom, nom], i) => {
    const n = i + 1
    parents.push([
      n,
      n % 2 === 0 ? 'Fatima' : 'Mohamed',
      nom,
      `parent${String(n).padStart(2, '0')}.${nom.toLowerCase()}@ecole-test.ma`,
      'ParentTest123!',
      prenom,
      nom,
      `06100000${String(n).padStart(2, '0')}`,
      'Creer parent puis lier a eleve (selon UI admin/parent)',
    ])
  })
  XLSX.utils.book_append_sheet(wb, sheet(parents, [4, 14, 14, 42, 16, 14, 14, 14, 40]), 'Parents')

  // 6) Modules
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Module_matiere', 'Annee', 'Coefficient', 'Heures', 'Duree_seance_h', 'Prof_suggere', 'Ou saisir'],
        ['Mathematiques', '1ere annee college', 3, 5, 1, 'Salma El Idrissi', 'Admin > Modules par annee'],
        ['Francais', '1ere annee college', 3, 5, 1, 'Youssef Amrani', 'Admin > Modules par annee'],
        ['Arabe', '1ere annee college', 2, 4, 1, 'Nadia Benali', 'Admin > Modules par annee'],
        ['SVT', '1ere annee college', 2, 2, 1, 'Karim Alaoui', 'Admin > Modules par annee'],
        ['Anglais', '1ere annee college', 2, 3, 1, 'Imane Chraibi', 'Admin > Modules par annee'],
        ['Histoire-Geo', '1ere annee college', 2, 3, 1, 'Omar Tazi', 'Admin > Modules par annee'],
        ['Physique-Chimie', '1ere annee college', 2, 2, 1, 'Sara Bennani', 'Admin > Modules par annee'],
        ['EPS', '1ere annee college', 1, 2, 1, 'Hassan Mansouri', 'Admin > Modules par annee'],
      ],
      [18, 20, 12, 8, 14, 20, 28],
    ),
    'Modules',
  )

  // 7) Creneaux EDT exemple
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Jour', 'Heure_debut', 'Heure_fin', 'Matiere', 'Professeur', 'Salle', 'Classe', 'Ou saisir'],
        ['Lundi', '08:00', '09:00', 'Mathematiques', 'Salma El Idrissi', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Lundi', '09:00', '10:00', 'Francais', 'Youssef Amrani', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Lundi', '10:15', '11:15', 'Anglais', 'Imane Chraibi', 'Salle 202', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Mardi', '08:00', '09:00', 'Arabe', 'Nadia Benali', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Mardi', '09:00', '10:00', 'SVT', 'Karim Alaoui', 'Laboratoire SVT', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Mardi', '10:15', '11:15', 'Histoire-Geo', 'Omar Tazi', 'Salle 202', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Mercredi', '08:00', '09:00', 'Mathematiques', 'Salma El Idrissi', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Mercredi', '09:00', '10:00', 'Physique-Chimie', 'Sara Bennani', 'Salle 301', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Jeudi', '08:00', '09:00', 'Francais', 'Youssef Amrani', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Jeudi', '09:00', '10:00', 'Anglais', 'Imane Chraibi', 'Salle 202', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Jeudi', '10:15', '12:15', 'EPS', 'Hassan Mansouri', 'Terrain EPS', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Vendredi', '08:00', '09:00', 'Arabe', 'Nadia Benali', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Vendredi', '09:00', '10:00', 'Mathematiques', 'Salma El Idrissi', 'Salle 201', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
        ['Vendredi', '10:15', '11:15', 'SVT', 'Karim Alaoui', 'Laboratoire SVT', '6e A Test Manager', 'Admin > Classes > Ajouter un creneau'],
      ],
      [10, 12, 10, 18, 20, 16, 20, 40],
    ),
    'Creneaux_EDT',
  )

  // 8) Notes exemples
  const notes = [
    ['Eleve_prenom', 'Eleve_nom', 'Module', 'Semestre', 'Note1_sur_20', 'Note2_sur_20', 'Ou saisir'],
  ]
  prenoms.slice(0, 15).forEach(([prenom, nom], i) => {
    notes.push([
      prenom,
      nom,
      'Mathematiques',
      'S1',
      10 + (i % 9),
      11 + (i % 8),
      'Prof notes OU Admin > Bulletin (apres saisie)',
    ])
    notes.push([
      prenom,
      nom,
      'Francais',
      'S1',
      9 + (i % 10),
      12 + (i % 7),
      'Prof notes OU Admin > Bulletin (apres saisie)',
    ])
  })
  XLSX.utils.book_append_sheet(wb, sheet(notes, [14, 14, 16, 10, 12, 12, 42]), 'Notes_exemples')

  // 9) Absences exemples
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Date', 'Jour', 'Creneau', 'Eleve_prenom', 'Eleve_nom', 'Motif', 'Ou saisir'],
        ['2026-09-15', 'Mardi', '08:00-09:00 Arabe', 'Adam', 'Alaoui', 'Maladie', 'Classes > creneau > absences'],
        ['2026-09-15', 'Mardi', '08:00-09:00 Arabe', 'Lina', 'Daoudi', 'Retard famille', 'Classes > creneau > absences'],
        ['2026-09-18', 'Vendredi', '09:00-10:00 Maths', 'Rayan', 'El Fassi', 'Rendez-vous medical', 'Classes > creneau > absences'],
      ],
      [12, 10, 22, 12, 14, 20, 32],
    ),
    'Absences_exemples',
  )

  // 10) Paiements exemples
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Eleve_prenom', 'Eleve_nom', 'Mois', 'Montant_DH', 'Methode', 'Motif', 'Statut', 'Ou saisir'],
        ['Adam', 'Alaoui', '2026-09', 800, 'CASH', 'Frais scolarite septembre', 'Paye', 'Admin > Tresorerie'],
        ['Ines', 'Benjelloun', '2026-09', 800, 'TRANSFER', 'Frais scolarite septembre', 'Paye', 'Admin > Tresorerie'],
        ['Yanis', 'Cherkaoui', '2026-09', 400, 'CHEQUE', 'Acompte septembre', 'Partiel', 'Admin > Tresorerie'],
        ['Lina', 'Daoudi', '2026-09', 0, 'CASH', 'Non paye', 'Impaye', 'Admin > Tresorerie'],
      ],
      [14, 14, 10, 12, 12, 28, 10, 22],
    ),
    'Paiements_exemples',
  )

  // 11) Checklist variables
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Variable', 'Valeur_test', 'Statut_a_cocher', 'Feuille_source'],
        ['Capacite classe', '15', '[ ]', 'Classe'],
        ['Nb eleves ajoutes', '15', '[ ]', 'Eleves_15'],
        ['Nb salles creees', '6', '[ ]', 'Salles'],
        ['Salle trop petite presente', 'Salle 101 = 10 places', '[ ]', 'Salles'],
        ['Salle OK presente', 'Salle 201 = 20 places', '[ ]', 'Salles'],
        ['Nb professeurs', '8', '[ ]', 'Professeurs'],
        ['Nb modules annee', '8', '[ ]', 'Modules'],
        ['Nb creneaux EDT min', '14', '[ ]', 'Creneaux_EDT'],
        ['Export PDF EDT', 'OK', '[ ]', '-'],
        ['Export Excel EDT', 'OK', '[ ]', '-'],
        ['Salle 10 places refusee sur creneau', 'Oui', '[ ]', 'Salles'],
        ['Notes S1 saisies (echantillon)', 'Oui', '[ ]', 'Notes_exemples'],
        ['Bulletin non visible avant validation', 'Oui', '[ ]', '-'],
        ['Absences test', '3', '[ ]', 'Absences_exemples'],
        ['Paiements test', '4', '[ ]', 'Paiements_exemples'],
      ],
      [40, 28, 16, 18],
    ),
    'Checklist_variables',
  )

  // 12) Comptes login resume
  XLSX.utils.book_append_sheet(
    wb,
    sheet(
      [
        ['Role', 'Email_exemple', 'Mot_de_passe', 'URL_login', 'Compte_a_creer_avec'],
        ['Admin', 'admin@ecole.ma', '(votre mdp admin)', '/admin/login', 'Deja existant / seed'],
        ['Prof Maths', 'salma.elidrissi@ecole-test.ma', 'ProfTest123!', '/prof/login', 'Feuille Professeurs'],
        ['Prof Francais', 'youssef.amrani@ecole-test.ma', 'ProfTest123!', '/prof/login', 'Feuille Professeurs'],
        ['Eleve 01', 'eleve01.adam@ecole-test.ma', 'password123', '/login', 'Feuille Eleves_15'],
        ['Eleve 15', 'eleve15.amine@ecole-test.ma', 'password123', '/login', 'Feuille Eleves_15'],
        ['Parent 01', 'parent01.alaoui@ecole-test.ma', 'ParentTest123!', '/parent/login', 'Feuille Parents'],
      ],
      [14, 40, 16, 16, 22],
    ),
    'Comptes_login',
  )

  const dir = dirname(outPath)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  XLSX.writeFile(wb, outPath)
  console.log('Excel:', outPath)
}

main()
