#!/bin/bash
# ──────────────────────────────────────────────────────────────────
# McClean SSL Setup (Let's Encrypt via Certbot)
# Usage: bash scripts/setup-ssl.sh yourdomain.com your@email.com
# ──────────────────────────────────────────────────────────────────
set -e

DOMAIN=${1:?Usage: $0 domain.com email@example.com}
EMAIL=${2:?Usage: $0 domain.com email@example.com}

# Get certificate
docker compose --profile ssl run --rm certbot certonly \
  --webroot --webroot-path=/var/www/certbot \
  --email "$EMAIL" --agree-tos --no-eff-email \
  -d "$DOMAIN"

# Update nginx to use HTTPS
cat > nginx/nginx-ssl.conf << EOF
server {
    listen 80;
    server_name $DOMAIN;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    server_name $DOMAIN;

    ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:10m;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    add_header Strict-Transport-Security "max-age=63072000" always;

    client_max_body_size 20M;

    location /api/ {
        proxy_pass http://backend:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /socket.io/ {
        proxy_pass http://backend:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
    }

    location /uploads/ {
        proxy_pass http://backend:3001;
    }

    location / {
        proxy_pass http://frontend:80;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
    }
}
EOF

cp nginx/nginx-ssl.conf nginx/nginx.conf
docker compose restart nginx

echo "✅ SSL configured for $DOMAIN"

# Set up auto-renewal cron
(crontab -l 2>/dev/null; echo "0 12 * * * docker compose --profile ssl run --rm certbot renew --quiet && docker compose restart nginx") | crontab -
echo "✅ Auto-renewal cron job added"
