# 🔍 DIAGNOSTIC - BUG "MÊME RÉPONSE"

## Causes Identifiées

### 1. **PROBLÈME PRINCIPAL** : `generateStudentGenericAnswer` ignore la question

**Fichier** : `lib/ai-assistant.ts`, ligne 1032-1117

**Problème** : La fonction `generateStudentGenericAnswer(analysis: AnalyzedIntent)` reçoit un `AnalyzedIntent` mais **ne reçoit PAS la question originale**. Elle retourne TOUJOURS la même réponse générique longue qui liste tous les domaines, même pour des questions spécifiques comme :
- "Comment générer une attestation ?"
- "C'est quoi les étapes pour l'inscription ?"
- "Comment justifier une absence ?"

**Code problématique** :
```typescript
function generateStudentGenericAnswer(analysis: AnalyzedIntent): string {
  // ... quelques cas spéciaux (GRATITUDE, URGENCY, TECH_SUPPORT)
  
  // Réponse générique intelligente avec raisonnement
  return `Je comprends votre question. En tant qu'assistant expert...` // TOUJOURS LA MÊME
}
```

### 2. **PROBLÈME FAQ** : Pattern "comment" trop large

**Fichier** : `lib/ai-assistant.ts`, ligne 545-583

**Problème** : La FAQ "general" contient le pattern `"comment"` qui match presque toutes les questions qui commencent par "comment", ce qui fait que beaucoup de questions spécifiques matchent cette FAQ générique au lieu d'une FAQ précise.

**Exemple** :
- Question : "Comment générer une attestation ?"
- Match probable : FAQ "general" (pattern "comment") au lieu de FAQ "attestation"

### 3. **PROBLÈME MATCHING** : Seuil trop bas pour FAQ "general"

**Fichier** : `lib/ai-assistant.ts`, ligne 740-798

**Problème** : `findBestFaqMatch` retourne un match si le score >= 0.4 (LOW_CONFIDENCE_THRESHOLD). Le pattern "comment" peut facilement atteindre ce seuil pour beaucoup de questions, même spécifiques.

### 4. **PROBLÈME FALLBACK** : Question ignorée dans `generateGenericAnswer`

**Fichier** : `lib/ai-assistant.ts`, ligne 816-829

**Problème** : `generateGenericAnswer(userType, question)` reçoit la question mais ne l'utilise que pour analyser l'intent. La question réelle n'est jamais utilisée pour générer une réponse contextuelle.

---

## Plan de Correction

1. ✅ **Corriger `generateStudentGenericAnswer`** : Ajouter le paramètre `question` et générer une réponse contextuelle basée sur la question réelle
2. ✅ **Améliorer matching FAQ** : Exclure "comment" de la FAQ "general" ou augmenter le seuil pour cette FAQ
3. ✅ **Améliorer réponses contextuelles** : Utiliser les mots-clés de la question pour générer une réponse pertinente
4. ✅ **Séparer message de bienvenue** : S'assurer que le message de bienvenue n'est envoyé qu'une seule fois au début

