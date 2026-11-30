# SchoolMind — AI-Powered School Intelligence Platform

> **A production-grade, full-stack school intelligence platform** built with Next.js 16 App Router, xAI Grok, Neon PostgreSQL, Prisma 6, Tailwind CSS v4, and TypeScript ML modules.

---

## ✨ Features

| Module | Description |
|--------|-------------|
| 🏠 **School Intelligence Dashboard** | Live aggregated stats, academic trend charts, facility health |
| 📊 **School Data Center** | Students, teachers, classes, academics, facilities — with sort/filter/CSV export |
| 🤖 **AI School Assistant** | Conversational Grok-powered Q&A with tool-calling, role-scoped analytics |
| 📈 **Predictive Analytics** | In-browser Linear Regression forecasting, Z-score anomaly detection |
| 🧩 **K-Means Clustering** | Ethical student segmentation with Silhouette Score |
| 📚 **RAG Knowledge Base** | Document indexing, semantic search, Grok-grounded Q&A with citations |
| 💡 **AI Insight Center** | Human-in-the-loop AI-generated insights with approve/dismiss workflow |
| 📄 **Report Studio** | Real PDF (jsPDF + autoTable) and Excel (XLSX) export |
| 🔐 **Role-Based Access Control** | 6 roles: SUPER_ADMIN, SCHOOL_PRINCIPAL, TEACHER, ADMIN_STAFF, STUDENT, PARENT |
| 🛡️ **Security Proxy** | Auth gate, CSP headers, role-aware route protection (Next.js 16 `proxy.ts`) |
| 📋 **Audit Trail** | Tamper-evident audit log viewer |

---

## 🏗️ Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | **Next.js 16** (App Router, Turbopack) |
| Language | **TypeScript 5** |
| Database | **Neon PostgreSQL** + pgvector |
| ORM | **Prisma 6.19** |
| LLM | **xAI Grok** (`grok-beta`) — exclusively |
| Styling | **Tailwind CSS v4** |
| Charts | **Chart.js 4** |
| Auth | HMAC-SHA256 signed cookie sessions |
| Hosting | **Vercel** (serverless) |

---

## 🚀 Quick Start

### Prerequisites

- Node.js ≥ 20
- A [Neon PostgreSQL](https://neon.tech) database (free tier works)
- An [xAI API key](https://console.x.ai) (for Grok AI features)

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/schoolmind.git
cd schoolmind
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/schoolmind?sslmode=require"

# xAI Grok (required for AI features)
XAI_API_KEY="xai-..."

# Session security (generate a 32+ character random string)
AUTH_SECRET="replace_with_a_very_long_random_secret_key_minimum_32_chars"

# App URL (set to production URL on Vercel)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Set Up Database

```bash
# Generate Prisma client
npx prisma generate

# Push schema to Neon
npx prisma db push

# Seed demo data (8 users, students, teachers, facilities, etc.)
npx prisma db seed
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔑 Demo Credentials

After running `prisma db seed`, the following accounts are available:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@nusantara.sch.id` | `Admin@123` |
| Kepala Sekolah | `principal@nusantara.sch.id` | `Principal@123` |
| Guru | `teacher1@nusantara.sch.id` | `Teacher@123` |
| Guru | `teacher2@nusantara.sch.id` | `Teacher@123` |
| Tata Usaha | `staff@nusantara.sch.id` | `Staff@123` |
| Siswa | `siswa1@nusantara.sch.id` | `Siswa@123` |
| Orang Tua | `ortu1@nusantara.sch.id` | `Ortu@123` |

> **Note**: If Neon DB is not configured, the login page falls back to demo mode — just click any "Quick Login" button on the login page.

---

## 🌐 Deploy to Vercel

### 1. Push to GitHub

```bash
git push origin main
```

### 2. Import on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Add these **Environment Variables** in the Vercel dashboard:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your Neon PostgreSQL connection string |
| `XAI_API_KEY` | Your xAI API key |
| `AUTH_SECRET` | A 32+ char random secret |
| `NEXT_PUBLIC_APP_URL` | Your Vercel URL (e.g. `https://schoolmind.vercel.app`) |

4. Click **Deploy**

### 3. Post-deployment: Run Migrations

After first deploy, run from your local machine:

```bash
DATABASE_URL="your_neon_url" npx prisma db push
DATABASE_URL="your_neon_url" npx prisma db seed
```

---

## 📁 Project Structure

```
schoolmind/
├── app/
│   ├── (auth)/              # Login, forgot-password
│   ├── (dashboard)/         # All dashboard pages
│   │   ├── page.tsx         # School Intelligence Dashboard (live data)
│   │   ├── assistant/       # AI Chat
│   │   ├── analytics/       # Predictive ML, Anomaly Detection
│   │   ├── data-center/     # Students, Teachers, Classes, Academics, Facilities
│   │   ├── insights/        # AI Insight Center
│   │   ├── knowledge/       # RAG Knowledge Base
│   │   ├── reports/         # Report Studio
│   │   └── settings/        # Users, Audit Trail
│   └── api/v1/              # REST API endpoints
│       ├── auth/            # Login, Logout, Me
│       ├── students/        # Students CRUD
│       ├── teachers/        # Teachers
│       ├── academics/       # Academic records
│       ├── facilities/      # Facilities
│       ├── facility-reports/# Facility reports
│       ├── analytics/       # Dashboard aggregations
│       ├── assistant/       # AI chat pipeline
│       ├── knowledge/       # RAG indexing & search
│       └── ml/              # Forecast, Anomalies, Clustering
├── components/
│   ├── ui/                  # Card, Button, Badge, Input
│   ├── layout/              # Sidebar, Topbar
│   └── dashboard/           # MetricCard, Charts, AI Banners
├── lib/
│   ├── ai/                  # Grok client, prompt templates, tool registry
│   ├── auth/                # Session, RBAC, password
│   ├── data/                # Mock school data (demo fallback)
│   ├── ml/                  # Forecasting, anomaly detection, clustering
│   └── rag/                 # Knowledge store, chunking, search
├── prisma/
│   ├── schema.prisma        # Full 22-entity schema with pgvector
│   └── seed.ts              # Demo data seeder
├── types/
│   ├── ai.ts                # AI message types, analytics tools
│   └── rbac.ts              # Roles, permissions, session user
├── proxy.ts                 # Next.js 16 security proxy (auth gate + headers)
├── next.config.ts           # Turbopack, security headers, image domains
└── vercel.json              # Deployment configuration
```

---

## 🔒 Security Architecture

- **Authentication**: HMAC-SHA256 signed session cookies (httpOnly, secure, sameSite=lax)
- **Authorization**: Role-based access control at proxy layer + API route level + resource level
- **AI Security**: No LLM-generated SQL — all analytics via typed tool registry
- **CSP**: Content-Security-Policy headers block XSS and clickjacking
- **Privacy**: No PII passed to LLM; document context sandboxed in `<untrusted_document_context>` tags
- **Audit Trail**: All sensitive operations logged with actor, action, timestamp

---

## 🤖 AI Architecture

```
User Message (Bahasa Indonesia)
        │
        ▼
  Auth & Role Check
        │
        ▼
  Intent Classification (Grok)
        │
        ▼
  Tool Selection from Registry
  (get_student_count, get_academic_trend, etc.)
        │
        ▼
  Safe Analytics Execution
  (typed TypeScript functions — no raw SQL from LLM)
        │
        ▼
  Second-pass Grok Response Generation
        │
        ▼
  Zod Schema Validation
        │
        ▼
  Structured JSON Response
  { answer, insights, visualization, sources }
```

---

## 📊 ML Modules (TypeScript, No Python)

| Module | Algorithm | Output |
|--------|-----------|--------|
| `lib/ml/academic-forecasting.ts` | Linear Regression OLS | Forecast + 95% CI + MAE/RMSE/MAPE |
| `lib/ml/facility-anomaly.ts` | Z-Score + severity weights | Anomaly list with severity badges |
| `lib/ml/student-clustering.ts` | K-Means K=3 | Ethical archetype labels + Silhouette Score |

All ML runs client-side in Vercel serverless functions — no Python microservice required.

---

## 📄 License

MIT — © 2025 SchoolMind Development Team
