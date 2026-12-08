# Movie Success Prediction App

A full-stack Next.js application for predicting movie success using machine learning. Features user authentication, email verification, password recovery, personalized dashboards, admin user management, and ML-powered movie success predictions.

## 🎬 Features

- **User Authentication** — Registration, login, email verification, password reset
- **Personalized Dashboard** — User-specific statistics, charts, and recent activity
- **Admin Dashboard** — Global statistics and unified user management (CRUD)
- **Movie Library** — CRUD operations for movies with search and filtering
- **Movie Success Prediction** — ML-powered predictions via XGBoost and Gradient Descent models
- **Prediction Comparison** — Side-by-side comparison of multiple models
- **Email Notifications** — Verification and password reset emails via SMTP

## 🛠 Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.4.3 (App Router) |
| UI | React 19.3.0, Tailwind CSS 4 |
| Database | MySQL (XAMPP) via Prisma ORM |
| Authentication | JWT-in-cookie (httpOnly), bcryptjs |
| Email | Nodemailer + SMTP |
| ML Models | XGBoost, Logistic Regression (Gradient Descent) via FastAPI |
| Language | TypeScript |

## 📁 Project Structure

```
Movie-Prediction-App-main/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── seed.ts                # Seed script (admin + demo users + movies)
│   └── migrations/            # Prisma migration history
├── src/
│   ├── app/
│   │   ├── (pages)            # Next.js App Router pages
│   │   ├── api/               # API routes (auth, movies, predictions, admin, dashboard)
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page
│   ├── components/            # React components
│   ├── lib/                   # Prisma client, auth, email, rate-limit, session, prediction
│   └── types/                 # TypeScript type definitions
├── .env                       # Environment variables (excluded from git)
├── .env.example               # Environment variable template
├── database.sql               # Legacy SQL dump (Prisma migrations are source of truth)
├── next.config.ts             # Next.js configuration
├── middleware.ts              # Authentication middleware
├── package.json               # Dependencies and scripts
└── tsconfig.json              # TypeScript configuration
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20+
- **npm** or **yarn**
- **MySQL** (XAMPP recommended) or any MySQL-compatible database
- **Python 3.9+** (only needed for ML prediction endpoints)
- **Git**

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Movie-Prediction-App-main
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/movie_app"
NEXTAUTH_SECRET="your-random-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# Email (SMTP) - optional for development; emails logged to console if unset
SMTP_HOST="smtp.ethereal.email"
SMTP_PORT="587"
SMTP_USER="your-ethereal-user"
SMTP_PASSWORD="your-ethereal-password"
EMAIL_FROM="CinePredict <noreply@cinepredict.local>"
FRONTEND_URL="http://localhost:3000"
```

### 4. Set Up the Database

**Option A: Prisma Migrations (Recommended)**

```bash
# Create the database in MySQL first, then:
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

**Option B: Import SQL via phpMyAdmin**

1. Start Apache + MySQL in XAMPP Control Panel
2. Open http://localhost/phpmyadmin
3. Create database `movie_app` (Collation: utf8mb4_unicode_ci)
4. Import `database.sql` (note: this is a legacy dump; Prisma migrations are preferred)

The seed script creates:
- **Admin:** `admin@cinepredict.local` / `admin123`
- **Demo User:** `demo@cinepredict.local` / `demo1234`
- **8 sample movies**

### 5. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. (Optional) Start ML Prediction Servers

The `/api/predict/*` routes proxy to external FastAPI servers. To enable real ML predictions:

```bash
cd C:\Users\HP\OneDrive\Documents\models\movie_success_models
pip install -r requirements.txt

# Terminal 1
python model_xgboost.py --serve        # port 8000

# Terminal 2
python model_gradient_descent.py --serve   # port 8001
```

Without these servers, prediction endpoints will return 502 errors. The `/api/predictions` route still works using the placeholder prediction logic in `src/lib/prediction.ts`.

## 📖 API Reference

### Authentication

| Endpoint | Method | Body | Description |
|----------|--------|------|-------------|
| `/api/auth/register` | POST | `{name, email, password}` | Register new user (unverified) |
| `/api/auth/login` | POST | `{email, password}` | Login (requires verified email) |
| `/api/auth/me` | GET | — | Get current user |
| `/api/auth/logout` | POST | — | Logout |
| `/api/auth/profile` | PATCH | `{name?, email?, currentPassword?, newPassword?}` | Update profile |
| `/api/auth/verify-email` | GET | `?token=xxx` | Verify email address |
| `/api/auth/resend-verification` | POST | `{email}` | Resend verification email |
| `/api/auth/forgot-password` | POST | `{email}` | Request password reset |
| `/api/auth/reset-password` | POST | `{token, password}` | Reset password |

### Movies

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/movies` | GET/POST | List or create movies |
| `/api/movies/[id]` | GET/PATCH/DELETE | Get, update, or delete a movie |

### Predictions

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/predictions` | GET/POST | List or create predictions |
| `/api/predictions/[id]` | GET/DELETE | Get or delete a prediction |

### Dashboard & Admin

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/dashboard` | GET | User dashboard statistics |
| `/api/admin/stats` | GET | Admin global statistics |
| `/api/admin/users` | GET/POST | List or create users (admin) |
| `/api/admin/users/[id]` | GET/PATCH/DELETE | Get, update, or delete user (admin) |

### ML Prediction (requires FastAPI servers)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/predict/xgboost` | POST | XGBoost prediction |
| `/api/predict/gradient-descent` | POST | Gradient Descent prediction |
| `/api/predict/compare` | POST | Compare both models |
| `/api/models/health/xgboost` | GET | XGBoost server health |
| `/api/models/health/gradient-descent` | GET | Gradient Descent server health |

## 🧪 Testing

### Manual Testing

1. **Registration:** Go to `/auth/register`, create an account, check email for verification link
2. **Login:** Go to `/auth/login`, sign in with verified credentials
3. **Dashboard:** Visit `/dashboard` to see your personalized stats
4. **Movie CRUD:** Visit `/movies` to add, view, edit, and delete movies
5. **Prediction:** Visit `/predict` to run a movie success prediction
6. **Admin:** Log in as `admin@cinepredict.local` / `admin123`, visit `/admin`

### Production Build

```bash
npm run build
npm run start
```

### Linting

```bash
npm run lint
```

## 📊 Database Schema

The application uses Prisma ORM with MySQL. Key models:

- **User** — id, name, email, passwordHash, role, isActive, emailVerified, emailVerifiedAt
- **Movie** — id, userId, title, description, genre, budget, duration, releaseDate, language, country, rating, cast, director, productionCompany, actorScore, actualRevenue
- **Prediction** — id, userId, movieId, modelId, result, probability, successScore, confidence, factors, predictedAt, inputSnapshot
- **MLModel** — id, name, version, algorithm, evaluationScore, status, createdAt
- **VerificationToken** — id, userId, tokenHash, expiresAt, usedAt, createdAt
- **PasswordResetToken** — id, userId, tokenHash, expiresAt, usedAt, createdAt

Run `npx prisma studio` to browse the database visually.

## 🔐 Security

- Passwords hashed with bcryptjs (10 rounds)
- Auth stored in httpOnly, secure cookie
- Email verification required before login
- Password reset tokens are single-use with 1-hour expiry
- Rate limiting on auth endpoints
- Admin routes protected by role-based access control
- Self-deletion and self-demotion prevention

## ⚠️ Known Limitations

1. **ML Prediction Servers** — The `/api/predict/*` endpoints require external FastAPI servers running on ports 8000 and 8001. Without them, these routes return 502 errors. The `/api/predictions` route still works with placeholder logic.

2. **Next.js Security Advisory** — Next.js 16.4.3 has a known security vulnerability. Run `next upgrade --agent=security` to update.

3. **In-Memory Rate Limiting** — Rate limiting uses an in-memory store, which doesn't scale across multiple server instances.

4. **No Automated Tests** — No test framework is currently configured.

## 📄 License

MIT

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -am 'Add feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request
