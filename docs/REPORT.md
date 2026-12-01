# CatalogShop: A Microservices E-commerce Application

**DevOps Project 2026**. Team: *<names and student IDs>*

## Links

| Item | Link |
|---|---|
| Source code repository | `https://github.com/<you>/catalogshop` |
| Container images (Docker Hub) | `https://hub.docker.com/r/<user>/catalogshop-user-service`, `…-product-service`, `…-order-service`, `…-web` |
| CI/CD pipeline runs | `https://github.com/<you>/catalogshop/actions` |
| Deployed application | `http://<server-ip>:8080` |
| Monitoring dashboard (Grafana) | `http://<server-ip>:3000` |

## 1. Project overview

CatalogShop is an online store for consumer electronics: phones, laptops, headphones, chargers and power banks. Customers browse the catalogue, filter and search it, add products to a cart and place orders. They also see their order history.

**The problem.** A small electronics shop needs online ordering that never sells stock it does not have, keeps an accurate order history, and can be changed and redeployed safely. When something breaks, the team must be able to find out why quickly.

**Intended users.** Shoppers use the web storefront. The shop's developers and operators use the CI/CD pipeline and the Grafana dashboards to ship changes and keep the system healthy.

The domain is the same as our Information Retrieval and Machine Learning project, which works on product search over a similar electronics catalogue. That search engine can later become a fourth service of this system (see section 8).

## 2. Architecture

*(Insert the architecture diagram: the Mermaid diagram in README.md renders on GitHub, or export it as an image.)*

The system has three business services, one gateway and an observability stack. Each runs in its own container.

| Component | Role |
|---|---|
| **web** (nginx) | Serves the React storefront. As the API gateway it routes `/api/users`, `/api/products` and `/api/orders` to the matching service, and gives every request an `X-Request-ID`. |
| **user-service** + `user-db` | Customer accounts |
| **product-service** + `product-db` | Product catalogue and stock |
| **order-service** + `order-db` | Orders and order items. Calls the other two services. |
| Prometheus, cAdvisor | Collect service metrics and container CPU and memory |
| Alloy, Loki | Collect and store the logs of every container |
| Grafana | Dashboards and log search over Prometheus and Loki |

**Request flow for placing an order.** The browser sends `POST /api/orders` to nginx, which forwards it to order-service. Order-service calls user-service (`GET /users/{id}`) to check the customer exists. For each line it then calls product-service (`POST /products/{id}/reserve`), which removes the stock and returns the current name and price. Order-service computes the total, stores the order in its own database and returns `201 Created`. If a later line is out of stock, the lines already reserved are given back through `POST /products/{id}/release` and the customer gets `409 Conflict`. If a service cannot be reached, the customer gets `503`.

## 3. Services and why the application is split this way

| Service | Responsibility | Data it owns | Main endpoints |
|---|---|---|---|
| User | Register and look up customers. Email addresses are unique. | `users` | `POST/GET /users`, `GET /users/{id}` |
| Product | Catalogue, search and stock. Guarantees stock never goes negative. | `products` | `GET/POST /products`, `POST /products/{id}/reserve`, `/release` |
| Order | Turns a cart into an order. Validates the user, reserves stock, stores prices at purchase time. | `orders`, `order_items` | `POST/GET /orders`, `GET /orders/{id}` |

The split follows business capabilities, each with its own data and its own reason to change:

- **Different load.** Browsing the catalogue is far more frequent than registering or ordering, so product-service can be scaled on its own.
- **Clear ownership of rules.** Stock is a product rule, so only product-service changes stock. It uses one conditional SQL update (`… WHERE stock >= quantity`), so two simultaneous orders cannot both take the last item.
- **Failure isolation.** If order-service fails, customers can still browse. If product-service fails, order-service rejects orders cleanly with 503 instead of crashing.
- **Database per service.** No service reads another's tables. The order stores a *copy* of the product name and price, so later catalogue price changes do not rewrite past orders. There are no foreign keys across services.

## 4. Technology stack

| Layer | Technology | Why |
|---|---|---|
| Services | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic | Request validation and OpenAPI docs come for free. Same language as our ML/IR work. |
| Service-to-service | REST over HTTP with httpx | Simple and easy to debug with curl and Postman |
| Databases | PostgreSQL 16, one container each | Real database-per-service isolation |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 4 | Small, typed and quick to build |
| Gateway | nginx | Serves static files and reverse-proxies the APIs |
| Containers | Docker, Docker Compose | One `docker-compose.yml` runs the stack locally and on the server |
| CI/CD | GitHub Actions, Docker Hub | Free for public repositories, native to GitHub |
| Hosting | Ubuntu VM (*Azure / DigitalOcean — state which*) | Runs the same Compose file as development |
| Observability | Prometheus, cAdvisor, Grafana Alloy, Loki, Grafana | Open source, one UI for both metrics and logs |

## 5. Implementation

**Structure.** Each service is a separate folder (`services/<name>/`) with its own code, tests, `requirements.txt` and `Dockerfile`. Behaviour that must be the same in every service lives in `shared/ecom_common` and is copied into each image at build time. That covers JSON logging, request-id propagation, error handling, `/health` (which checks the database) and `/metrics`.

**APIs and validation.** Request bodies are Pydantic models, so invalid input (negative price, malformed email, zero quantity, the same product twice in one order) is rejected with `422` before any business logic runs. Errors use meaningful status codes: 404 not found, 409 conflict (duplicate email or SKU, not enough stock), 503 dependency unavailable.

**Service-to-service communication.** `order-service/app/upstream.py` is the only place that calls other services. It forwards the `X-Request-ID` header, applies a 3-second timeout, and turns every failure into a typed error (`UserNotFound`, `ProductNotFound`, `OutOfStock`, `UpstreamError`) that maps to an HTTP status. On failure, the order endpoint releases every reservation it already made. This is a small compensating transaction (saga) in place of a distributed transaction.

**Databases.** Each service creates its own tables at start-up. Product-service seeds 13 products on first start. Database URLs and passwords come from environment variables. There is no default database, so a misconfigured service fails at start instead of silently using the wrong store.

**Testing.** 27 automated tests run against in-memory SQLite. Order-service tests replace the user and product services with fakes (respx), which lets us test failure paths without starting them: user missing, out of stock half-way through an order, service down, and request-id forwarding. To check that the tests really protect the business rules, we broke five rules on purpose and confirmed a test failed each time:

| Rule broken on purpose | Caught by tests? |
|---|---|
| Allow overselling stock | Yes |
| Allow duplicate email | Yes |
| Total ignores quantity | Yes |
| Reserved stock not released when an order fails | Yes |
| Order accepted for an unknown user | Yes |

## 6. DevOps workflow

**Docker.** Every service has a `Dockerfile` based on `python:3.12-slim`. Images run as a non-root user and define a `HEALTHCHECK`. The frontend uses a two-stage build: Node builds the bundle, then only the static files are copied into `nginx:alpine`. `docker compose up --build` starts all 12 containers. Databases report healthy (`pg_isready`) before their service starts.

**CI/CD pipeline** (`.github/workflows/ci-cd.yml`):

1. **Lint:** `ruff` for style and common bugs. It also validates `docker-compose.yml`, the Prometheus config and alert rules (`promtool`) and the nginx config (`nginx -t`).
2. **Test:** pytest, one parallel job per service.
3. **Frontend:** TypeScript type-check and production build.
4. **Publish images** (only on `main`, only if 1–3 pass): build the four images with Docker Buildx and push them to Docker Hub tagged `latest` and the Git commit SHA. The SHA tag makes every deployment traceable and easy to roll back.
5. **Deploy:** connect to the server over SSH, `git pull`, `docker compose pull` the images for that SHA, `docker compose up -d`, then smoke-test `/api/products` from outside.

Credentials are stored as GitHub Actions secrets: the Docker Hub token and the SSH key.

*(Insert screenshots: a green pipeline run, and the image tags on Docker Hub.)*

## 7. Deployment

The application runs on *<provider>*: an Ubuntu 24.04 VM with 2 vCPU and 4 GB RAM and Docker installed. The server runs the same `docker-compose.yml` as development, but pulls the published images instead of building them (`--no-build`). Passwords live in a `.env` file on the server that is not in Git. The firewall exposes only port 8080 (store) and 3000 (Grafana). Prometheus, Loki and the services' own ports listen on localhost only.

*(Insert a screenshot of the store running at the public address.)*

## 8. Observability

**Metrics.** Every service exposes Prometheus metrics at `/metrics`: request count by endpoint and status code, a request duration histogram, and business counters `orders_created_total` and `orders_failed_total{reason}`. cAdvisor adds CPU and memory for every container. The Grafana dashboard *CatalogShop overview* shows:

- Service availability (up or down)
- Request rate
- p50 and p95 response time
- 4xx and 5xx error rate by status code
- Orders placed and rejected by reason
- Container CPU and memory

Prometheus alert rules flag a service that is down, more than 5% server errors, and p95 latency above 1 second.

*(Insert a screenshot of the dashboard while `scripts/traffic.py` is running.)*

**Centralised logging.** Every service logs one JSON object per line to stdout, with timestamp, level, service, request id, message and context fields. Grafana Alloy reads all container output from Docker and ships it to Loki, labelled by service. The gateway gives each request an id, and order-service passes it on to the services it calls, so one id ties together the log lines of all services involved in a request.

**Investigating an error (demo).** We stopped product-service and placed an order:

1. The store showed "product-service is unavailable, please try again later" and the request id.
2. On the dashboard, product-service availability turned **DOWN**, order-service 503 responses appeared, and the rejection reason `upstream_unavailable` rose.
3. Searching Loki for that request id (`{service=~".+"} |= "<id>"`) returned, in order:
   - the gateway's `POST /api/orders 503`
   - order-service's ERROR `product-service unreachable`, with the URL and the connection error
   - the warning `order rejected: product-service is unavailable`

   That points straight at the cause: product-service is not running.
4. After `docker compose start product-service`, availability returned to UP and orders succeeded again.

*(Insert screenshots of steps 2 and 3.)*

## 9. Limitations and future work

- **Schema migrations:** tables are created at start-up. A real system would use Alembic migrations.
- **Authentication:** there is none. The next step would be JWT authentication at the gateway.
- **Payments:** a payment service could join the order flow as one more saga step.
- **Search service:** the TF-IDF/BM25 search and query-intent classifier from our IR/ML project could become a `search-service` that indexes product-service's catalogue.
- **Scaling:** Docker Compose on one VM is a single point of failure. Kubernetes or a managed container service would add replicas and rolling updates.

## 10. Team contributions

| Member | Contribution |
|---|---|
| *<name>* | *e.g. user-service and product-service, tests* |
| *<name>* | *e.g. order-service, service-to-service communication* |
| *<name>* | *e.g. Docker, CI/CD pipeline, deployment* |
| *<name>* | *e.g. observability stack, dashboard, frontend* |
