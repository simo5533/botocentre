# Logo EMSI

Ce dossier doit contenir le logo EMSI pour l'application.

## Fichiers requis

1. **emsi-logo.png** - Logo principal EMSI (format PNG)
   - Utilisé dans : navbar, sidebar, page de login, PDF attestations, favicon
   - Recommandé : format PNG avec fond transparent, dimensions optimales 400x120px ou plus

2. **favicon.ico** (optionnel) - Favicon pour le navigateur
   - Si vous avez un fichier .ico spécifique, placez-le ici
   - Sinon, le logo PNG sera utilisé automatiquement

## Emplacements où le logo est utilisé

- ✅ **Navbar** (`components/navbar.tsx`) - Logo dans la barre de navigation
- ✅ **Sidebar** (`components/sidebar.tsx`) - Logo dans la barre latérale
- ✅ **Page de login** (`app/login/page.tsx`) - Logo sur la page de connexion
- ✅ **PDF Attestations** (`lib/pdf-generator.ts`) - Logo dans les attestations PDF générées
- ✅ **Favicon** (`app/layout.tsx`) - Logo comme favicon du site

## Instructions

1. Placez votre fichier `emsi-logo.png` dans ce dossier (`public/`)
2. Assurez-vous que le fichier est nommé exactement `emsi-logo.png`
3. Le logo sera automatiquement chargé dans tous les emplacements

## Note

Si le logo n'est pas trouvé lors de la génération de PDF, le système utilisera un texte "EMSI" comme solution de secours.

