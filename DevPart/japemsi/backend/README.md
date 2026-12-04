# Backend setup and registration

## Configuration

The backend loads backend/.env using Node's environment-file support. Keep an existing file containing credentials. If missing, copy .env.example once and supply DB_PASSWORD locally. Process environment variables take precedence. Configuration errors list variable names and omit values.

The default listener is 127.0.0.1:3001. PostgreSQL defaults to 192.168.56.10:5432, database japemsi and role japemsi_app. Pool size, connection timeout, query timeout, rate limits and shutdown deadline are configurable in .env.example.

## Architecture

```text
backend/
├── .env.example
├── package.json
├── tsconfig.json
├── README.md
├── SCHEMA.md
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── env.ts
│   │   └── database.ts
│   ├── controllers/registrations.ts
│   ├── repositories/registrations.ts
│   ├── services/registrations.ts
│   ├── routes/
│   │   ├── health.ts
│   │   └── registrations.ts
│   ├── middlewares/errors.ts
│   ├── validators/
│   │   ├── request.ts
│   │   └── registration.ts
│   └── utils/
│       ├── diagnostics.ts
│       └── http-error.ts
└── tests/
    ├── foundation.test.ts
    └── registrations.test.ts
```

app.ts composes Helmet, rate limiting, JSON limits and routes. server.ts owns environment loading, the HTTP listener and shutdown. The registration route validates the body through Zod, the controller handles HTTP, the service owns the transaction, and repository functions issue SQL.

The candidate insert omits generated IDs and timestamps. PostgreSQL creates the request via trg_ajt_demande. Before commit, the service requires exactly one request for the new ID, with PENDING status and a null decision date. Missing or invalid trigger output rolls back the user insert. The API never manually inserts demande. Returned user IDs remain strings internally to preserve bigint precision, and the public response contains only the pending status.

One borrowed pg client executes BEGIN, insert, verification, and COMMIT or ROLLBACK. It is released afterwards and discarded if rollback fails. Connection acquisition, query and server statement timeouts are configured. SIGINT/SIGTERM drain the HTTP server, close the pool, and use a shutdown deadline.

Server diagnostics record fixed operation names and sanitized error codes. SQL statements, database error details, credentials and candidate values are excluded.

## Endpoints

| Method | Path | Response |
|---|---|---|
| GET | /api/health | 200 with status ok, independent of PostgreSQL |
| GET | /api/health/db | Actual SELECT 1, 200 or generic 503 |
| POST | /api/registrations | 201 with status PENDING after transaction commit |

Registration requires cin (maximum 20), nom/prenom (100 each), email (255), and optional num_tel (20). Strings are trimmed. Unknown keys, including id_user, are rejected. Email and nonempty telephone values are validated. Omitted and blank telephone values become NULL.

The JSON error envelope contains error.code and error.message. Validation also includes a fields array. Malformed JSON returns 400, oversized bodies 413, unsupported encodings 415, uniqueness conflicts 409, rate limits 429, database connectivity/permission failures 503, and unexpected failures 500.

Rate limiting applies to all routes using the direct peer address. Keep the existing same-origin Vite proxies during development.

## Commands

From the monorepo root:

```powershell
npm install
npm run dev:backend
npm run dev
npm run dev:full
npm run dev -w portal-web
npm run typecheck
npm test
npm run build
```

Use dev:full to start the backend and public frontend together, or the individual commands in separate terminals. For compiled backend execution, run npm start -w backend after building.

## Manual registration verification

These steps create one fictional user in the actual database. Perform them only when you approve that insertion.

1. Start npm run dev:full from the monorepo root.
2. Open http://127.0.0.1:5174/api/health and /api/health/db. Both should return status ok.
3. Open http://127.0.0.1:5174/apply. Use first name Candidate, last name IntegrationTest, CIN QA-DEMO-001, email japemsi.integration.001@example.invalid. Leave telephone blank. Choose a different CIN/email suffix if the example already exists.
4. Open browser developer tools, select Network, and submit once. Verify POST /api/registrations returns HTTP 201 and {"status":"PENDING"}. The page should then show Application received.
5. In an authorized PostgreSQL session connected to japemsi, run the following read-only query:

```sql
SELECT u.id_user::text, u.cin, u.nom, u.prenom, u.email, u.num_tel,
       d.id_demande::text, d.status, d.date_demande, d.date_decision
FROM public.users AS u
JOIN public.demande AS d ON d.id_user = u.id_user
WHERE u.cin = 'QA-DEMO-001'
  AND u.email = 'japemsi.integration.001@example.invalid';
```

Expected result is one row with generated IDs, PENDING status, a populated application date, null decision date and null telephone. Reading it in a separate database session verifies visibility after commit.

6. Resubmitting the same example should return 409. The query should continue to return one application.
7. The staff demo will not show this database record. It continues to use local sample data until a later integration phase.

Automated tests simulate database clients and HTTP responses. Live health checks and schema/privilege inspection establish connectivity and metadata, while committed registration requires the authorized manual test above. No schema changes or record cleanup are part of these instructions.
