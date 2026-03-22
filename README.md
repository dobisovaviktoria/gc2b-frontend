# GC²B – Global Campus Commute Buddy

Frontend Angular application for the GC²B platform — a proof-of-concept web app enabling students to safely and sustainably commute together to campus activities via walking, cycling, public transport, and carpooling.

**Built for:** British Columbia Institute of Technology (BCIT)

**Live:** https://thankful-wave-0c40bab03.1.azurestaticapps.net
**Backend:** https://gc2b-backend-gve6bmd6hsbmb8ck.northeurope-01.azurewebsites.net

---

## Tech Stack

- **Angular 21.1.0** — standalone components, signals, OnPush change detection
- **Tailwind CSS 4.2.1**
- **@angular/google-maps 21.2.2** — map display + route directions on travel plan detail
- **@stomp/stompjs 7.3.0 + sockjs-client 1.6.1** — real-time chat over WebSocket (STOMP/SockJS)
- **@ng-icons/tabler-icons 33.1.0** — icon set
- **TypeScript ~5.9.2**
- **Prettier / ESLint / Vitest**

---

## Prerequisites

- [Node.js](https://nodejs.org/) **v22.x** (tested on v22.22.0)
- [npm](https://www.npmjs.com/) **v10+**
- Angular CLI **v21** — `npm install -g @angular/cli@21`

---

##  Version Compatibility Warning

**All `@angular/*` packages must be on the same minor version.**

A mismatch (e.g. `@angular/core@21.1.x` with `@angular/google-maps@21.2.x`) causes `NG0203: inject() called outside injection context`.

If you run `ng update`, always update all Angular packages together:

```bash
ng update @angular/core@21 @angular/cli@21
```

After updating, verify all `@angular/*` entries in `package.json` share the same minor version.

---

## Getting Started

### 1. Clone & install

```bash
git clone https://gitlab.com/kdg-ti/the-lab/teams-25-26/38_trinity-tech/gc2b-frontend.git
cd gc2b-frontend
npm install
```

### 2. Configure environment

```bash
cp src/environments/environment.example.ts src/environments/environment.ts
```

Edit `src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  googleMapsApiKey: 'YOUR_GOOGLE_MAPS_API_KEY',
};
```

> `environment.ts` is gitignored. Never commit real API keys.

### 3. Google Maps API key setup

1. [Google Cloud Console](https://console.cloud.google.com/) → Credentials → create an API key
2. Enable **Maps JavaScript API**, **Places API**, and **Directions API**
3. Paste the key into `environment.ts`

### 4. Start the backend

The backend must be running at `http://localhost:8080`. See the [backend repository](https://gitlab.com/kdg-ti/the-lab/teams-25-26/38_trinity-tech/gc2b-backend) for setup instructions. Alternatively, point `apiUrl` at the deployed backend.

### 5. Start dev server

```bash
npm start
```

Open **http://localhost:4200**

---

## Commands

| Command | Description |
|---|---|
| `npm start` | Dev server with live reload |
| `npm run build` | Production build (output in `dist/`) |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run format` | Prettier — run before every commit |

---

## Project Structure

```
src/app/
├── core/               # UserService, AdminService, auth/admin guards, StompService
├── features/
│   ├── activity/       # Activity list (filters + map view), create, detail
│   ├── travel/         # Travel plan create, detail (Google Maps route, join/leave)
│   ├── chat/           # Chat list + real-time chat (WebSocket/STOMP)
│   ├── auth/           # Login (Azure OAuth2), personal-details
│   ├── admin/          # Admin portal — activity approvals, people management
│   └── user/           # User profile
└── shared/
    ├── components/     # Header (role-based nav, notifications), Footer, Report modal
    └── pipes/          # compact-number, short-address, activity-type-label
```

---

## User Roles

| Role | Access |
|---|---|
| `STUDENT` | Browse activities, create/join travel plans, chat |
| `ADMIN` | All student access + approve/reject activities and users, manage people |
| `SUPERADMIN` | Full admin access |

New users must complete a personal details form after first login and wait for admin approval before gaining full access.

---

## Key Packages

| Package | Version | Purpose |
|---|---|---|
| `@angular/google-maps` | 21.2.2 | `<google-map>`, `<map-directions-renderer>`, `MapDirectionsService` |
| `@stomp/stompjs` | 7.3.0 | STOMP client for WebSocket real-time chat |
| `sockjs-client` | 1.6.1 | SockJS fallback transport |
| `@ng-icons/core` + `@ng-icons/tabler-icons` | 33.1.0 | Icon components |

### Adding a new icon

Icons must be registered in **two places**:

1. Import and add to `APP_ICONS` in `src/app/icons.ts`
2. Ensure `provideIcons(APP_ICONS)` is in `src/app/app.config.ts`

Browse available icons at [tabler.io/icons](https://tabler.io/icons).

---

## Configuration

### Map Center

The default map center is set in `features/activity/pages/activity-main/activity-page.component.ts`:

```ts
center: { lat: 51.2194, lng: 4.4025 }, // Antwerp
```

Replace with coordinates for your city. Find them by searching on [Google Maps](https://maps.google.com) and reading the URL.

### Address Search Restrictions

All location inputs restrict autocomplete to Belgium (`'be'`). To change the country, update `componentRestrictions: { country: 'be' }` in these four files:

- `features/activity/pages/activity-create/activity-create.component.ts`
- `features/activity/pages/activity-detail/activity-detail.component.ts`
- `features/travel/pages/travel-plan-create/travel-plan-create.component.ts`
- `features/travel/pages/travel-plan-detail/travel-plan-detail.component.ts`

---

## API

The frontend communicates with the Spring Boot backend. All requests use `withCredentials: true` for cookie-based session auth.

- **Local:** `http://localhost:8080`
- **Production:** `https://gc2b-backend-gve6bmd6hsbmb8ck.northeurope-01.azurewebsites.net`

### Authentication

Login redirects the browser to `{apiUrl}/oauth2/authorization/azure`. The backend handles the Azure OAuth2 handshake and sets a session cookie. The frontend then fetches the current user from `GET /api/user` — if the user is new, they are redirected to the personal details form before waiting for admin approval.

### REST Endpoints

| Resource | Endpoints |
|---|---|
| User | `GET /api/user` · `PUT /api/user/details` |
| Activities | `GET/POST /api/activities` · `GET/PUT/DELETE /api/activities/{id}` · `POST /api/activities/{id}/image` |
| Travel plans | `GET/POST /api/travel-plans` · `POST /api/travel-plans/{id}/join` · `POST /api/travel-plans/{id}/leave` |
| Chat | `GET /api/chats` · `GET /api/chats/{id}/messages` |
| Notifications | `GET /api/notifications` · `PUT /api/notifications/{id}/read` |
| Admin | `GET /api/admin/users` · `POST /api/admin/users/{id}/approve\|reject\|ban` · `POST /api/admin/users/import` |

### WebSocket

Connects to `{apiUrl}/ws` via SockJS using the STOMP protocol. Two subscriptions are used:

| Topic | Purpose |
|---|---|
| `/topic/chat/{id}` | Incoming messages for a chat room |
| `/user/queue/notifications` | Personal notifications for the logged-in user |

Messages are sent to `/app/chat/{id}/send`. The connection is opened when entering a chat page and closed automatically on component destruction.

---

## Deployment

The app is deployed on **Azure Static Web Apps** at https://thankful-wave-0c40bab03.1.azurestaticapps.net, pointing at the production backend.

To build for production, ensure `src/environments/environment.prod.ts` has the correct `apiUrl` and `googleMapsApiKey`, then run `npm run build`. The static web app is configured to fall back to `index.html` for all routes.

---

