# GC²B – Global Campus Commute Buddy

Frontend Angular application for the GC²B platform — a proof-of-concept web app enabling students to safely and sustainably commute together to campus activities via walking, cycling, public transport, and carpooling.

**Built for:** British Columbia Institute of Technology (BCIT)

---

## Tech Stack

- **Angular 21.2.4** — standalone components, signals, OnPush change detection
- **Tailwind CSS 4.2.1**
- **@angular/google-maps 21.2.1** — map display + route directions on travel plan detail
- **@stomp/stompjs 7.3.0 + sockjs-client 1.6.1** — real-time chat over WebSocket (STOMP/SockJS)
- **@ng-icons/tabler-icons 33.1.0** — icon set
- **TypeScript 5.9.3**
- **Prettier / ESLint**

---

## Prerequisites

- [Node.js](https://nodejs.org/) **v22.x** (tested on v22.22.0)
- [npm](https://www.npmjs.com/) **v10+**
- Angular CLI **v21.2.x** — `npm install -g @angular/cli@21.2`

---

## ⚠️ Version Compatibility Warning

**All `@angular/*` packages must be on the same minor version.**

A mismatch (e.g. `@angular/core@21.1.x` with `@angular/google-maps@21.2.x`) can causes Angular DI error:

- `NG0203: inject() called outside injection context`

If you run `ng update`, always update all Angular packages together:

```bash
ng update @angular/core@21.2 @angular/cli@21.2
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

> A Google account is required to create an API key.

1. [Google Cloud Console](https://console.cloud.google.com/) → Credentials → create an API key
2. Paste the key into `environment.ts` as `googleMapsApiKey`

### 4. Start the backend

The backend must be running at `http://localhost:8080` before you can log in.
See the backend README.md for instructions on how to run it.

### 5. Start dev server

```bash
npm start
```

Open **http://localhost:4200**

---

## Key Packages

| Package                                     | Version | Purpose                                                             |
| ------------------------------------------- | ------- | ------------------------------------------------------------------- |
| `@angular/google-maps`                      | 21.2.1  | `<google-map>`, `<map-directions-renderer>`, `MapDirectionsService` |
| `@stomp/stompjs`                            | 7.3.0   | STOMP client for WebSocket real-time chat                           |
| `sockjs-client`                             | 1.6.1   | SockJS fallback transport                                           |
| `@types/sockjs-client`                      | —       | TypeScript types for sockjs-client                                  |
| `@ng-icons/core` + `@ng-icons/tabler-icons` | 33.1.0  | Icon components                                                     |

### Adding a new icon

Icons must be registered in **two places**:

**`src/app/icons.ts`**

```ts
import { tablerYourIcon } from '@ng-icons/tabler-icons';

export const APP_ICONS = {
  tablerYourIcon,
  // ...
};
```

**`src/app/app.config.ts`**

```ts
provideIcons(APP_ICONS);
```

---

## Commands

| Command          | Description                      |
| ---------------- | -------------------------------- |
| `npm start`      | Dev server with live reload      |
| `npm run build`  | Production build                 |
| `npm run lint`   | ESLint                           |
| `npm run format` | Prettier — run before committing |

---

## Project Structure

```
src/app/
├── core/               # UserService, AdminService, auth/admin guards
├── features/
│   ├── activity/       # Activity list (with filters), create, detail
│   ├── travel/         # Travel plan create, detail (Google Maps route)
│   ├── chat/           # Chat list + real-time chat detail (WebSocket/STOMP)
│   ├── auth/           # Login, personal-details
│   ├── admin/          # Admin portal — activity dashboard, people management
│   └── user/           # User profile
├── shared/
│   ├── components/     # Header (with role-based nav), Footer
│   └── pipes/          # ActivityTypeLabelPipe
└── environments/       # environment.ts (gitignored), environment.example.ts
```

---

## Configuration

### Map Center

The default map center is set in `src/app/features/activity/pages/activity-main/activity-page.component.ts`:

```ts
readonly mapOptions: google.maps.MapOptions = {
  center: { lat: 51.2194, lng: 4.4025 }, // Antwerp
  zoom: 15,
};
```

To change the default location, replace `lat` and `lng` with the coordinates of your city.
You can find coordinates by searching your city on [Google Maps](https://maps.google.com) and copying them from the URL.

### Address Search Restrictions

All location inputs restrict autocomplete suggestions to Belgium via `componentRestrictions: { country: 'be' }`. To change the country, replace `'be'` with the desired [ISO 3166-1 alpha-2 country code](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2) (e.g. `'nl'` for Netherlands, `'de'` for Germany, `'ca'` for Canada) in all four Autocomplete instances:

- `features/activity/pages/activity-create/activity-create.component.ts`
- `features/activity/pages/activity-detail/activity-detail.component.ts`
- `features/travel/pages/travel-plan-create/travel-plan-create.component.ts`
- `features/travel/pages/travel-plan-detail/travel-plan-detail.component.ts`

---

## Notes

- Run `npm run format` and `npm run lint` before every commit.
- The Google Maps script is loaded dynamically at app init via `provideAppInitializer` using the key from `environment.ts`.
- WebSocket connects to `http://localhost:8080/ws` via SockJS on chat pages and disconnects automatically on component destruction.
