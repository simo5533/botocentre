import * as XLSX from "xlsx"
import {
  str,
  formatNotesBlock,
  formatAbsencesBlock,
  formatTransportBlock,
  formatDecisionsBlock,
  formatCantineSubs,
  formatCantineResa,
  formatAttestationsBlock,
  formatPreferencesText,
} from "./archive-snapshot-text"

const EXCEL_CELL_MAX = 32000

/** Limite taille cellule Excel (~32k caractères). */
export function cellSlice(s: string, max = EXCEL_CELL_MAX): string {
  if (s.length <= max) return s
  return `${s.slice(0, max - 40)}\n… [tronqué pour Excel]`
}

type ArchiveHeader = {
  id: number
  schoolYear: string
  classId: number
  className: string
  classFiliere: string | null
  classAnnee: string | null
  classCapacity: number
  archivedAt: string
  classContextJson: string | null
}

type SnapshotRow = {
  studentId: number
  identityEmail: string
  snapshotJson: string
}

/**
 * Un classeur .xlsx : **une seule feuille « Effectif »** — une ligne = un élève (pas d’emploi du temps / EDT).
 * Colonnes Classe + année scolaire répétées par ligne pour le contexte.
 */
export function buildClassArchiveXlsxBuffer(params: { archive: ArchiveHeader; snapshots: SnapshotRow[] }): Buffer {
  const { archive, snapshots } = params
  const wb = XLSX.utils.book_new()

  const effectif: Record<string, string | number>[] = []

  for (const snap of snapshots) {
    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(snap.snapshotJson) as Record<string, unknown>
    } catch {
      effectif.push({
        Classe: archive.className,
        Annee_scolaire: archive.schoolYear,
        ID_etudiant: snap.studentId,
        Nom_complet: "",
        Prenom: "",
        Nom: "",
        Email: snap.identityEmail,
        Erreur_lecture_donnees: "Oui",
        Remarque: "Impossible de lire l'archive de cet élève. Contactez l'administrateur si le problème persiste.",
      })
      continue
    }

    const st = (parsed.student ?? {}) as Record<string, unknown>
    const par = parsed.parent as Record<string, unknown> | null | undefined
    const prenom = str(st.firstName)
    const nom = str(st.lastName)
    const nomComplet = `${prenom} ${nom}`.trim() || snap.identityEmail

    effectif.push({
      Classe: archive.className,
      Annee_scolaire: archive.schoolYear,
      ID_etudiant: snap.studentId,
      Nom_complet: nomComplet,
      Prenom: prenom,
      Nom: nom,
      Email: snap.identityEmail,
      Annee_archivee_dans_snapshot: str(parsed.schoolYear),
      Filiere: str(st.filiere),
      Annee_niveau: str(st.annee),
      Statut_financier: str(st.financialStatus),
      Connexion_bloquee: str(st.isLoginBlocked),
      Message_blocage: str(st.loginBlockedMessage),
      Active_2FA: str(st.twoFactorEnabled),
      Date_creation_compte: str(st.createdAt),
      Date_maj_compte: str(st.updatedAt),
      ID_parent: str(st.parentId),
      Parent_email: par ? str(par.email) : "",
      Parent_prenom: par ? str(par.firstName) : "",
      Parent_nom: par ? str(par.lastName) : "",
      Parent_nom_complet: par ? `${str(par.firstName)} ${str(par.lastName)}`.trim() : "",
      Notes_detail: cellSlice(formatNotesBlock(parsed.grades as unknown[] | undefined)),
      Absences_detail: cellSlice(formatAbsencesBlock(parsed.classAbsences as unknown[] | undefined)),
      Transport_et_hebergement: cellSlice(formatTransportBlock(parsed)),
      Decisions_fin_annee: cellSlice(formatDecisionsBlock(parsed.yearDecisions as unknown[] | undefined)),
      Cantine_abonnements_mois: cellSlice(formatCantineSubs(parsed.canteenSubscriptions as unknown[] | undefined)),
      Cantine_reservations_dates: cellSlice(formatCantineResa(parsed.canteenReservations as unknown[] | undefined)),
      Attestations: cellSlice(formatAttestationsBlock(parsed.attestations as unknown[] | undefined)),
      Preferences: cellSlice(formatPreferencesText(parsed.preferences)),
    })
  }

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(effectif), "Effectif")

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer
}

export function safeArchiveFilename(className: string, schoolYear: string): string {
  const base = `${className}_${schoolYear}`.replace(/[/\\:*?"<>|]/g, "-").replace(/\s+/g, "_")
  return `archive_${base}.xlsx`
}
