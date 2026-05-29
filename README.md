# Akshar Visa Commission Intelligence System

A complete production-ready web application for visa consultants to compare commissions offered by B2B partners across universities and courses.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ 
- **PostgreSQL** 14+ (running locally)
- **npm** 9+

### 1. Clone & Navigate
```bash
cd AVCSE
```

### 2. Setup Backend
```bash
cd backend
copy .env.example .env     # Edit DATABASE_URL with your PostgreSQL credentials
npm install
npx prisma generate
npx prisma db push
npm run db:seed
```

### 3. Setup Frontend
```bash
cd ../frontend
npm install --legacy-peer-deps
```

### 4. Run the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔑 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@aksharvisa.com | Admin@123 |
| Consultant | consultant@aksharvisa.com | Consultant@123 |

---

## ✨ Features

### Core Features
- **Upload Center** - Drag & drop PDF, Excel, CSV, or paste Google Sheets URL
- **Smart Column Detection** - Automatically maps "University", "Institution", "College" → `university` field
- **Commission Comparison** - Search any university and see all partners ranked by highest commission
- **Duplicate Handling** - Same partner + university + course = update existing record
- **Real-time Processing** - Upload status polling with live progress

### AI Processing
- **Priority 1**: DeepSeek API (if `DEEPSEEK_API_KEY` configured)
- **Priority 2**: Local Rule Engine (works without any API key)

The system **always works** even without AI configuration.

### Supported Column Name Variations
| Field | Accepts |
|-------|---------|
| university | University, Institution, College, Campus, School |
| course | Course, Program, Programme, Degree, Subject |
| commission | Commission%, Payout%, Revenue%, Rate |
| tuition_fee | Tuition, Fees, Fee, Tuition Fee, Annual Fee |
| country | Country, Location, Destination |
| intake | Intake, Session, Semester, Term |

---

## 📁 Project Structure

```
AVCSE/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Database schema
│   ├── src/
│   │   ├── routes/              # Express API routes
│   │   │   ├── auth.ts          # Login, register, JWT
│   │   │   ├── partners.ts      # B2B partner CRUD
│   │   │   ├── upload.ts        # File upload & Google Sheets
│   │   │   ├── commissions.ts   # Commission records
│   │   │   ├── search.ts        # Global search & compare
│   │   │   ├── dashboard.ts     # Stats & analytics
│   │   │   └── admin.ts         # Admin panel
│   │   ├── services/
│   │   │   ├── aiProvider.ts    # AI abstraction layer
│   │   │   ├── fileParser.ts    # PDF/Excel/CSV/Sheets parsers
│   │   │   └── importService.ts # Data import orchestration
│   │   ├── middleware/
│   │   │   ├── auth.ts          # JWT authentication
│   │   │   ├── errorHandler.ts  # Global error handling
│   │   │   └── uploadMiddleware.ts # Multer configuration
│   │   ├── utils/
│   │   │   ├── logger.ts        # Winston logger
│   │   │   └── prisma.ts        # Prisma client singleton
│   │   ├── index.ts             # Express app entry
│   │   └── seed.ts              # Database seed script
│   ├── .env                     # Environment variables
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── layout/          # Sidebar, TopNav, AppLayout
    │   │   └── ui/              # shadcn/ui components
    │   ├── pages/
    │   │   ├── LoginPage.tsx    # Authentication
    │   │   ├── DashboardPage.tsx # Stats & overview
    │   │   ├── SearchPage.tsx   # Global search & filters
    │   │   ├── UploadPage.tsx   # Upload center
    │   │   ├── CommissionsPage.tsx # Data table
    │   │   ├── PartnersPage.tsx # Partner management
    │   │   ├── UniversitiesPage.tsx # Universities list
    │   │   ├── HistoryPage.tsx  # Upload history
    │   │   ├── AdminPage.tsx    # Admin panel
    │   │   └── SettingsPage.tsx # User settings
    │   ├── services/
    │   │   └── api.ts           # Axios API client
    │   ├── store/
    │   │   └── authContext.tsx  # Auth state management
    │   ├── types/
    │   │   └── index.ts         # TypeScript types
    │   └── lib/
    │       └── utils.ts         # Utility functions
    └── package.json
```

---

## 🗄️ Database Schema

| Table | Description |
|-------|-------------|
| `users` | System users with roles (ADMIN, CONSULTANT, VIEWER) |
| `partners` | B2B partners with contact details |
| `universities` | University records |
| `courses` | Courses linked to universities |
| `commission_records` | Commission data (partner × university × course) |
| `upload_history` | Upload audit trail with import stats |
| `audit_logs` | System-wide audit logging |

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/register` | Register new user |
| GET | `/api/auth/me` | Get current user |

### Partners
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/partners` | List all partners |
| POST | `/api/partners` | Create partner (Admin) |
| PUT | `/api/partners/:id` | Update partner (Admin) |
| DELETE | `/api/partners/:id` | Deactivate partner (Admin) |

### Upload
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/file` | Upload PDF/Excel/CSV |
| POST | `/api/upload/google-sheet` | Import Google Sheet |
| GET | `/api/upload/history` | Upload history |
| GET | `/api/upload/status/:id` | Check upload status |

### Search
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/search?q=coventry` | Global search |
| GET | `/api/search/universities?q=...` | Autocomplete universities |
| GET | `/api/search/compare/:universityId` | Compare by university |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | System statistics |
| GET | `/api/dashboard/activity` | 30-day activity |

---

## ⚙️ Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/akshar_visa_db"

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# AI (Optional - system works without it)
DEEPSEEK_API_KEY=
DEEPSEEK_API_URL=https://api.deepseek.com/v1

# Google Sheets API (Optional)
GOOGLE_SHEETS_API_KEY=

# Server
PORT=5000
FRONTEND_URL=http://localhost:5173
```

---

## 🛡️ Security

- JWT authentication with configurable expiry
- Bcrypt password hashing (12 rounds)
- Helmet.js security headers
- Rate limiting (200 req/15min)
- Input validation with express-validator
- Role-based access control (ADMIN/CONSULTANT/VIEWER)
- CORS restricted to frontend URL

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS + shadcn/ui |
| State Management | React Query (TanStack Query) |
| Data Table | TanStack Table |
| Backend | Node.js + Express.js + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT + bcryptjs |
| File Upload | Multer |
| PDF Parsing | pdf-parse + Tesseract.js (OCR fallback) |
| Excel Parsing | xlsx |
| CSV Parsing | csv-parser |
| AI | DeepSeek API / Local Rule Engine |

---

## 🔧 Troubleshooting

**Database connection issues:**
```bash
# Verify PostgreSQL is running
# Check DATABASE_URL in backend/.env
npx prisma db push
```

**PDF not parsing correctly:**
- Convert to CSV or Excel for best results
- OCR fallback activates automatically if text extraction fails

**Upload says "No data rows found":**
- Ensure column headers are in row 1
- Check the file is not password-protected

---

*Built for Akshar Visa Immigration — Commission Intelligence System*
