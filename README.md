 Madrasa frontend

React, TypeScript, Vite, and React Router application for admin, teacher, parent, and committee workflows. Backend API lives in the NestJS repository and uses `/api/v2` by default.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Local development

```bash
npm ci
npm run dev
```

Vite serves the app at `http://localhost:1234` by default. Set `VITE_API_ORIGIN` to the backend origin when it does not run at `http://localhost:3000`. Set `VITE_API_BASE_PATH` only when API is mounted somewhere other than `/api/v2`.

Create `.env.local` for local overrides:

```dotenv
VITE_API_ORIGIN=http://localhost:3000
VITE_API_BASE_PATH=/api/v2
```

Vite embeds `VITE_*` values in browser assets. Never put secrets or private credentials in these variables.

## Scripts

- `npm run dev` — start Vite development server
- `npm run build` — type-check and create production assets in `dist/`
- `npm run preview` — preview production assets locally
- `npm run lint` — run ESLint

## Backend integration

Frontend API modules live in `lib/`; authenticated session and tenant state live in `store/`. API origin and base path must match backend CORS configuration and deployment routing. The backend repository contains API and database setup instructions.

## Credits

Navigation uses Solar icons by 480 Design. [Third-party notices](public/third-party-notices.txt)
