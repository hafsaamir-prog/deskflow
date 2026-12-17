# DeskFlow – Multi-Tenant Support-Ticket SaaS Backend

Assignment 3 (CSC337 – AWT) at COMSATS University Islamabad.

## Prerequisites
- Node.js 22
- Git
- A running MongoDB, Redis, Kafka (or use GitHub Codespaces, which has Docker preinstalled)

## Quick start (in Codespaces)

```bash
docker compose up -d
cp .env.example .env        # edit JWT secrets
npm install
npm run seed
npm run dev                 # terminal 1
npm run consumer:notify     # terminal 2
npm run consumer:audit      # terminal 3
```

## Create Kafka topics

```bash
docker exec -it deskflow-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 \
  --create --topic ticket.events --partitions 3 --replication-factor 1

docker exec -it deskflow-kafka /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 \
  --create --topic ticket.events.dlq --partitions 1 --replication-factor 1
```

## Seed credentials (all passwords: `Password123!`)

| Tenant | Role     | Email                  |
|--------|----------|------------------------|
| Acme   | admin    | admin@acme.com         |
| Acme   | agent    | agent1@acme.com        |
| Acme   | customer | customer1@acme.com     |
| Globex | admin    | admin@globex.com       |
| Globex | agent    | agent1@globex.com      |
| Globex | customer | customer1@globex.com   |

## Endpoints

- `POST /api/v1/auth/register-tenant` — create tenant + admin
- `POST /api/v1/auth/login` — rate-limited (5/min per IP+email)
- `POST /api/v1/auth/refresh` — rotate refresh token
- `POST /api/v1/auth/logout` — invalidate refresh token
- `GET  /api/v1/users` — admin/agent
- `POST /api/v1/users` — admin
- `GET  /api/v1/tickets` — cached (`X-Cache: HIT/MISS`), filtered, paginated
- `POST /api/v1/tickets` — creates ticket + Kafka event + socket broadcast
- `GET  /api/v1/tickets/stats` — cached counts
- `GET  /api/v1/tickets/:id`
- `PATCH /api/v1/tickets/:id/status` — workflow transitions (409 on invalid)
- `GET  /api/v1/tickets/:id/comments`
- `POST /api/v1/tickets/:id/comments`
- `GET  /api/v1/audit` — admin only, tenant-scoped
- `GET  /health/live`
- `GET  /health/ready` — MongoDB, Redis, Kafka

## Socket.IO

Connect with `auth: { token: <accessToken> }`.

Rooms: `tenant:<id>` (auto), `ticket:<id>` (via `ticket:join`).

Events emitted: `ticket:created`, `ticket:updated`, `comment:added`, `ticket:typing`, `presence:agents`.

Reconnect → emit `sync:snapshot` with ack callback to receive a fresh snapshot.

## Redis cache

- Key pattern: `cache:<tenantId>:tickets:<sorted query>`
- TTL 60s
- Invalidated on every write
- If Redis is down: requests still succeed (`X-Cache` absent, no hang) and `/health/ready` returns `degraded`

## Kafka

- Topic: `ticket.events` (3 partitions, key = `ticketId` → per-ticket ordering)
- DLQ: `ticket.events.dlq`
- Event shape: `{ eventId, type, tenantId, ticketId, occurredAt, payload }`
- Consumers: `notification-service` (idempotent, retries 3x with backoff, DLQ on failure), `audit-service` (stores in `auditLogs`)
- `FAIL_NOTIFY=true` forces notification failures for the DLQ demo

## Tenant isolation test

```bash
npm run test:tenant
```

## Demo / evidence checklist

See assignment PDF for required screenshots.