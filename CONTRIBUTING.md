# Guide de Contribution - Assistant Scolarité

Merci de votre intérêt pour contribuer au projet **Assistant Scolarité** ! 🎉

## 📋 Table des matières

1. [Code de conduite](#code-de-conduite)
2. [Processus de contribution](#processus-de-contribution)
3. [Standards de code](#standards-de-code)
4. [Tests](#tests)
5. [Commit messages](#commit-messages)
6. [Pull Requests](#pull-requests)

---

## Code de conduite

- Soyez respectueux et bienveillant
- Acceptez les critiques constructives
- Focalisez-vous sur ce qui est meilleur pour la communauté
- Montrez de l'empathie envers les autres membres

---

## Processus de contribution

### 1. Fork et clone

```bash
# Fork le repository sur GitHub
# Puis clonez votre fork
git clone https://github.com/votre-username/student-portal-app.git
cd student-portal-app
```

### 2. Créer une branche

```bash
git checkout -b feature/ma-nouvelle-fonctionnalite
# ou
git checkout -b fix/mon-bugfix
```

### 3. Installation

```bash
npm install
```

### 4. Développement

- Créez votre fonctionnalité ou corrigez le bug
- Suivez les standards de code ci-dessous
- Écrivez des tests si applicable
- Vérifiez que tout fonctionne

### 5. Tests

```bash
# Linter
npm run lint

# Type checking
npm run typecheck

# Tests unitaires
npm test

# Tests E2E
npm run test:e2e
```

### 6. Commit

```bash
git add .
git commit -m "feat: ajouter nouvelle fonctionnalité"
```

### 7. Push et Pull Request

```bash
git push origin feature/ma-nouvelle-fonctionnalite
```

Puis créez une Pull Request sur GitHub.

---

## Standards de code

### TypeScript

- Utilisez TypeScript strict
- Évitez `any` sauf justification
- Utilisez des types explicites
- Documentez les fonctions complexes avec JSDoc

### Formatage

- Utilisez Prettier (format automatique)
- Respectez l'indentation de 2 espaces
- Utilisez des guillemets simples
- Pas de point-virgule en fin de ligne

### Nommage

- **Composants** : PascalCase (`ChatAssistant.tsx`)
- **Fichiers utilitaires** : kebab-case (`ai-assistant.ts`)
- **Variables/fonctions** : camelCase (`getStudentProfile`)
- **Constantes** : UPPER_SNAKE_CASE (`MAX_RETRIES`)

### Structure

- Un composant par fichier
- Exports nommés préférés
- Imports organisés (externe → interne → relatif)

### Exemple

```typescript
// ✅ Bon
import { useState } from 'react'
import { prisma } from '@/lib/db'
import { Button } from '@/components/ui/button'

export function ChatAssistant() {
  const [messages, setMessages] = useState<Message[]>([])
  // ...
}

// ❌ Mauvais
import * as React from "react"
import {prisma} from "@/lib/db"
export default function chatAssistant() {
  // ...
}
```

---

## Tests

### Tests unitaires

- Écrivez des tests pour les utilitaires et logique métier
- Utilisez Jest + React Testing Library
- Couverture minimale : 70%

### Tests E2E

- Écrivez des tests E2E pour les flux critiques
- Utilisez Playwright
- Tests pour : auth, chat, attestations

### Exemple

```typescript
// __tests__/lib/ai-assistant.test.ts
import { getLocalAssistantAnswer } from '@/lib/ai-assistant-enhanced'

describe('getLocalAssistantAnswer', () => {
  it('should return answer for valid question', () => {
    const answer = getLocalAssistantAnswer('Comment générer une attestation?', 'student')
    expect(answer).toBeTruthy()
    expect(answer.length).toBeGreaterThan(0)
  })
})
```

---

## Commit messages

Utilisez le format [Conventional Commits](https://www.conventionalcommits.org/) :

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: Nouvelle fonctionnalité
- `fix`: Correction de bug
- `docs`: Documentation
- `style`: Formatage (pas de changement de code)
- `refactor`: Refactoring
- `test`: Ajout/modification de tests
- `chore`: Tâches de maintenance

### Exemples

```
feat(chat): ajouter support voix pour assistant

fix(auth): corriger expiration token JWT

docs(readme): mettre à jour instructions installation

refactor(api): simplifier logique rate limiting
```

---

## Pull Requests

### Checklist

- [ ] Code respecte les standards
- [ ] Tests passent (lint, typecheck, unit, e2e)
- [ ] Documentation mise à jour si nécessaire
- [ ] Commit messages suivent le format
- [ ] Pas de breaking changes (ou documentés)

### Template

```markdown
## Description
Brève description des changements

## Type de changement
- [ ] Bug fix
- [ ] Nouvelle fonctionnalité
- [ ] Breaking change
- [ ] Documentation

## Tests
Comment tester ces changements

## Checklist
- [ ] Code respecte les standards
- [ ] Tests passent
- [ ] Documentation mise à jour
```

---

## Questions ?

N'hésitez pas à ouvrir une issue pour toute question ou clarification.

Merci de votre contribution ! 🚀

