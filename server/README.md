# Restofit Backend

Express.js + SQLite backend for Restofit food delivery.

## Setup

```bash
cd server
npm install
cp .env.example .env  # edit with your SMTP credentials
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3001) |
| `JWT_SECRET` | JWT signing secret |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | From address for emails |

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Login with email/password

### Guest Order (no auth needed)
- `POST /api/orders/guest` — Place order, auto-create account, send email

### Orders (auth required)
- `GET /api/orders` — List user's orders
- `GET /api/orders/:id` — Order detail

### Restaurants
- `GET /api/restaurants` — List all restaurants
- `GET /api/restaurants/:id` — Restaurant detail with menu

### Profile (auth required)
- `GET /api/me` — Get profile
- `PUT /api/me` — Update profile/password

### Admin
- `PATCH /api/admin/orders/:id/status` — Update order status
