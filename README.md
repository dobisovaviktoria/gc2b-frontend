# GC²B – Global Campus Commute Buddy

Frontend Angular application for the GC²B platform — a proof-of-concept web app enabling students to safely and sustainably commute together to campus activities via walking, cycling, public transport, and carpooling.

**Built for:** British Columbia Institute of Technology (BCIT)

---

## Tech Stack

- **Angular 21** — standalone components, signals, OnPush change detection
- **Tailwind CSS 4** — utility-first styling with custom `bcit-navy` color
- **@angular/google-maps** — map display + route directions on travel plan detail
- **@stomp/stompjs + sockjs-client** — real-time chat over WebSocket (STOMP/SockJS)
- **@ng-icons/tabler-icons** — icon set
- **Prettier / ESLint**

---

## Prerequisites

- [Node.js](https://nodejs.org/) v22+
- [npm](https://www.npmjs.com/) v10+
- Angular CLI v21+ — `npm install -g @angular/cli`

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

| Package                                     | Purpose                                                             |
| ------------------------------------------- | ------------------------------------------------------------------- |
| `@angular/google-maps`                      | `<google-map>`, `<map-directions-renderer>`, `MapDirectionsService` |
| `@stomp/stompjs`                            | STOMP client for WebSocket real-time chat                           |
| `sockjs-client`                             | SockJS fallback transport (required for campus/corporate proxies)   |
| `@types/sockjs-client`                      | TypeScript types for sockjs-client                                  |
| `@ng-icons/core` + `@ng-icons/tabler-icons` | Icon components                                                     |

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
├── core/               # UserService, auth guards
├── features/
│   ├── activity/       # Activity list, create, detail
│   ├── travel/         # Travel plan list, create, detail (Google Maps route)
│   ├── chat/           # Chat list + real-time chat detail (WebSocket/STOMP)
│   ├── auth/           # Login, personal-details
│   └── user/           # User profile
├── shared/
│   ├── components/     # Header, Footer
│   └── pipes/          # ShortAddressPipe
└── environments/       # environment.ts (gitignored), environment.example.ts
```

---

## Notes

- Run `npm run format` and `npm run lint` before every commit.
- The Google Maps script is loaded dynamically at app init via `provideAppInitializer` using the key from `environment.ts`.
- WebSocket connects to `http://localhost:8080/ws` via SockJS on chat pages and disconnects automatically on component destruction.
