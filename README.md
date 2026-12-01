# CatalogShop: electronics store on microservices

A small e-commerce store for electronics (phones, laptops, headphones, chargers, power banks), split into three independent services. It is the DevOps course project. It shows how the services are built, containerised, tested and published by CI/CD, deployed, and watched with centralised logs and metrics.

| Link | URL |
|---|---|
| Source code | `https://github.com/<you>/catalogshop` |
| Container images | `https://hub.docker.com/u/<dockerhub-user>` (`catalogshop-user-service`, `-product-service`, `-order-service`, `-web`) |
| Deployed store | `http://<server-ip>:8080` |
| Grafana dashboard | `http://<server-ip>:3000` |

## Architecture

```mermaid
flowchart LR
  browser([Browser / Postman / curl]) -->|:8080| web
  subgraph app [Application]
    web["web<br/>nginx: storefront + API gateway"]
    web -->|/api/users| users[user-service]
    web -->|/api/products| products[product-service]
    web -->|/api/orders| orders[order-service]
    orders -->|GET /users/id| users
    orders -->|POST /products/id/reserve, /release| products
    users --- udb[(user-db<br/>Postgres)]
    products --- pdb[(product-db<br/>Postgres)]
    orders --- odb[(order-db<br/>Postgres)]
  end
  subgraph obs [Observability]
    prometheus[Prometheus] -->|scrape /metrics| users & products & orders
    prometheus -->|scrape| cadvisor[cAdvisor<br/>container CPU/memory]
    alloy[Grafana Alloy] -->|container stdout| loki[Loki]
    grafana[Grafana :3000] --> prometheus & loki
  end
```

| Service | Responsibility | Owns | Talks to |
|---|---|---|---|
| **user-service** | Customer accounts | `users` database | nothing |
| **product-service** | Catalogue and stock levels. Stock is taken with one conditional `UPDATE`, so two orders cannot oversell. | `products` database (seeded with 13 products) | nothing |
| **order-service** | Places orders. It checks the user exists, reserves stock for each line, saves the order with prices copied from the catalogue, and releases reserved stock if any step fails. | `orders` database | user-service, product-service |
| **web** | Serves the React storefront and routes `/api/<resource>` to the right service | none | all three |

No service reads another's database. Cross-service data (user id, product id, price) moves only through the REST APIs.

### Placing an order

1. `POST /api/orders` reaches nginx, which adds an `X-Request-ID` and forwards to order-service.
2. order-service calls `GET /users/{id}` on user-service. Unknown user: **404**.
3. For each line it calls `POST /products/{id}/reserve`. Not enough stock: **409**, and lines already reserved are released.
4. It saves the order and its items in `orders` and returns **201**.
5. If a service is unreachable, the response is **503**. The error is logged with the request id, and every service logs that same id, so one search in Loki shows the whole story.

## API

All routes go through the gateway, for example `http://localhost:8080/api/products`. Each service also answers `/health` and `/metrics`, and has Swagger docs at `http://localhost:800{1,2,3}/docs`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/users` | `{"name", "email"}` → 201. 409 if the email exists. |
| GET | `/api/users`, `/api/users/{id}` | |
| GET | `/api/products?category=&q=` | Filter by category, search by name |
| GET | `/api/products/{id}` | |
| POST | `/api/products` | Add a product |
| POST | `/api/products/{id}/reserve` | `{"quantity"}`: called by order-service. 409 if not enough stock. |
| POST | `/api/products/{id}/release` | `{"quantity"}`: gives back reserved stock |
| POST | `/api/orders` | `{"user_id", "items": [{"product_id", "quantity"}]}` → 201, 404, 409 or 503 |
| GET | `/api/orders?user_id=`, `/api/orders/{id}` | Newest first |

## Technology

| Area | Choice |
|---|---|
| Services | Python 3.12, FastAPI, SQLAlchemy 2, httpx |
| Databases | PostgreSQL 16, one container per service |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 4, served by nginx |
| Containers | Docker, Docker Compose |
| CI/CD | GitHub Actions → Docker Hub → SSH deploy to a VM |
| Metrics | prometheus-fastapi-instrumentator, Prometheus, cAdvisor, Grafana |
| Logs | JSON logs on stdout, Grafana Alloy, Loki, Grafana |
| Tests | pytest, respx (fakes the other services in order-service tests) |

## Run locally

Needs Docker Desktop.

```bash
cp .env.example .env          # optional locally: the defaults work
docker compose up --build -d
```

| What | URL |
|---|---|
| Store | http://localhost:8080 |
| Grafana (admin / admin) | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Service Swagger docs | http://localhost:8001/docs, :8002/docs, :8003/docs |

Generate traffic for the dashboard, including some orders that fail on purpose:

```bash
python scripts/traffic.py
```

Stop everything with `docker compose down`. Add `-v` to also delete the databases.

### Run the tests

```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt -r services/order-service/requirements.txt
cd services/order-service && pytest      # same for user-service and product-service
ruff check . && ruff format --check .    # from the repository root
```

Tests use in-memory SQLite. Order-service tests fake the user and product services with respx, so no other service has to run.

## CI/CD

`.github/workflows/ci-cd.yml`:

| Trigger | Jobs |
|---|---|
| Pull request | **lint** (ruff; validate the Compose, Prometheus and nginx configs), **test** (pytest, one job per service), **frontend** (type-check and build) |
| Push to `main` | All of the above, then **images**: build and push 4 images to Docker Hub tagged `latest` and the commit SHA. Then **deploy**: SSH to the server, pull that SHA, restart, and smoke-test `/api/products`. |

Set these under **Settings → Secrets and variables → Actions**:

| Name | Kind | Value |
|---|---|---|
| `DOCKERHUB_USER` | variable | Docker Hub username |
| `DOCKERHUB_TOKEN` | secret | Docker Hub access token (Account settings → Personal access tokens) |
| `DEPLOY_HOST` | variable | Server public IP. Leave it unset to skip deployment. |
| `DEPLOY_USER` | variable | SSH user on the server, for example `azureuser` |
| `DEPLOY_SSH_KEY` | secret | Private key whose public half is in the server's `~/.ssh/authorized_keys` |

## Deploy to a cloud VM

Any Ubuntu 24.04 VM with **2 vCPU and 4 GB RAM** works. Azure for Students and the DigitalOcean credit in the GitHub Student Pack are both free for students. Open inbound ports **22, 8080 and 3000** only. Prometheus, Loki and the services listen on localhost only.

```bash
# on the server, once
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker
git clone https://github.com/<you>/catalogshop.git ~/catalogshop
cd ~/catalogshop
cp .env.example .env && nano .env        # set DOCKERHUB_USER and real passwords
docker compose pull && docker compose up -d --no-build
```

After that, every push to `main` redeploys automatically.

## Observability

**Metrics.** Open Grafana → *CatalogShop overview* (the home dashboard). It shows:

- Service availability (`up`)
- Request rate per service
- p50 and p95 response time
- 4xx and 5xx responses by status code
- Orders placed and rejected, by reason
- CPU and memory of every container

Prometheus alert rules (`ServiceDown`, `HighServerErrorRate`, `SlowResponses`) are listed at http://localhost:9090/alerts.

**Logs.** Every service writes one JSON line per event with `service`, `level`, `request_id` and `msg` fields. Alloy ships every container's output to Loki with a `service` label. The dashboard's bottom panel shows warnings and errors from all services.

### Investigating an error

1. Stop a dependency: `docker compose stop product-service`.
2. Place an order in the store. It fails with "product-service is unavailable", and the page shows the **Request ID**.
3. In Grafana go to **Explore → Loki** and run `{service=~".+"} |= "<request-id>"`. You get the gateway's 503, order-service's `product-service unreachable` ERROR with the URL and exception, and the `order rejected` warning, all in time order.
4. The dashboard tells the same story: product-service availability is **DOWN**, order-service 503s rise, the `upstream_unavailable` rejection reason appears, and `ServiceDown` fires in Prometheus.
5. Run `docker compose start product-service` to recover.

To see an out-of-stock trace across all three services, order more MacBooks than are in stock (2). Searching that request id shows user lookup → stock reserved → insufficient stock → stock released.

## Project layout

```
services/<name>/        one microservice: app/ (code), tests/, Dockerfile, requirements.txt
shared/ecom_common/     logging, request ids, /health, /metrics, DB setup (copied into each image)
frontend/               React storefront + nginx gateway config + Dockerfile
observability/          Prometheus, alert rules, Alloy, Grafana datasources and dashboard
scripts/traffic.py      demo traffic generator
docs/REPORT.md          project report draft
docker-compose.yml      the whole stack, used both locally and on the server
```
