# product-endpoint

An AI-powered career research API that produces structured, multi-perspective
reports about a student's university, major, and target career. A request is
persisted to PostgreSQL, enqueued in Redis (BullMQ), and processed
asynchronously by a worker that calls an LLM and writes a Markdown report
to disk.

## Tech stack

- **Runtime**: Node.js + TypeScript
- **HTTP framework**: [Hono](https://hono.dev/) (via `@hono/node-server`)
- **Validation**: [Zod](https://zod.dev/) with `@hono/zod-validator`
- **ORM / DB**: [Prisma](https://www.prisma.io/) + PostgreSQL
- **Queue / Worker**: [BullMQ](https://docs.bullmq.io/) + Redis (`ioredis`)
- **AI**: `@anvia/core` + `@anvia/openai` (model `glm-5.1`)
- **PDF (optional)**: `md-to-pdf`
- **Package manager**: pnpm

## Project structure

```
.
├── docker-compose.yml          # Local PostgreSQL container
├── prisma/
│   ├── schema.prisma           # Research model
│   └── migrations/             # Prisma migrations
├── reports/                    # Generated Markdown reports (output)
├── src/
│   ├── index.ts                # HTTP server (Hono)
│   ├── worker.ts               # BullMQ worker (consumes ai-research jobs)
│   ├── generated/prisma/       # Generated Prisma client
│   ├── modules/research/
│   │   ├── router.ts           # /research routes
│   │   ├── schema.ts           # Zod request schema
│   │   ├── services.ts         # LLM call (generateScore)
│   │   └── prompts.ts          # Career / education / market / synthesis prompts
│   └── utils/
│       ├── prisma.ts           # Prisma client singleton
│       ├── queue.ts            # BullMQ Queue (producer)
│       ├── queue-config.ts     # Queue name + Redis connection
│       └── openai-config.ts    # OpenAI client factory
├── package.json
├── pnpm-workspace.yaml
├── prisma.config.ts
└── tsconfig.json
```

## Prerequisites

- Node.js 20+
- pnpm
- Docker (for PostgreSQL + Redis via Docker Compose), or local Postgres/Redis instances
- An OpenAI-compatible API key (consumed via `OPENAI_API_KEY`)

## Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a `.env` file from the template:

   ```bash
   cp .env.example .env
   ```

   Then fill in:

   ```env
   OPENAI_API_KEY=sk-...
   DATABASE_URL=postgresql://aiproduct:aiproduct@localhost:65432/aiproduct?schema=public
   ```

   The default `DATABASE_URL` matches the credentials in `docker-compose.yml`.

3. Start PostgreSQL (and Redis if not running locally) via Docker Compose:

   ```bash
   docker compose up -d
   ```

   If you don't use Docker for Redis, start it locally on `localhost:6379`
   (the default configured in `src/utils/queue-config.ts`).

4. Apply Prisma migrations:

   ```bash
   pnpm exec prisma migrate deploy
   ```

## Running the app

The app consists of two long-running processes: the HTTP server and the
worker. Run each in its own terminal.

```bash
# Terminal 1 - API server (Hono, port 3000)
pnpm dev

# Terminal 2 - BullMQ worker (consumes ai-research jobs)
pnpm worker:dev
```

Once the server is up:

```
open http://localhost:3000
```

### Production build

```bash
pnpm build          # tsc -> dist/
pnpm start          # node dist/index.js
```

The worker (`src/worker.ts`) is not part of the `start` script and should
be run separately in production (e.g. as its own process or container).

## API

Base URL: `http://localhost:3000`

All endpoints are mounted under `/research`.

### `GET /research`

List all research records stored in the database.

**Response** `200 OK` — JSON array of `Research` objects:

```json
[
  {
    "id": 1,
    "university": "...",
    "major": "...",
    "career": "...",
    "additionalInfo": "...",
    "isDone": false
  }
]
```

### `POST /research`

Create a new research request. The payload is validated with Zod
(`ResearchRequestSchema`) and a job is enqueued on the `ai-research`
queue. The worker generates the report asynchronously and writes it to
`reports/<jobId>.md`.

**Request body** (`application/json`):

| Field            | Type     | Required | Description                              |
| ---------------- | -------- | -------- | ---------------------------------------- |
| `university`     | `string` | yes      | Student's university                     |
| `major`          | `string` | yes      | Student's major / field of study         |
| `career`         | `string` | yes      | Target career / role                     |
| `additionalInfo` | `string` | no       | Any extra context for the LLM            |

**Example**

```bash
curl -X POST http://localhost:3000/research \
  -H "Content-Type: application/json" \
  -d '{
    "university": "MIT",
    "major": "Computer Science",
    "career": "Machine Learning Engineer",
    "additionalInfo": "Interested in NLP research"
  }'
```

**Response** `200 OK`:

```json
{
  "message": "Research on Queue",
  "researchId": 1
}
```

## How the worker works

`src/worker.ts` defines a BullMQ `Worker` bound to the `ai-research` queue.
For each job it:

1. Builds a `context` string from `university`, `major`, `career`, and
   `additionalInfo`.
2. Runs three LLM calls in sequence using prompts from
   `src/modules/research/prompts.ts`:
   - Career verdict
   - Education verdict
   - Market verdict
3. Sends the concatenated verdicts through a final **synthesis** prompt to
   produce a single combined report.
4. Writes the resulting Markdown to `reports/<jobId>.md`.

The `Research.isDone` flag exists in the schema but the update is currently
commented out in `worker.ts` — see the source for the intended pattern.

## Database model

`prisma/schema.prisma` defines a single model:

```prisma
model Research {
  id              Int     @id @default(autoincrement())
  university      String
  major           String
  career          String
  additionalInfo  String?
  isDone          Boolean @default(false)
}
```

## Configuration

- **Redis**: `src/utils/queue-config.ts` — defaults to `localhost:6379`, db `0`.
  Override by editing the file (or by introducing env-driven config).
- **Postgres**: configured entirely via `DATABASE_URL`.
- **LLM**: `OPENAI_API_KEY` is read at request time in
  `src/modules/research/services.ts`; the model is hardcoded to `glm-5.1`.

## Scripts

| Script              | Description                                                |
| ------------------- | ---------------------------------------------------------- |
| `pnpm dev`          | Start the API server with hot reload (`tsx watch`)         |
| `pnpm worker:dev`   | Start the BullMQ worker with hot reload                    |
| `pnpm build`        | TypeScript compile to `dist/`                              |
| `pnpm start`        | Run the compiled server (`node dist/index.js`)             |
| `pnpm with-env`     | Internal helper — prefixes a command with `dotenv -e .env` |

## Notes

- `pnpm-workspace.yaml` is present, so this repo can be used inside a
  pnpm workspace.
- `reports/` is created on demand by the worker. Add it to `.gitignore`
  if you don't want generated reports committed.
- `md-to-pdf` is installed but PDF generation is currently commented out
  in `worker.ts`.
