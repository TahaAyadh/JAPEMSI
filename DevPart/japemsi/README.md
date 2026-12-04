# JAPEMSI

React/Vite storefront and staff demo, with an Express/TypeScript backend connected to the existing PostgreSQL database.

## Setup

Run from the japemsi directory with Node.js 22.12+, 24.x or 26+.

```powershell
npm install
```

If backend/.env already exists, keep it. Otherwise copy backend/.env.example to backend/.env once, then supply the real DB_PASSWORD locally. The backend validates configuration and loads the file relative to its workspace. Passwords remain server-side and environment files are ignored by Git.

Default connection values are DB_HOST=192.168.56.10, DB_PORT=5432, DB_NAME=japemsi, DB_USER=japemsi_app, DB_POOL_MAX=10. Windows must have private access to the VM address. The project setup does not change infrastructure.

## Start

```powershell
npm run dev:full
```

This starts Express on port 3001 and the public website on port 5174. Press Ctrl+C to stop them. Stop any existing servers using those ports before launching another copy.

Individual commands are available:

```powershell
npm run dev:backend
npm run dev
npm run dev -w portal-web
```

The last command starts the standalone staff demo on port 5173. Both Vite applications proxy /api to http://127.0.0.1:3001. In PowerShell, npm.cmd is an alternative if script execution blocks npm.ps1.

| Page or service | URL |
|---|---|
| Storefront | http://127.0.0.1:5174/ |
| Apply | http://127.0.0.1:5174/apply |
| Staff demo | http://127.0.0.1:5174/login |
| Standalone staff demo | http://127.0.0.1:5173/login |
| HTTP health | http://127.0.0.1:3001/api/health |
| PostgreSQL health | http://127.0.0.1:3001/api/health/db |

## Registration

The public form sends POST /api/registrations with cin, nom, prenom, email and optional num_tel. It validates input, waits for the backend, disables controls while pending, and displays failures inline. VITE_REGISTRATION_ENABLED=false disables the public form.

The backend validates against SQL column limits, inserts only public.users using bound parameters, and verifies the pending demande produced by trg_ajt_demande in the same transaction. It commits before returning HTTP 201 with status PENDING. Conflicts return 409, invalid input returns 400, and database availability/permission failures return sanitized errors. Blank telephone input is stored as NULL.

The public registration flow has no browser-storage or demo fallback. The staff dashboard remains a separate browser-storage demonstration and does not display PostgreSQL registrations. Its existing demo login is described on its sign-in screen.

## Verify

```powershell
npm run typecheck
npm test
npm run build
```

Backend tests use isolated scripted database clients. Frontend registration tests simulate HTTP responses. Automated tests do not insert into the VM. Build artifacts are public-web/dist, portal-web/dist and backend/dist.

See [backend architecture and manual registration verification](backend/README.md) and [SQL snapshot findings](backend/SCHEMA.md).
