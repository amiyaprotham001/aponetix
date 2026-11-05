# FluentStep BD (ফ্লুয়েন্টস্টেপ বিডি)

> **Learn English step by step. Build real fluency. Prepare with confidence.**  
> *ধাপে ধাপে ইংরেজি শিখুন। গড়ে তুলুন সাবলীলতা। আত্মবিশ্বাসের সাথে প্রস্তুতি নিন।*

FluentStep BD is a full-stack, autonomous English learning and IELTS preparation platform tailored specifically for Bangladeshi learners, from absolute beginner (Pre-A1) to advanced fluency and IELTS Band 7.5+ candidates. It incorporates an automated AI Course Factory, spaced repetition (SM-2), rule-based Sentence Lab, Vocabulary Academy with 5 verb forms, and a built-in Master Admin Control Center.

---

## 🌟 Key Architecture & Capabilities

1. **Bilingual Learner Experience (বাংলা ও English)**
   - Clear Bengali pedagogy with English immersion examples.
   - Designed for Bangladeshi learners avoiding common L1 interference (e.g. omitting copula "be" verbs, subject-verb agreement pitfalls).

2. **Structured Curriculum Tracks (CEFR Pre-A1 to C2 & IELTS)**
   - **Track A (English Foundations):** Alphabet, Phonics, Greetings, Pronouns, Be Verbs, Singular/Plural, Articles.
   - **Track B (Beginner Daily Communication):** Daily routine, habits, present simple questions & negatives.
   - **Track C (Grammar Accuracy & Sentence Lab):** Tenses contrast, modal verbs, prepositions.
   - **Track D (Intermediate Fluency):** Active/Passive voice, conditionals, clause linking.
   - **Track F (IELTS Preparation Center):** Academic & General training, Task 1 chart analysis, Task 2 opinion essay structure, Speaking Part 2 preparation timer, and Band Score Simulator.

3. **Vocabulary Academy**
   - 5 teaching verb forms: **V1 (Base)**, **V2 (Past Simple)**, **V3 (Past Participle)**, **V4 (-s/-es)**, and **V5 (-ing)**.
   - IPA pronunciation, native browser Web Speech API text-to-speech with speed controls.
   - Contextual senses, word families (noun, verb, adjective, adverb), and collocations.

4. **Sentence Lab**
   - Deterministic structural parsing: Subject, Verb Phrase, Object/Complement, Modifiers.
   - Tense & Aspect breakdown with Bengali explanations.
   - Sentence transformations: Negative, Interrogative, Negative-Interrogative.
   - Bangladeshi learner pitfall alerts.

5. **Spaced Repetition System (SRS)**
   - Deterministic SM-2 algorithm: quality scores (1 to 5), ease factor calculations, interval adjustment, due date queue.
   - Flashcard review interface with audio and self-assessment.

6. **The AI Course Factory & Deduplication Shield**
   - Automated content expansion pipeline using Zod runtime validation schemas.
   - Provider configuration supports Google Gemini, Groq, and OpenRouter through the server-only AI gateway. There is no mock provider or silent fallback.
   - Deduplication Shield: Canonical hashing (`computeFingerprint`) and token-based Jaccard similarity to prevent duplicate content rows.

7. **Master Admin Control Center (`/admin`)**
   - Overview metrics: user counts, published lessons, vocabulary items, generation jobs, duplicate prevention stats.
   - Provider Control Center: toggle providers, manage rate limits and daily budgets, emergency "Pause All AI Generation" switch.
   - Duplicate & Data Integrity Console: full library scans for exact or near-duplicate items.
   - User & Role Management: toggle roles between `learner`, `instructor`, and `admin`.
   - Admin Audit Trail: chronological logs of all privileged actions.

8. **Database & Migrations**
   - PostgreSQL schema with Row Level Security (RLS) policies stored in `supabase/migrations/001_initial_schema.sql`.
   - Supabase Auth/profile integration and learner content synchronization are required for production use.

---

## 🚀 Quick Start & Development

### 1. Installation
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Run `npm start` in a second terminal for the Express API, then open
`http://localhost:5173` in your browser. Vite proxies `/api` to Express on port 3000.

### Readiness status

- **Production authentication:** Supabase email/password authentication is required. The application fails closed
  when the public Supabase URL/key is missing; there is no demo account, mock identity, or local admin bypass.
- **Production data:** A typed Supabase repository, authenticated startup hydration, and local-first learner writes
  are implemented for curriculum, progress, SRS, notebook, speaking, and IELTS data. Apply the migration and run
  the admin seed sync before using production content. Live migration/RLS testing is still required. LocalStorage
  remains an offline cache and is not a production database.
- **External AI providers:** Course Factory requests use an authenticated
  administrator-only Express gateway in `server.ts`, and generated content is validated before storage.
  Configure a real provider secret on the server; mock/offline generation is not supported.

### 3. Run Automated Tests
```bash
npm test
```

### 4. Build Production Bundle
```bash
npm run build
```

---

## ⚙️ Environment Configuration

Copy `.env.example` to `.env.local` and provide the required production values:
```bash
VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-public-publishable-key"
SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
SUPABASE_PUBLISHABLE_KEY="your-public-publishable-key"
SUPABASE_SECRET_KEY="server-only-secret-key"
PORT="3000"
```

Provider secrets must remain server-only and must never use a `VITE_*` prefix. Apply every migration before
creating accounts, and provision the first admin through a controlled Supabase operation; there is no public
bootstrap admin account.

---

## 📜 Documentation Directory

- [`docs/architecture.md`](docs/architecture.md) — System architecture & request lifecycle
- [`docs/database.md`](docs/database.md) — Database schema, indexes, and RLS policies
- [`docs/ai-course-factory.md`](docs/ai-course-factory.md) — Course Factory generation & validation pipeline
- [`docs/provider-setup.md`](docs/provider-setup.md) — Multi-provider AI setup & rate-limit controls
- [`docs/security.md`](docs/security.md) — Security, least-privilege, and anti-abuse safeguards
- [`docs/deployment.md`](docs/deployment.md) — Cloud Run / Vercel deployment instructions
- [`docs/backups.md`](docs/backups.md) — Backup export and restoration guide

---

## ⚖️ Legal Disclaimer
FluentStep BD is an independent English language learning application. It is not affiliated with, approved by, or endorsed by IELTS, the British Council, IDP: IELTS Australia, or Cambridge University Press & Assessment. Band score feedback is provided as an educational estimate for self-study purposes.
