# 🏢 Conference Room Booking System

A production-ready web application for managing conference room reservations with an admin approval workflow, real-time availability calendar, Google Calendar integration, and email notifications.

**Live calendar is fully public — anyone can view availability and submit requests. Only the admin can approve or reject bookings.**

---

## ✨ Features

| Feature | Details |
|---|---|
| **Public Calendar** | Anyone can view confirmed & pending slots — no login needed |
| **Booking Form** | Name, Designation, Phone, Organisation, Date, Time, Purpose |
| **Conflict Detection** | Server-side time-overlap check on every submission |
| **Admin Dashboard** | Protected login → Approve / Reject / Edit / Delete |
| **Email Notifications** | On submission, approval, and rejection |
| **Google Calendar Sync** | Event created automatically on approval; deleted on rejection |
| **JWT Auth** | Secure admin sessions with 8-hour expiry |
| **Rate Limiting** | Prevents booking form spam (15 req / 15 min per IP) |

---

## 📁 Project Structure

```
conference-room/
├── frontend/               # GitHub Pages static site
│   ├── index.html          # Public booking portal (calendar + form)
│   ├── admin/
│   │   ├── login.html      # Admin login
│   │   └── dashboard.html  # Admin dashboard (approve / reject / edit)
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── config.js       # ← Set your backend URL here for production
│       ├── api.js          # Shared API client
│       ├── calendar.js     # Public calendar rendering
│       ├── booking.js      # Booking form submission
│       └── dashboard.js    # Admin dashboard logic
│
└── backend/                # Node.js + Express API
    ├── server.js
    ├── package.json
    ├── .env.example        # Copy to .env and fill in your values
    ├── config/
    │   ├── Booking.js      # Mongoose model
    │   ├── mailer.js       # Nodemailer wrapper
    │   └── googleCalendar.js
    ├── middleware/
    │   └── auth.js         # JWT middleware
    ├── routes/
    │   ├── auth.js         # POST /api/auth/login
    │   ├── bookings.js     # POST /api/bookings, GET /api/availability
    │   └── admin.js        # Admin CRUD (protected)
    └── scripts/
        └── seed.js         # Password hash generator
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- A free [MongoDB Atlas](https://cloud.mongodb.com) cluster (or local MongoDB)

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/conference-room.git
cd conference-room
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` — the minimum required fields:

```env
MONGODB_URI=mongodb+srv://...   # your Atlas connection string
JWT_SECRET=some_long_random_string
ADMIN_EMAIL=admin@yourorg.com
ADMIN_PASSWORD_HASH=...          # see step 3
```

### 3. Generate the admin password hash

```bash
node scripts/seed.js yourpassword
```

Copy the printed hash into `.env` as `ADMIN_PASSWORD_HASH`.

### 4. Start the backend

```bash
npm run dev      # uses nodemon for auto-reload
# or
npm start
```

The API runs on `http://localhost:3001`.

### 5. Open the frontend

No build step needed — just open `frontend/index.html` in your browser.
Or use a simple local server:

```bash
npx serve frontend
```

---

## ☁️ Deployment

### Backend → Render (free tier)

1. Push your repo to GitHub
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repo → select the `backend/` folder as root
4. Build command: `npm install`
5. Start command: `npm start`
6. Add all your `.env` values as **Environment Variables** in Render's dashboard
7. Copy your Render URL (e.g. `https://conference-room-api.onrender.com`)

### Frontend → GitHub Pages

1. Go to your GitHub repo → **Settings → Pages**
2. Source: **Deploy from branch → `main` → `/frontend` folder**
3. Your public URL will be `https://YOUR_USERNAME.github.io/conference-room`

### Connect frontend to backend

Edit `frontend/js/config.js`:

```js
window.APP_CONFIG = {
  apiBase: 'https://conference-room-api.onrender.com/api', // ← your Render URL
};
```

Commit and push — GitHub Pages will update automatically.

Also update `FRONTEND_URL` in your Render env vars:

```env
FRONTEND_URL=https://YOUR_USERNAME.github.io/conference-room
```

---

## 📧 Email Setup (optional but recommended)

### Gmail (easiest)
1. Enable 2FA on your Google account
2. Go to **Google Account → Security → App Passwords**
3. Generate a password for "Mail"
4. Set in `.env`:

```env
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=you@gmail.com
MAIL_PASS=your_16_char_app_password
```

### Other providers
Any SMTP provider works (SendGrid, Mailgun, Brevo, etc.). Use their SMTP credentials.

If `MAIL_HOST` is not set, emails are silently skipped (no crash).

---

## 📅 Google Calendar Setup (optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → enable **Google Calendar API**
3. Go to **IAM & Admin → Service Accounts** → Create a service account
4. Download the JSON key file
5. Open [Google Calendar](https://calendar.google.com) → share your calendar with the service account email (`...@...iam.gserviceaccount.com`) — grant **"Make changes to events"**
6. Add to `.env`:

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=my-service@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----\n"
GOOGLE_CALENDAR_ID=primary   # or a specific calendar ID
CALENDAR_TIMEZONE=America/New_York
```

> **Note:** In the private key, actual newlines must be `\n` literal strings in `.env`.

If Google Calendar is not configured, approvals still work — the calendar step is skipped silently.

---

## 🔌 API Reference

### Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/availability` | Returns approved + pending slots (no personal info) |
| `POST` | `/api/bookings` | Submit a booking request |

### Admin Endpoints (require `Authorization: Bearer <token>`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Admin login → returns JWT |
| `GET` | `/api/admin/bookings` | List all bookings (full details) |
| `PUT` | `/api/admin/bookings/:id/approve` | Approve + create calendar event |
| `PUT` | `/api/admin/bookings/:id/reject` | Reject + delete calendar event |
| `PUT` | `/api/admin/bookings/:id` | Edit booking details |
| `DELETE` | `/api/admin/bookings/:id` | Delete booking |

---

## 🔒 Security Notes

- Admin credentials are never stored in the database — they live in `.env`
- Passwords are stored as bcrypt hashes (cost factor 12)
- JWTs expire after 8 hours
- Rate limiting blocks abuse of the public booking form
- The public `/api/availability` endpoint exposes **only** `date`, `start`, `end`, `status`, and `org` — no personal information
- CORS is restricted to `FRONTEND_URL`

---

## 🎨 Customisation

| What to change | Where |
|---|---|
| Room name / branding | `frontend/index.html` and `frontend/admin/*.html` — update `<title>` and `.brand-name` |
| Colours | `frontend/css/style.css` — CSS custom properties at the top |
| Buffer time between bookings | Add to conflict check in `backend/routes/bookings.js` |
| Multiple admins | Extend `backend/routes/auth.js` to query a `admins` MongoDB collection |
| WhatsApp notifications | Add Twilio or WhatsApp Business API call inside the approve route |

---

## 📄 License

MIT — free to use and modify.
