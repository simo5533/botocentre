# ⚡ Quick Fix - Admin Login

## 🔑 Identifiants Corrects

**Email :** `scolarite@ecole.ma` (pas `admin@ecole.ma`)
**Mot de passe :** `admin123`

## ✅ Checklist Rapide

1. **Vérifier l'admin existe :**
   ```bash
   npm run admin:verify
   ```
   Doit afficher : `scolarite@ecole.ma (scolarite) - Actif`

2. **Si l'admin n'existe pas :**
   ```bash
   npm run admin:seed
   ```

3. **Activer Admin V2 dans `.env` :**
   ```env
   NEXT_PUBLIC_ADMIN_V2=true
   ```

4. **Redémarrer le serveur :**
   ```bash
   # Ctrl+C pour arrêter
   npm run dev
   ```

5. **Se connecter avec :**
   - Email : `scolarite@ecole.ma`
   - Mot de passe : `admin123`

## 🐛 Si ça ne marche toujours pas

### Vérifier la Console Navigateur (F12)
- Ouvrez DevTools (F12)
- Onglet "Console"
- Cherchez les erreurs en rouge

### Vérifier le Terminal Serveur
- Regardez les erreurs dans le terminal où `npm run dev` tourne

### Tester l'API Directement
Ouvrez la console navigateur (F12) et exécutez :
```javascript
fetch('/api/admin/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({
    email: 'scolarite@ecole.ma',
    password: 'admin123'
  })
})
.then(r => r.json())
.then(console.log)
.catch(console.error)
```

Si vous voyez `{ success: true, data: { admin: {...} } }`, l'API fonctionne !

## 📝 Messages d'Erreur Courants

- **"Email ou mot de passe incorrect"** → Utilisez `scolarite@ecole.ma` / `admin123`
- **"Cannot read properties of undefined"** → `npx prisma generate` puis redémarrer
- **"Modèle Admin non trouvé"** → `npx prisma migrate dev` puis `npx prisma generate`

