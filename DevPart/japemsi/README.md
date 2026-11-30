# JAPEMSI

A browser-only demo of the EMSI Japanese Culture Club's storefront and application review workflow.

## Run locally

With Node.js 22.12+, 24.x, or 26+, open a terminal in this folder:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5174. In Windows PowerShell, use npm.cmd if npm.ps1 is blocked.

| Page | Path |
|---|---|
| Storefront | / |
| Application form | /apply |
| Staff login | /login |
| Review dashboard | /admin/applications |

Submit sample details on the Apply page, then sign in as `staff` with password `japemsi-demo` to accept or reject the application. Applications and decisions persist in browser storage on this origin. The staff sign-in is a UI demo. Use sample data and complete the workflow in the same browser profile.

```sh
npm test
npm run build
```

Vite writes the combined site to public-web/dist. A static host needs an SPA fallback for direct visits to the routes above.
