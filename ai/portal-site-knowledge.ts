/**
 * Connaissance « vérité terrain » du portail élève pour l’assistant.
 *
 * - Mettez à jour ce fichier quand vous modifiez le menu, les intitulés ou les parcours.
 * - En complément : maintenir les documents de la base de connaissances (RAG) et
 *   réingérer via l’API admin / ingestion pour que l’IA reflète les textes longs.
 *
 * Réf. UI : `frontend/components/sidebar.tsx` (menuItems) et `app/dashboard/page.tsx`.
 */

/** Intitulés du menu latéral élève (V1) + liens notables. */
export const STUDENT_PORTAL_SITE_REFERENCE_FR = `
PORTAIL ÉLÈVE — navigation actuelle (à maintenir cohérente avec le site) :
- Tableau de bord (vue d’ensemble / accueil)
- Attestations
- Absences
- Mes notes
- Documents
- Inscriptions
- Calendrier
- Messages de la classe
- Support
- Cantine
- Transport (page dédiée) : /dashboard/transport
- Préférences / apparence : /settings/appearance
- L’assistant conversationnel est accessible depuis le tableau de bord (widget chat).
`.trim()

/** Règles injectées dans le prompt système pour coller au site et au RAG. */
export const ASSISTANT_SITE_ALIGNMENT_RULES_FR = `
🌐 FIDÉLITÉ AU SITE RÉEL (OBLIGATOIRE)
- Pour les **noms de menus, rubriques, pages et intitulés** : utilise en priorité la section « PORTAIL ÉLÈVE » du prompt et les **extraits documentaires (RAG)** fournis dans le message utilisateur, quand il y en a.
- **Si un extrait RAG** décrit une procédure ou un libellé, il **prime** sur les généralisations ou les anciennes habitudes.
- **Sans RAG** et sans certitude sur un libellé exact (ex. un bouton) : indique le **menu ou la section** (ex. « section Attestations du menu de gauche ») sans inventer de texte de bouton précis ; invite à vérifier sur l’écran.
- **Ne confonds pas** avec d’autres portails : tu parles du portail **BoToSchool** côté élève connecté.
- Après des changements majeurs sur l’UI, l’équipe peut **enrichir / réingérer** la documentation dans la base de connaissances pour mettre l’IA à jour.
`.trim()
