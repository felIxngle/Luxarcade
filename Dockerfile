# lux.arcade als fertiges Image: statische Seite + Caddy (HTTPS automatisch).
FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY . /srv
RUN rm -rf /srv/deploy && caddy validate --config /etc/caddy/Caddyfile
