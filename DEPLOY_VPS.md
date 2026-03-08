# Déploiement VPS (Production)

## 1) Prérequis serveur Ubuntu

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx
sudo systemctl enable docker
sudo systemctl start docker
```

## 2) Variables d'environnement

```bash
cp .env.example .env
```

Renseigner obligatoirement:
- `APP_BASE_URL` (ex: `https://shop.example.com`)
- `DATABASE_URL`
- `SMTP_*`
- `CINETPAY_*`

## 3) Lancer l'application

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Puis initialiser la base:

```bash
docker exec -it cute-shop-app npm run db:push
docker exec -it cute-shop-app npm run db:seed
```

## 4) Reverse proxy Nginx

Copier la conf:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/cute-shop
sudo ln -s /etc/nginx/sites-available/cute-shop /etc/nginx/sites-enabled/cute-shop
sudo nginx -t
sudo systemctl reload nginx
```

## 5) HTTPS (SSL)

```bash
sudo certbot --nginx -d shop.example.com
```

Certbot met à jour la conf et renouvelle automatiquement le certificat.

## 6) Webhook paiement CinetPay

Configurer dans le dashboard CinetPay:
- URL callback: `https://shop.example.com/api/payments/mobile-money/webhook`

## 7) Santé de production

- Build local: `npm run build`
- Logs app: `docker logs -f cute-shop-app`
- Logs DB: `docker logs -f cute-shop-mysql`
