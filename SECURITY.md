# Politique de Sécurité - Assistant Scolarité

## 🔒 Signalement de vulnérabilités

Nous prenons la sécurité de **Assistant Scolarité** très au sérieux. Si vous découvrez une vulnérabilité de sécurité, nous apprécions votre aide pour la divulguer de manière responsable.

## 📧 Comment signaler

**Ne créez pas d'issue publique** pour les vulnérabilités de sécurité.

Au lieu de cela, veuillez :

1. **Envoyer un email** à : `security@example.com` (à remplacer par votre email)
2. **Inclure** :
   - Description détaillée de la vulnérabilité
   - Étapes pour reproduire
   - Impact potentiel
   - Suggestions de correction (si vous en avez)

## ⏱️ Processus de réponse

- **Confirmation** : Nous confirmerons la réception dans les **48 heures**
- **Évaluation** : Nous évaluerons la vulnérabilité dans les **7 jours**
- **Correction** : Nous travaillerons sur un correctif et vous tiendrons informé
- **Divulgation** : Après correction, nous publierons un avis de sécurité (si applicable)

## 🛡️ Mesures de sécurité actuelles

### Authentification
- JWT avec cookies HTTP-only
- Hashage des mots de passe avec bcryptjs
- Rate limiting sur les endpoints sensibles

### Protection
- Headers de sécurité (CSP, HSTS, X-Frame-Options)
- Validation et sanitization des entrées
- Protection CSRF
- Audit logging

### Recommandations
- Utilisez des mots de passe forts
- Ne partagez pas vos identifiants
- Signalez toute activité suspecte

## 📋 Bonnes pratiques

### Pour les développeurs

- Ne commitez jamais de secrets (API keys, tokens, mots de passe)
- Utilisez des variables d'environnement pour les configurations sensibles
- Vérifiez les dépendances régulièrement (`npm audit`)
- Suivez les principes de sécurité (OWASP Top 10)

### Pour les utilisateurs

- Utilisez des mots de passe uniques et forts
- Activez 2FA si disponible
- Ne partagez pas vos identifiants
- Déconnectez-vous après utilisation sur un appareil partagé

## 🔄 Mises à jour de sécurité

Les mises à jour de sécurité critiques seront publiées via :
- Releases GitHub
- Avis de sécurité dans le repository
- Email (pour les utilisateurs enregistrés)

## 📚 Ressources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CWE Top 25](https://cwe.mitre.org/top25/)
- [Next.js Security](https://nextjs.org/docs/app/building-your-application/configuring/security-headers)

---

**Merci de nous aider à garder Assistant Scolarité sécurisé !** 🛡️

