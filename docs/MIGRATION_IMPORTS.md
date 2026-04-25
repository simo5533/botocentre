# 🔄 Guide de Migration des Imports

## 📋 Mapping des Imports

### Frontend

| **Ancien Import**  | **Nouveau Import**          |
| ------------------ | --------------------------- |
| `@/components/...` | `@/frontend/components/...` |
| `@/hooks/...`      | `@/frontend/hooks/...`      |
| `@/context/...`    | `@/frontend/context/...`    |
| `@/styles/...`     | `@/frontend/styles/...`     |

**Exemples:**

```typescript
// Avant
import { useStudent } from '@/hooks/useStudent'
import { AuthContext } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'

// Après
import { useStudent } from '@/frontend/hooks/useStudent'
import { AuthContext } from '@/frontend/context/AuthContext'
import { Button } from '@/frontend/components/ui/button'
```

---

### Backend

| **Ancien Import**    | **Nouveau Import**             |
| -------------------- | ------------------------------ |
| `@/lib/api-response` | `@/backend/utils/api-response` |
| `@/lib/errors`       | `@/backend/utils/errors`       |
| `@/lib/validations`  | `@/backend/utils/validations`  |
| `@/lib/utils`        | `@/backend/utils/utils`        |
| `@/lib/sanitize`     | `@/backend/utils/sanitize`     |

**Exemples:**

```typescript
// Avant
import { errorResponse } from '@/lib/api-response'
import { validateInput } from '@/lib/validations'

// Après
import { errorResponse } from '@/backend/utils/api-response'
import { validateInput } from '@/backend/utils/validations'
```

---

### Database

| **Ancien Import** | **Nouveau Import**          |
| ----------------- | --------------------------- |
| `@/lib/db`        | `@/database/db`             |
| `@prisma/client`  | `@prisma/client` (inchangé) |

**Exemples:**

```typescript
// Avant
import { prisma } from '@/lib/db'

// Après
import { prisma } from '@/database/db'
```

---

### AI

| **Ancien Import**             | **Nouveau Import**                     |
| ----------------------------- | -------------------------------------- |
| `@/lib/rag/...`               | `@/ai/rag/...`                         |
| `@/lib/voice/...`             | `@/ai/voice/...`                       |
| `@/lib/openai`                | `@/ai/openai`                          |
| `@/lib/ai-assistant-enhanced` | `@/ai/assistant/ai-assistant-enhanced` |
| `@/lib/ai-assistant`          | `@/ai/assistant/ai-assistant`          |
| `@/lib/ai-tools`              | `@/ai/assistant/ai-tools`              |
| `@/lib/conversation-memory`   | `@/ai/assistant/conversation-memory`   |

**Exemples:**

```typescript
// Avant
import { retrieveChunks } from '@/lib/rag/retrieval'
import { listenOnce } from '@/lib/voice/stt'
import { openai } from '@/lib/openai'
import { getLocalAssistantAnswer } from '@/lib/ai-assistant-enhanced'

// Après
import { retrieveChunks } from '@/ai/rag/retrieval'
import { listenOnce } from '@/ai/voice/stt'
import { openai } from '@/ai/openai'
import { getLocalAssistantAnswer } from '@/ai/assistant/ai-assistant-enhanced'
```

---

## ⚠️ Note Importante

**Les anciens fichiers dans `lib/` existent encore** pour éviter de casser le code pendant la transition.

**Plan de migration:**

1. ✅ Structure créée
2. ⏳ Mettre à jour les imports progressivement
3. ⏳ Tester que tout fonctionne
4. ⏳ Supprimer les anciens fichiers dans `lib/` une fois tous les imports mis à jour

---

## 🔍 Comment Trouver les Imports à Mettre à Jour

```bash
# Rechercher les imports à mettre à jour
grep -r "@/lib/rag" app/ components/ lib/
grep -r "@/lib/voice" app/ components/ lib/
grep -r "@/hooks/" app/ components/
grep -r "@/components/" app/
```

---

**Migration progressive pour éviter de casser le code ! 🚀**
