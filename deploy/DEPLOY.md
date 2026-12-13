# Deploying the live server

The live server is a single FastAPI process that serves the web application and the WebSocket endpoint. It keeps all session data in memory and forgets a room ten hours after it was created. The steps below assume a Linux server with a public IP address and the subdomain `karar.utkukose.com`.

## 1. DNS

Create an A record for `karar.utkukose.com` that points to the server's public IP address. Check it with `dig +short karar.utkukose.com` before requesting a certificate.

## 2. Port

The server listens on `127.0.0.1:8091`. Check that no other application uses this port:

```bash
ss -ltnp | grep 8091
```

If the port is taken, choose another one (for example 8092) and use it in `docker-compose.yml` or `deploy/final-say.service` and in the proxy configuration.

## 3. Application

Get the code:

```bash
sudo git clone https://github.com/utkukose/final-say-NB-workshop.git /opt/final-say-NB-workshop
```

The release zip can be used instead: `sudo unzip final-say-NB-workshop.zip -d /opt`.

### 3a. With Docker

```bash
cd /opt/final-say-NB-workshop
sudo docker compose up -d --build
curl -s http://127.0.0.1:8091/api/health
```

### 3b. Without Docker

Python 3.9 or later is enough.

```bash
cd /opt/final-say-NB-workshop
sudo python3 -m venv .venv
sudo .venv/bin/pip install -r server/requirements.txt
sudo cp deploy/final-say.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now final-say
curl -s http://127.0.0.1:8091/api/health
```

## 4. HTTPS

Use the web server that already answers on ports 80 and 443. Whatever the choice, the proxy must pass WebSocket upgrades (`Upgrade` and `Connection` headers).

- **Nginx:** copy `deploy/nginx-karar.conf` to `/etc/nginx/sites-available/karar.utkukose.com`, link it into `/etc/nginx/sites-enabled/`, run `sudo nginx -t && sudo systemctl reload nginx`, then `sudo certbot --nginx -d karar.utkukose.com`.
- **Caddy:** add the block in `deploy/Caddyfile` to the existing Caddyfile and run `sudo systemctl reload caddy`. Caddy obtains the certificate itself.
- **Plesk:** add the subdomain `karar.utkukose.com`, issue a Let's Encrypt certificate for it, and paste the `location / { ... }` block of `deploy/nginx-karar.conf` into "Additional nginx directives" of the subdomain.
- **No web server yet:** install Caddy and use `deploy/Caddyfile` as it is.

## 5. Check

Open `https://karar.utkukose.com/present.html`. The top bar shows a green dot and a room code. Open `https://karar.utkukose.com/join.html` on a phone, enter the code and choose a role. The participant counter on the projector increases.

## 6. Rehearsal

Synthetic participants fill the screens with live data for rehearsal only:

```bash
pip install websockets
python tools/loadtest.py --base https://karar.utkukose.com --room 1234 --n 60
```

Synthetic answers must never be presented to an audience as real data. Start a fresh room for the real session with `present.html?new=1`.

## 7. Update

```bash
cd /opt/final-say-NB-workshop && sudo git pull
sudo docker compose up -d --build      # with Docker
sudo systemctl restart final-say       # without Docker
```
