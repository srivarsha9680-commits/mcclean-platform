# McClean — Cleaning Marketplace Platform

A production-ready full-stack cleaning marketplace connecting customers with trusted, insured professional cleaners.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | PostgreSQL 16 |
| Real-time | Socket.io |
| Reverse Proxy | Nginx |
| Deployment | Docker + Docker Compose |

## Features

### For Customers
- ⚡ Book in 30 seconds — find and book cleaners instantly
- 📅 Auto-scheduling — recurring bookings
- 📍 Real-time tracking — cleaner location via socket
- 📷 Photo verification — before & after photos per booking
- 💬 In-app messaging — direct chat with cleaners
- 🌐 Multi-language profile support

### For Cleaners
- 🗓️ Flexible work — accept/decline jobs, set availability
- 💰 Competitive pay — set your own rates
- 🤖 Smart job matching — filter by area & service
- 🛡️ Insurance verification badge
- ⭐ Reputation system — ratings & verified reviews
- 📊 Earnings dashboard

### Services Supported
Home Cleaning · Office Cleaning · Airbnb Turnover · Deep Cleaning · Move In/Out

---

## Quick Deployment on OVH VPS

### Requirements
- OVH VPS (Ubuntu 22.04 recommended, min 2GB RAM)
- Domain name pointed to your VPS IP (for SSL)

### Step 1 — Upload code to server

```bash
# From your local machine
scp -r mcclean/ root@YOUR_VPS_IP:/opt/mcclean
ssh root@YOUR_VPS_IP
cd /opt/mcclean
```

### Step 2 — Configure environment

```bash
cp .env.example .env
nano .env
```

Required values to set:
```env
POSTGRES_PASSWORD=your_strong_password_here
JWT_SECRET=your_64_char_random_secret_here
FRONTEND_URL=https://your-domain.com
```

Generate a JWT secret:
```bash
openssl rand -hex 32
```

### Step 3 — Deploy

```bash
chmod +x scripts/deploy.sh
bash scripts/deploy.sh
```

This will:
1. Install Docker if not present
2. Build all containers
3. Start PostgreSQL, backend, frontend, and Nginx
4. Run database migrations

### Step 4 — Set up SSL (HTTPS)

Point your domain's A record to your VPS IP first, then:

```bash
bash scripts/setup-ssl.sh your-domain.com your@email.com
```

---

## Development (Local)

### Prerequisites
- Node.js 20+
- PostgreSQL 14+ running locally

### Backend setup

```bash
cd backend
npm install
cp .env.example .env.local
# Edit .env.local with your local DB credentials
npm run migrate
npm run dev
```

### Frontend setup

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`

---

## Project Structure

```
mcclean/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── index.js          # PostgreSQL pool
│   │   │   ├── schema.sql        # Full DB schema
│   │   │   └── migrate.js        # Migration runner
│   │   ├── middleware/
│   │   │   └── auth.js           # JWT authentication
│   │   ├── routes/
│   │   │   ├── auth.js           # Register/login/profile
│   │   │   ├── bookings.js       # Booking CRUD + status
│   │   │   ├── cleaners.js       # Search + profiles
│   │   │   ├── messages.js       # Conversations + messages
│   │   │   ├── reviews.js        # Rating system
│   │   │   ├── uploads.js        # Photo uploads
│   │   │   └── notifications.js  # Notification center
│   │   └── index.js              # Express server + Socket.io
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   │   ├── AuthContext.jsx   # Auth state + JWT
│   │   │   └── SocketContext.jsx # Real-time connection
│   │   ├── pages/
│   │   │   ├── Landing.jsx       # Marketing homepage
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── CustomerDashboard.jsx
│   │   │   ├── CleanerDashboard.jsx
│   │   │   ├── SearchCleaners.jsx
│   │   │   ├── CleanerProfile.jsx
│   │   │   ├── BookingFlow.jsx   # 3-step booking wizard
│   │   │   ├── BookingDetail.jsx # Status + photos + review
│   │   │   ├── Messages.jsx      # Real-time chat
│   │   │   └── Profile.jsx       # Settings
│   │   └── components/
│   ├── Dockerfile
│   └── package.json
│
├── nginx/
│   └── nginx.conf               # Reverse proxy config
├── scripts/
│   ├── deploy.sh                # One-command deployment
│   └── setup-ssl.sh             # Let's Encrypt SSL
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |
| PUT | /api/auth/me | Update profile |
| GET | /api/cleaners/search | Search cleaners |
| GET | /api/cleaners/:id | Cleaner profile |
| GET | /api/cleaners/services/all | All service types |
| POST | /api/bookings | Create booking |
| GET | /api/bookings | List my bookings |
| GET | /api/bookings/:id | Booking details |
| PATCH | /api/bookings/:id/status | Update status |
| PATCH | /api/bookings/:id/location | Update location |
| GET | /api/messages/conversations | My conversations |
| GET | /api/messages/conversations/:id | Get messages |
| POST | /api/messages/conversations/:id/messages | Send message |
| POST | /api/reviews | Submit review |
| POST | /api/uploads/avatar | Upload avatar |
| POST | /api/uploads/booking/:id/:type | Upload booking photo |
| GET | /api/notifications | My notifications |

## Socket Events

| Event | Direction | Description |
|---|---|---|
| `join_conversation` | Client → Server | Subscribe to chat room |
| `send_message` | Client → Server | Send chat message |
| `new_message` | Server → Client | Receive chat message |
| `update_location` | Client → Server | Cleaner GPS update |
| `cleaner_location` | Server → Client | Location broadcast to customer |
| `notification` | Server → Client | Real-time notification |

---

## Useful Commands

```bash
# View logs
docker compose logs -f

# Restart backend only
docker compose restart backend

# Run DB migrations
docker compose run --rm migrate

# Access PostgreSQL
docker compose exec postgres psql -U mcclean_user mcclean

# Backup database
docker compose exec postgres pg_dump -U mcclean_user mcclean > backup.sql

# Restore database
docker compose exec -T postgres psql -U mcclean_user mcclean < backup.sql

# Update and redeploy
git pull
docker compose build backend frontend
docker compose up -d
```

---

## Security Notes

- All passwords hashed with bcrypt (12 rounds)
- JWT tokens expire after 7 days
- Rate limiting on all API and auth endpoints
- Helmet.js for HTTP security headers
- File upload validation (type + 10MB max)
- Row-level authorization on all data queries
- Input validation via express-validator

---

Built with ❤️ — McClean Platform v1.0
