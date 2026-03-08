# cute shop by peguy

Plateforme e-commerce Next.js + Prisma/MySQL avec:
- Authentification utilisateur/admin
- Catalogue, panier, checkout, suivi commande
- Paiement production (Mobile Money / carte via CinetPay)
- Notifications email SMTP
- CSRF avancé sur routes sensibles

## Démarrage local

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Application: `http://localhost:3000`

Compte admin seed:
- `admin@peguyshop.com`
- `Admin@123`

## Sécurité production

- Vérification CSRF (`x-csrf-token` + cookie HttpOnly + validation origin/host)
- Mots de passe hashés (`bcryptjs`)
- Entêtes sécurité (`X-Frame-Options`, `nosniff`, `Referrer-Policy`)
- Sessions stockées en base

## Paiement réel (CinetPay)

Variables requises:
- `CINETPAY_API_KEY`
- `CINETPAY_SITE_ID`
- `CINETPAY_CURRENCY`
- `CINETPAY_BASE_URL`
- `APP_BASE_URL`

Webhook à configurer côté provider:
- `/api/payments/mobile-money/webhook`

## Email SMTP

Variables requises:
- `SMTP_PROVIDER` (`gmail` recommandé)
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `MAIL_FROM`

Configuration Gmail conseillée:
- `SMTP_PROVIDER=gmail`
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=465`
- `SMTP_USER=votre.adresse@gmail.com`
- `SMTP_PASS=<mot_de_passe_application_gmail>`
- `MAIL_FROM="Cute Shop by Peguy <votre.adresse@gmail.com>"`

Note Gmail: activez la validation 2 étapes sur votre compte Google puis générez
un mot de passe d'application (16 caractères) pour `SMTP_PASS`.

Mails envoyés:
- Confirmation de commande
- Mise à jour statut commande/paiement

## Déploiement VPS

Guide complet: [DEPLOY_VPS.md](DEPLOY_VPS.md)

Fichiers fournis:
- `Dockerfile`
- `docker-compose.prod.yml`
- `deploy/nginx.conf`
