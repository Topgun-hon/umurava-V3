# 🧠 TalentAI — AI-Powered Candidate Screener

> **Umurava AI Hackathon** · Theme: _AI Products for Human Resources Industry_

TalentAI is a production-ready full-stack application that uses **Google Gemini AI** to screen, rank, and explain candidate suitability for job postings — helping recruiters make faster, fairer, and more data-driven hiring decisions.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🗂 **Job Management** | Create, edit, and manage job postings with rich requirements |
| ⚖️ **Weighted Scoring** | Configure skills/experience/education/cert weights per job |
| 📤 **Multi-format Ingestion** | Upload CSV, Excel (.xlsx), or PDF resumes |
| 🤖 **Gemini AI Screening** | Batch evaluation of all candidates with structured JSON output |
| 📊 **Visual Dashboards** | Radar charts, bar charts, recommendation donut breakdowns |
| 🏆 **Ranked Shortlist** | Top 10/20/30 candidates ranked by composite AI score |
| 💡 **AI Reasoning** | Per-candidate strengths, gaps, and plain-English recommendation |
| 🛡 **Bias Awareness** | AI flags potential bias considerations for compliance |
| 📥 **JSON Export** | Download screening results for ATS or reporting |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   FRONTEND (Next.js 14)                  │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────────┐  │
│  │ Job Form │  │ Dropzone  │  │   Results Dashboard  │  │
│  │  (RHF)   │  │ (CSV/PDF) │  │ (Charts + Cards)     │  │
│  └──────────┘  └───────────┘  └──────────────────────┘  │
│        │              │                │                 │
│        └──────────────┴────────────────┘                 │
│                       Redux Store                        │
│              (jobs | candidates | screening)             │
└───────────────────────┬─────────────────────────────────┘
                        │ REST API (Axios)
┌───────────────────────▼─────────────────────────────────┐
│                 BACKEND (Express + TypeScript)           │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────────┐  │
│  │ /jobs    │  │/candidates│  │   /screening          │  │
│  │  CRUD    │  │  Upload   │  │  Trigger + Results   │  │
│  └──────────┘  └─────┬─────┘  └──────────┬───────────┘  │
│                      │                   │              │
│              ┌───────▼───────┐  ┌────────▼──────────┐  │
│              │ candidateParser│  │ screeningService  │  │
│              │ CSV|Excel|PDF  │  │ (batch orchestr.) │  │
│              └───────────────┘  └────────┬──────────┘  │
└──────────────────────────────────────────┼─────────────┘
                                           │
┌──────────────────────────────────────────▼─────────────┐
│                  Google Gemini 1.5 Pro API              │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Prompt = Job Requirements + Candidates Batch    │  │
│  │  Output = Ranked JSON with scores & reasoning    │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                        │
┌───────────────────────▼────────────────┐
│          MongoDB Atlas / Local          │
│  ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │  jobs    │ │candidates│ │results │ │
│  └──────────┘ └──────────┘ └────────┘ │
└────────────────────────────────────────┘
```

---

## 🤖 AI Decision Flow

```
1. Recruiter creates job → defines scoring weights (skills/exp/edu/cert)
2. CSV / Excel / PDF files uploaded → parsed into structured candidate profiles
   └─ PDFs: Gemini parses raw text → structured JSON
3. "Screen Candidates" triggered
   └─ Candidates split into batches of 25
   └─ Each batch → Gemini prompt with job requirements + candidate profiles
   └─ Gemini returns ranked JSON with scores, strengths, gaps, recommendation
4. Batches merged → global re-rank by composite score
5. Results stored in MongoDB → served to frontend
6. Recruiter sees ranked shortlist with charts + expandable AI reasoning
```

---

## 📁 Project Structure

```
ai-screener/
├── backend/
│   ├── src/
│   │   ├── config/          # DB + Gemini client setup
│   │   ├── models/          # Job, Candidate, ScreeningResult schemas
│   │   ├── routes/          # Express API routes
│   │   ├── services/        # Gemini AI, screening orchestrator, file parsers
│   │   └── middleware/      # Multer upload, error handler
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js 14 App Router pages
│   │   ├── components/      # UI components + charts
│   │   ├── store/           # Redux Toolkit slices
│   │   ├── hooks/           # Typed Redux hooks
│   │   └── lib/             # API client + utilities
│   ├── .env.local.example
│   ├── package.json
│   └── tailwind.config.js
├── sample-candidates.csv    # Test data with 8 realistic East African candidates
├── PROMPT_TEMPLATES.md      # Gemini prompt documentation
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local) or MongoDB Atlas account
- Google AI Studio API key: https://aistudio.google.com/

### 1. Clone & Install

```bash
git clone <repo-url>
cd ai-screener

# Backend
cd backend
cp .env.example .env      # Fill in GEMINI_API_KEY and MONGODB_URI
npm install

# Frontend
cd ../frontend
cp .env.local.example .env.local
npm install
```

### 2. Configure Environment

**backend/.env**
```env
MONGODB_URI=mongodb://localhost:27017/ai-screener
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

**frontend/.env.local**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 3. Run Development Servers

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

### 4. Test the Flow

1. Click **"Create Job"** → fill in job details and scoring weights
2. Go to **Candidates** for that job
3. Drop `sample-candidates.csv` into the upload zone → Import
4. Click **"Screen X Candidates"** → wait 20–60 seconds
5. View ranked results with charts, scores, and AI reasoning

---

## 📡 API Reference

### Jobs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs` | List all jobs |
| POST | `/api/jobs` | Create a job |
| GET | `/api/jobs/:id` | Get single job |
| PUT | `/api/jobs/:id` | Update a job |
| DELETE | `/api/jobs/:id` | Close a job |

### Candidates
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/candidates/:jobId` | List candidates for job |
| POST | `/api/candidates/upload/:jobId` | Upload CSV/Excel/PDF |
| POST | `/api/candidates/manual/:jobId` | Add single candidate |
| DELETE | `/api/candidates/job/:jobId` | Clear all candidates |

### Screening
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/screening/:jobId` | Trigger AI screening |
| GET | `/api/screening/:jobId` | Get screening results |
| GET | `/api/screening/:jobId/export` | Export as JSON |
| DELETE | `/api/screening/:jobId` | Clear results |

---

## 🌐 Deployment

### Frontend → Vercel

```bash
cd frontend
npx vercel --prod
# Set env var: NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api
```

### Backend → Railway

1. Push backend to GitHub
2. Create new Railway project → deploy from GitHub
3. Set environment variables in Railway dashboard:
   - `MONGODB_URI` (use MongoDB Atlas)
   - `GEMINI_API_KEY`
   - `CORS_ORIGIN` (your Vercel URL)
   - `PORT=5000`

### Backend → Render

```bash
# Build command: npm install && npm run build
# Start command: npm start
# Set same env vars as Railway
```

---

## 📊 Scoring Model

The composite score uses a recruiter-configurable weighted formula:

```
compositeScore = 
  (skillScore × skills%) + 
  (experienceScore × experience%) + 
  (educationScore × education%) + 
  (certificationScore × certifications%)
```

**Default weights** (sum = 100):
- Skills: **40%** — technical skills overlap with requirements
- Experience: **35%** — years, relevance, and quality of past roles
- Education: **15%** — degree level and field alignment
- Certifications: **10%** — professional certifications held

**Recommendation thresholds**:
- `strong_yes` — score ≥ 80
- `yes` — score 65–79
- `maybe` — score 50–64
- `no` — score < 50

---

## ⚖️ Bias Awareness

The AI screening system includes explicit bias mitigation:

1. **Protected characteristics excluded**: The prompt explicitly instructs Gemini to evaluate based only on skills and qualifications — never name, gender, nationality, or age
2. **Prestige-blind**: Company prestige is not weighted; actual impact and responsibilities are evaluated
3. **Non-traditional paths recognized**: Bootcamp graduates, self-taught developers, and open source contributors are evaluated fairly
4. **Audit trail**: The `biasFlag` field captures AI-noted potential bias considerations for HR review

---

## 🎯 Assumptions & Limitations

- **Gemini rate limits**: Free tier allows ~2 RPM. For large batches (100+ candidates), processing may take 2–3 minutes
- **PDF quality**: Scanned PDFs without text layers cannot be parsed (OCR not included)
- **CSV format**: Column names must match the documented template (case-insensitive, underscored)
- **AI accuracy**: AI scoring is a decision-support tool, not a replacement for human judgment
- **Language**: Currently optimized for English-language resumes and job descriptions

---

## 🏆 Hackathon Scoring Notes

This project addresses all mandatory and optional requirements:

| Criterion | Implementation |
|---|---|
| ✅ Gemini API | All AI tasks use `gemini-1.5-pro` exclusively |
| ✅ Job creation | Full CRUD with validation and status management |
| ✅ Candidate ingestion | CSV + Excel + PDF (via Gemini parser) |
| ✅ AI screening | Batch processing with structured JSON output |
| ✅ Ranked shortlist | Top N with global re-ranking across batches |
| ✅ AI reasoning | Per-candidate strengths, gaps, and recommendation |
| ✅ Weighted scoring | Recruiter-configurable weights summing to 100 |
| ✅ Visual dashboards | Radar, bar chart, donut chart |
| ✅ Bias awareness | Explicit prompt engineering + biasFlag field |
| ✅ Batch processing | Chunked batches of 25 with rate-limit throttling |

---

## 📄 License

MIT — built for the Umurava AI Hackathon. Free to use, fork, and extend.

---

Built with ❤️ using Next.js · Express · MongoDB · Redux Toolkit · Gemini AI · Chart.js · Tailwind CSS
