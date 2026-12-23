# TicketDrop

TicketDrop is a React/Vite event storefront backed by an Express API and MongoDB. Its demo events, seat inventory, accounts, bookings, and managed events are stored in MongoDB. Poster photos are bundled locally under `frontend/public/assets/posters`, so event cards do not depend on an image service at runtime.

## Local development

Use Node.js 20+ and an Atlas cluster that supports transactions. Copy `.env.example` to `backend/.env`, replace the MongoDB placeholder with your private connection string, and then run:

```powershell
npm run install:all
npm run dev
```

The UI runs at `http://localhost:5173` and the API at `http://localhost:4000`. On a development database, the first run seeds six fictional Hyderabad events, their seats, and the three local demo roles. Seeding does not run in production and does not reset an existing database. New sign-ups are persisted as buyer accounts with bcrypt password hashes. Organizers can be assigned by an admin.

## Development demo accounts

The quick sign-in buttons use these non-production accounts. They share the password `TicketDrop123!`.

| Role | Email |
| --- | --- |
| Buyer | `buyer@ticketdrop.demo` |
| Organizer | `organizer@ticketdrop.demo` |
| Admin | `admin@ticketdrop.demo` |

Never use these credentials in deployment.

## Role workflows

- **Buyer:** discover and filter events, select available numbered seats, hold them for five minutes, enter ticket-holder details, confirm the simulated booking, view booking history, and download the booking QR.
- **Organizer:** create events (sent for admin review), edit the venue, city, date, description, category, duration, tier prices and capacity, view actual booking totals, and download attendee CSV files for owned events.
- **Admin:** review all events, publish pending events, cancel published events, edit any event, view sales totals, and change registered users between buyer, organizer, and admin roles. Role changes and event edits are audit logged.

Capacity reductions are rejected if they would remove booked or actively locked seats. Existing ticket-category names stay fixed after creation so issued tickets remain tied to the same category.

## API

JSON endpoints return `{ success, data, meta, error }`.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/register`, `/api/v1/auth/login` | Public, rate limited |
| GET | `/api/v1/auth/me` | Signed in |
| GET, PATCH | `/api/v1/auth/users`, `/api/v1/auth/users/:id/role` | Admin |
| GET | `/api/v1/events` | Public; supports search, city, genre, sort and paging |
| GET | `/api/v1/events/:id`, `/api/v1/events/:id/seats` | Public |
| GET | `/api/v1/events/manage` | Organizer's own events or all events for admin |
| POST | `/api/v1/events` | Organizer/admin; creates seats with the event |
| PATCH | `/api/v1/events/:id` | Owner organizer or admin |
| POST | `/api/v1/events/:id/locks` | Signed in; `{ "seatIds": ["..."] }` |
| DELETE | `/api/v1/locks/:seatId` | Lock owner |
| POST | `/api/v1/events/:id/bookings` | Signed in; confirms owned, unexpired locks |
| GET | `/api/v1/bookings`, `/api/v1/bookings/:id` | Booking owner |
| GET | `/api/v1/bookings/:id/ticket.png` | Booking owner |
| GET | `/api/v1/events/:id/manifest.csv` | Event organizer/admin |
| GET | `/api/v1/health` | Public |

## Deployment configuration

Keep `backend/.env` private. Configure these values in the API service:

- `MONGODB_URI`: deployment database connection string. Add the deployment host's outbound IP to Atlas network access.
- `NODE_ENV=production`.
- `JWT_SECRET`: random value of at least 32 characters. Generate one with `node -p "require('node:crypto').randomBytes(48).toString('base64url')"`.
- `FRONTEND_ORIGIN`: public frontend origin, such as `https://tickets.example.com`.
- `PORT`: optional; defaults to `4000`.

Build the frontend with `VITE_API_URL` set to the public API base URL ending in `/api/v1`, then publish `frontend/dist` on a static host configured to rewrite application routes to `index.html`:

```powershell
$env:VITE_API_URL = 'https://api.example.com/api/v1'
npm --prefix frontend run build
```

Before launching the API, create the first production admin through the one-time CLI command. Set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`, and `BOOTSTRAP_ADMIN_PASSWORD` (at least 12 characters) in the API environment, then run `npm --prefix backend run admin:create`. It refuses to change the role of an existing account. Remove the bootstrap values after the command completes. There is no public admin-registration endpoint.

Run `npm run build` to syntax-check the API and build the frontend. MongoDB Atlas transactions are required for booking and inventory writes.

## Demo photo credits

Bundled poster photos and photographers are listed in [SOURCES.md](frontend/public/assets/posters/SOURCES.md). The images use the Unsplash License.

## Project layout

```text
backend/src/server.js             Express startup and database connection
backend/src/models/               MongoDB schemas and indexes
backend/src/controllers/          Auth, event and booking handlers
backend/src/routes/               HTTP route and role wiring
backend/src/services/             Atomic seat locks and booking flow
backend/scripts/create-admin.js   One-time private production admin setup
frontend/src/ui.js                Discovery, seat selection, login and ticket views
frontend/src/checkout.js          Buyer details, reservation timer and confirmation
frontend/src/management.jsx       Organizer and admin workspaces
frontend/public/assets/posters/   Local event photography and credits
```
