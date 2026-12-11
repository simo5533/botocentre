/**
 * Motifs FR / EN / AR (et darija latin) pour l’agent sans LLM.
 * Pas de \b autour de l’arabe (frontières de mots latines uniquement).
 */

export const ADD_VERB =
  /(?:ajoute|ajouter|ajoutez|crée|creer|créer|create|zid|nouveau|new|add|register|أضف|اضف|اضافة|زيد|سجل|سجّل|انشئ|أنشئ|انشاء)/i

export const DEL_VERB =
  /(?:supprime|supprimer|supprimez|delete|remove|efface|effacer|mhi|enlever|enlève|retire|حذف|مسح|احذف)/i

export const LIST_VERB =
  /(?:liste|lister|affiche|afficher|montre|montrer|voir|cherche|recherch|donne|show|display|list|give|get|find|أعط|اعط|اعرض|عرض|قائمة|وريني|أرني|شوف|بين|اعطني|أعطني)/i

export const MOD_VERB =
  /(?:modifie|modifier|update|change|edit|bloque|débloque|debloque|block|unblock|عدّل|عدل|غيّر|غير)/i

export const STUDENT_NOUN =
  /(?:élève|eleve|étudiants?|etudiants?|student|students|pupils?|learner|تلميذ|تلاميذ|تلمidh|tilmid|طالب|طلاب)/i

export const CLASS_NOUN =
  /(?:classes?|groupes?|classroom|grade|قسم|أقسام|اقسام|فصل|فصول|shiha|shi7a)/i

export const PAY_NOUN =
  /(?:montant|paiement|paiment|paye|payé|payment|pay|impay|\b(?:dh|mad|dhs|dirhams?)\b|دفع|مبلغ|درهم)/i

export const UNPAID_NOUN =
  /(?:impay|sans paiement|non pay|pas pay|unpaid|overdue|ما\s*خلص|ma\s*khlles|غير\s*مدفوع|لم\s*يدفع)/i

export const ENROLL_NOUN =
  /(?:inscriptions?|demandes?|enrollment|registration|register|تسجيل|طلبات)/i

export const ABSENCE_NOUN = /(?:absences?|absent|attendance|غياب|غائب|ghayb|ghayeb)/i

export const STATS_NOUN =
  /(?:stats?|statistiques?|statistics|kpi|dashboard|résumé|resume|summary|priorit|إحصائ|احصائ|ملخص)/i

export const CAL_NOUN = /(?:calendrier|événements?|evenements?|calendar|events?|event|تقويم|مواعيد)/i

export const PERSONNEL_NOUN =
  /(?:personnel|profs?|professeurs?|teachers?|staff|secrétariats?|secretaires?|موظف|أساتذة|اساتذة|prof)/i

export const ATTEST_NOUN = /(?:attestations?|attestation|certificate|certificat|شهاد|شهادة)/i

export const SCHEDULE_NOUN =
  /(?:emploi\s*(?:du\s*)?temps|edt|planning|horaire|schedule|timetable|time\s*table|today'?s\s*schedule|my\s*schedule|جدول|استعمال\s*الزمن|مواعيد\s*الحصص|mon\s*emploi|mes\s*cours)/i

/** Génération automatique EDT (écriture). */
export const GENERATE_SCHEDULE_VERB =
  /(?:g[eé]n[eè]re|g[eé]n[eè]rer|g[eé]n[eè]ration|cr[eé]e|cr[eé]er|cr[eé]ation|create|generate|build|fabrique|انشئ|أنشئ|ولّد|ولد)/i

export const WANT_DOC =
  /(?:je\s+veux|je\s+voudrais|j['’]aimerais|donne[- ]?moi|envoie[- ]?moi|i\s+want|give\s+me|send\s+me|بغيت|عطيني)/i

export const DOWNLOAD_VERB =
  /(?:t[ée]l[ée]charger|t[ée]l[ée]chargement|download|lien|export|pdf|r[ée]cup[ée]rer|fichier|get\s*link|تحميل|تنزيل|نزل|رابط|ملف)/i

export const NAV_ONLY_VERB =
  /(?:(?:^|\s)(?:où|ou)(?:\s|[?.!]|$)|comment|acc[èe]der|where|how\s*to|\bview\b|\bconsult\b|أين|كيف|فين|kifash)/i

export const BULLETIN_DOC =
  /(?:bulletin|relev[ée]|report\s*card|grades?\s*pdf|transcript|كشف\s*النقط|النقط|نقط)/i

export const ATTEST_DOC = /(?:attestation|certificat|certificate|شهاد|شهادة)/i

export const ARCHIVE_DOC = /(?:archive|archives|promotion\s*pass[ée]e|أرشيف)/i

export const STUDENT_FICHE_DOC =
  /(?:fiche|dossier)\s*(?:élève|eleve|student)|student\s*(?:file|record|profile)|ملف\s*(?:التلميذ|الطالب)/i

export const PAYMENT_DOC =
  /(?:paiement|tr[ée]sorerie|re[çc]u|facture|analytics|payment|receipt|invoice|دفع|إيصال|ايصال)/i

export const DOC_GENERIC = /(?:document|documents|mes\s*fichiers|files|my\s*files|وثائق|ملفات)/i

export const DOC_TRIGGER =
  /(?:bulletin|attestation|emploi|edt|relev[ée]|document|archive|fiche|paiement|tr[ée]sorerie|schedule|timetable|certificate|report\s*card|payment|جدول|استعمال|كشف|شهاد|غياب|download|pdf|تحميل|رابط)/i

export const APPROVE_ENROLL =
  /(?:approuve|approuver|accepte|valide|approve|accept|validate|وافق|قبول)/i

export const REJECT_ENROLL = /(?:refuse|refuser|rejette|reject|decline|رفض)/i

export const TODAY_WORD = /\baujourd['’]?hui\b|\btoday\b|اليوم|lyoum|lyoum/i

export const YESTERDAY_WORD = /\bhier\b|\byesterday\b|أمس|lbar7|lbareh/i

export const RANDOM_GRADES =
  /al[eé]atoir|random|hasard|fictiv|dummy|عشوائي|au\s*hasard/i

export const JUSTIFIED_ABSENCE = /justifi|justified|مبرر/i
