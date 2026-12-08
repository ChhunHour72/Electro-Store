# CatalogShop

A small online electronics store built as three microservices. It is our DevOps course project: the services run in Docker, GitHub Actions tests and publishes them, every merge to `main` deploys to a Google Cloud VM, and Grafana shows the metrics and logs.

| | Link |
|---|---|
| Live store | http://35.198.205.208:8080 |
| Grafana | http://35.198.205.208:3000 (login shared privately with the team) |
| Images | https://hub.docker.com/u/hengputh52 |

## What is inside

| Part | Job |
|---|---|
| **user-service** | Accounts and login (JWT). Seeds an admin account. |
| **product-service** | Products and stock. Reserves and releases stock for orders. |
| **order-service** | Places orders. Checks the user and reserves stock through the other two services; undoes the reservation if something fails. |
| **web** | nginx: serves the React store (`/`) and admin page (`/admin`), and routes `/api/...` to the right service. |
| **Monitoring** | Prometheus + cAdvisor (metrics), Alloy + Loki (logs), Grafana (dashboard and alerts). |

Each service has its own PostgreSQL database. Services talk only through their REST APIs.

Stack: Python 3.12, FastAPI, PostgreSQL 16, React + TypeScript, Docker Compose, GitHub Actions.

## Run it

You need Docker Desktop.

```bash
cp .env.example .env            # optional on your own machine; the defaults work
docker compose up --build -d
```

| Open | URL | Login |
|---|---|---|
| Store | http://localhost:8080 | register any account |
| Admin page | http://localhost:8080/admin | `admin` / `admin123` |
| Grafana | http://localhost:3000 | `admin` / `admin` |
| Prometheus | http://localhost:9090 | |
| API docs | http://localhost:8001/docs (users), 8002 (products), 8003 (orders) | |

Send some demo traffic to fill the dashboard (a few orders fail on purpose):

```bash
python scripts/traffic.py
```

Stop with `docker compose down`. Add `-v` to also wipe the databases.

## Test it

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt -r services/order-service/requirements.txt
```

Then, starting from the repo root each time:

```bash
cd services/order-service && pytest      # same for user-service and product-service
ruff check . && ruff format --check .    # lint
cd frontend && npm ci && npm run build   # frontend type-check and build
```

The tests use an in-memory database and fake the other services, so nothing else needs to be running.

**Try a failure by hand:** run `docker compose stop product-service`, then place an order. It fails with a Request ID. Search that ID in Grafana → Explore → Loki (`{service=~".+"} |= "<id>"`) to see the whole story across services. Run `docker compose start product-service` to recover.

## CI/CD

`.github/workflows/ci-cd.yml`:

- **Every pull request:** lint, test each service, build the frontend.
- **Push to `main`:** the same checks, then build and push 4 images to Docker Hub (tagged `latest` and the commit SHA), then SSH to the server, pull that SHA, restart and smoke-test `/api/products`.

GitHub settings it needs (Settings → Secrets and variables → Actions):

| Name | Type | What |
|---|---|---|
| `DOCKERHUB_USER` | variable | Docker Hub username |
| `DOCKERHUB_TOKEN` | secret | Docker Hub access token |
| `DEPLOY_HOST` | variable | Server IP (leave unset to skip deploy) |
| `DEPLOY_USER` | variable | SSH user on the server |
| `DEPLOY_SSH_KEY` | secret | Private SSH key for that user |

## Deploy to a new server

Any Ubuntu VM with 2 vCPU and 4 GB RAM. Open ports 22, 8080 and 3000.

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker
git clone https://github.com/ChhunHour72/Electro-Store.git ~/catalogshop
cd ~/catalogshop
cp .env.example .env && nano .env    # set DOCKERHUB_USER and strong passwords
docker compose pull && docker compose up -d --no-build
```

After that, every merge to `main` redeploys on its own.

## Good to know

- Never commit `.env`. It holds the real passwords and secrets.
- Change the default admin and Grafana passwords on any public server.
- Alerts (Prometheus → Alerts): a service is down for 30 s, more than 5% server errors, or p95 response time above 1 s.
- Read [AGENTS.md](AGENTS.md) before changing code: one way to do each thing.

## Folders

```
services/<name>/     one microservice: app/, tests/, Dockerfile
shared/ecom_common/  code every service uses: auth, logging, health, metrics, database
frontend/            React store and admin page, nginx gateway config
observability/       Prometheus, alerts, Alloy, Grafana dashboard
scripts/traffic.py   demo traffic
docker-compose.yml   the whole stack, same file locally and on the server
```
