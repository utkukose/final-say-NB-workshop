# Deploying the live server

The live server is a single FastAPI process that serves the web application and the WebSocket endpoint. It keeps all session data in memory and forgets a room ten hours after it was created. The steps below assume a Linux server with a public IP address and the subdomain `karar.utkukose.com`.

## 1. DNS

Create an A record for `karar.utkukose.com` that points to the server's public IP address: type `A`, name `karar`, value the IP address, and a short TTL such as 300 seconds. The record is added where the DNS of `utkukose.com` is managed. `nslookup -type=ns utkukose.com` shows the name servers. If they belong to Natro, the record is added in the DNS management of the domain in the Natro customer panel. If the domain belongs to a hosting package, the DNS settings of that package are used.

Check the record with `dig +short karar.utkukose.com` (or `nslookup karar.utkukose.com` on Windows) before requesting a certificate.

## 2. Port

The server listens on `127.0.0.1:8091`. Check that no other application uses this port, and see which web server answers on ports 80 and 443:

```bash
sudo ss -ltnp | grep -E ':(80|443|8091)\b'
```

If the port is taken, choose another one (for example 8092) and use it in `docker-compose.yml` or `deploy/final-say.service` and in the proxy configuration.

## 3. Application

Get the code:

```bash
sudo apt update && sudo apt install -y git python3-venv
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

- **Nginx:**

  ```bash
  sudo apt install -y nginx certbot python3-certbot-nginx
  sudo cp /opt/final-say-NB-workshop/deploy/nginx-karar.conf /etc/nginx/sites-available/karar.utkukose.com
  sudo ln -s /etc/nginx/sites-available/karar.utkukose.com /etc/nginx/sites-enabled/
  sudo nginx -t && sudo systemctl reload nginx
  sudo certbot --nginx -d karar.utkukose.com --redirect
  ```

  Certbot renews the certificate on its own. If the firewall is active (`sudo ufw status`), open the web ports with `sudo ufw allow 80,443/tcp`.
- **Caddy:** add the block in `deploy/Caddyfile` to the existing Caddyfile and run `sudo systemctl reload caddy`. Caddy obtains the certificate itself.
- **Plesk:** add the subdomain `karar.utkukose.com` and issue a Let's Encrypt certificate for it. In "Apache & nginx Settings" of the subdomain, turn off "Proxy mode" and paste the `location / { ... }` block of `deploy/nginx-karar.conf` into "Additional nginx directives".
- **No web server yet:** follow the Nginx steps above. They install Nginx and Certbot.

## 5. Check

`curl -s https://karar.utkukose.com/api/health` returns `{"ok":true,...}`. Open `https://karar.utkukose.com/present.html`. The top bar shows a green dot and a room code. Open `https://karar.utkukose.com/join.html` on a phone, enter the code and choose a role. The participant counter on the projector increases.

## 6. Rehearsal

Synthetic participants fill the screens with live data for rehearsal only:

```bash
pip install websockets
python tools/loadtest.py --base https://karar.utkukose.com --room 1234 --n 60
```

Synthetic answers must never be presented to an audience as real data. Start a fresh room for the real session with `present.html?new=1`.

## 7. Update

Rooms live in memory, so the server is updated or restarted only when no session is running.

```bash
cd /opt/final-say-NB-workshop && sudo git pull
sudo docker compose up -d --build      # with Docker
sudo systemctl restart final-say       # without Docker
```
