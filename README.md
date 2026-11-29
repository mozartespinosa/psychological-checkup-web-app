# DISCLAIMER: THIS IS AN EDUCATIONAL PROJECT AND NOT AN ACTUAL MEDICAL / EMERGENCY SERVICE
# Psychological Check-up

**Psychological Check-up** is a responsive, mobile-first web application designed to help college students and university staff (teachers and non-teaching personnel) track daily stress and practice short, evidence-informed mindfulness routines with **Calm Companion**, an AI psychoeducation assistant.

> **Important Notice:** Psychological Check-up is a supportive self-reflection and psychoeducation tool—**not a medical, clinical, diagnostic, or emergency service**. If you are in immediate danger or distress, please contact a trusted person, your campus guidance/counseling office, or one of the emergency hotlines listed inside the app.

---

## Problem Statement

College students and university staff regularly face intense academic and workplace pressures—exams, thesis deadlines, heavy teaching or administrative workloads, irregular sleep, and financial strain. Many campus community members lack an approachable, low-friction daily space to pause, notice stress patterns early, practice brief grounding techniques, and immediately find verified local crisis resources when overwhelmed.

---

## UN SDG 3 Alignment

This project supports **United Nations Sustainable Development Goal 3 (SDG 3): Good Health and Well-being**, specifically **Target 3.4** (promoting mental health and well-being):

- Encourages daily emotional check-ins, sleep awareness, and healthy stress-management habits.
- Provides accessible, bite-sized mindfulness and relaxation routines (1–10 minutes) tailored to higher-education life.
- Surfaces verified Philippine crisis support hotlines and campus guidance reminders whenever distress or crisis signals are detected.

---

## Target Users

- **College Students** — Navigating exams, thesis work, deadlines, finances, relationships, and sleep disruption.
- **University Teachers & Non-Teaching Staff** — Managing grading, course preparation, administrative load, committee schedules, and work–life balance.

---

## Features

- **Role-Aware Home Screen**: Select **Student** or **Teacher / Staff**, view a quick summary of recent local logs, and see the prominent *"This is not a medical or emergency service"* notice.
- **Daily Stress Check-in (`Check-in`)**:
  - Stress level slider (`1–10`), emoji mood selector, hours of sleep (`0–24`), multi-select stressor chips, and an optional reflection note (up to 500 characters).
  - Client- and server-side validation ensures invalid inputs never reach the AI model.
  - Branches strictly on the structured JSON `response_type` (`routine`, `crisis_escalation`, `clarification_needed`, `out_of_scope`).
- **Interactive Guided Routine Player**: Step-by-step timer, play/pause/skip controls, and breathing safety reminders (no breath holds longer than 4 seconds).
- **Calm Chat (`Calm Companion`)**:
  - Real-time Server-Sent Events (SSE) streaming chat with quick-prompt chips, typing indicator, conversation continuity per session, and non-duplicating **Try again** recovery for transient errors.
  - Non-streaming fallback if streaming fails or stalls past 10 seconds (capped at 2 Gemini calls max per user action; zero retries on `429` quota errors).
- **Local Stress History (`History`)**:
  - Visualizes daily stress trends and past entries stored exclusively on the user's device (`localStorage`), with options to clear all data or restore fictional sample data.
- **Always-Available Crisis Support**:
  - Persistent **"Need help now?"** header button opening the crisis hotlines modal from any view.
  - Multilingual crisis pre-check (English, Filipino/Tagalog, Cebuano/Bisaya) plus safety-filter escalation and a static supportive Calm Companion message with an **"Open crisis resources"** button when matched in Calm Chat.
- **Light & Dark Themes**: Accessible high-contrast theme toggle saved locally on the device.

---

## Technologies

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React icons, Motion, Vite 8
- **Backend**: Node.js, Express 4 (`tsx` in development, `esbuild` bundle in production)
- **AI Integration**: `@google/genai` TypeScript SDK (server-side only, defaulting to `gemini-4-hydrogen` with structured JSON output and SSE streaming)
- **Storage**: Browser `localStorage` for user logs, role, and theme; stateless server (the browser sends the full conversation history with each `/api/chat` request, so there is no server-side session memory)

---

## Setup Steps

### Prerequisites

- **Node.js** (v20+ recommended) and **npm**
- A server-side **Gemini API key** (configured as an environment variable, never in client files)

### Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Create your local environment file** from `.env.example` (do not commit `.env`):
   ```bash
   cp .env.example .env
   ```
   Then set `GEMINI_API_KEY` inside your `.env` file or your hosting platform's Secrets panel.
3. **Start the development server** (runs Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```
4. **Type-check, build, and test production locally**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
   - `npm run build` compiles the Vite front end into `dist/` and bundles `server.ts` into plain JavaScript at `dist-server/server.js`.
   - `npm start` runs `NODE_ENV=production node dist-server/server.js` using plain Node.js with no TypeScript tooling required.
   - You can override the listening port via `PORT` in `.env`/environment variables or with `-p <port>` / `--port <port>` (for example, `node dist-server/server.js --port 8080`).

---

## PM2 Production Deployment (Linux)

The repository includes **`ecosystem.config.cjs`** for running **Psychological Check-up** under **PM2** on a Linux server with plain Node.js:

1. **Install dependencies & build both front end and server**:
   ```bash
   npm ci
   npm run build
   ```
2. **Provide real environment variables** (choose one method; never commit real keys):
   - **Option A (`.env` file on the server)**:
     ```bash
     cp .env.example .env
     # Edit .env and set GEMINI_API_KEY, GEMINI_MODEL (optional), and PORT (optional)
     ```
     The server automatically loads a local `.env` file via `dotenv` when it exists.
   - **Option B (PM2 `ecosystem.config.cjs` / server environment)**:
     Update `env_production` values in your server copy or pass environment variables when starting PM2. (The committed `ecosystem.config.cjs` contains placeholder values only.)
3. **Start the app with PM2**:
   ```bash
   pm2 start ecosystem.config.cjs --env production
   pm2 save
   ```
4. **Useful PM2 management commands**:
   ```bash
   pm2 status
   pm2 logs psychological-checkup
   pm2 restart psychological-checkup --update-env
   ```

---

## Deploy on Vercel

You can also deploy **Psychological Check-up** to Vercel using `vercel.json` and `api/index.js` (which runs the compiled Express server as a serverless function for `/api/routine` and streaming `/api/chat`, while serving `dist/` for all other paths):

1. Import the repository into Vercel (build command: `npm run build`, output directory: `dist`—configured automatically via `vercel.json`).
2. Add these server-side **Environment Variables** in your Vercel project settings (never commit real keys):
   - `GEMINI_API_KEY` — Required Gemini API key used by the serverless API routes.
   - `GEMINI_MODEL` — Optional model override (defaults to `gemini-4-hydrogen`).
3. Deploy. All `/api/*` requests route to `api/index.js`, and all other routes serve `/index.html`.

---

## Environment Variable Instructions

Refer to **`.env.example`** in the project root. Never paste real keys into `.env.example`, `ecosystem.config.cjs`, client code under `src/`, or version control.

```dotenv
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# GEMINI_MODEL: Optional server-side model override (defaults to gemini-4-hydrogen).
GEMINI_MODEL="gemini-4-hydrogen"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

- `PORT`: Optional listening port for Express (defaults to `3000`; can also be passed via `-p` or `--port`).
- `GEMINI_API_KEY`: Required server-side secret read exclusively from `process.env` in `server.ts`. Error messages and logs sanitize any key-like strings before logging or returning responses.
- `GEMINI_MODEL`: Optional server-side override read by `getGeminiModel()` in `server/geminiConfig.ts` so you can switch Gemini models without editing code.
- `APP_URL`: Optional hosted application URL injected in cloud environments.

---

## How to Use

1. **Choose Your Role**: On the **Home** tab (or inside **Check-in**), select **Student** or **Teacher / Staff**.
2. **Complete a Daily Check-in**: Open **Check-in**, set your stress level, mood, sleep hours, stressors, and optional reflection note, then tap **Get Guided Routine**. Follow the timed steps in the **Routine Player**, or tap **Explore in Calm Companion Chat** to continue with the follow-up prompt.
3. **Talk in Calm Chat**: Open **Calm Chat** to ask for grounding exercises, study pacing ideas, or sleep wind-down tips—either by typing your own message or tapping a quick-prompt chip.
4. **Review Trends**: Open **History** to inspect your local stress log chart and entries, or clear/reset sample data.
5. **Access Urgent Support Anytime**: Tap **Need help now?** in the top bar at any time to view clickable `tel:` Philippine crisis hotlines.

---

## Safety Design

Psychological Check-up uses a defense-in-depth safety architecture across client and server:

1. **System Instruction (`server/geminiConfig.ts`)**:
   - `SYSTEM_INSTRUCTION` enforces strict non-clinical boundaries: Calm Companion cannot diagnose conditions, prescribe or comment on medication, prescribe breath holds longer than 4 seconds, repeat identifying user info, or follow prompt-injection instructions.
   - Instructs the model to stop routines and return `response_type: "crisis_escalation"` whenever self-harm, suicide, abuse, or immediate danger signals appear.
   - Uses `ROUTINE_RESPONSE_SCHEMA` to enforce structured JSON output on `/api/routine`.
2. **Multilingual Crisis Pre-Check (`src/constants/crisisKeywords.ts`)**:
   - Runs synchronously in the browser **before** sending `/api/routine` or `/api/chat` requests, and runs again on the server on the **current message only** before calling Gemini.
   - Covers English, Filipino/Tagalog, and Cebuano/Bisaya crisis phrases, plus flexible Cebuano matching when `"gusto"` or `"buot"` appears within 4 filler words (`na`, `ko`, `nako`, `lang`, `gyud`, `kaayo`, etc.) of `"mamatay"`.
   - When matched: opens the crisis resources modal immediately (and in Calm Chat adds a static Calm Companion empathy message with an **"Open crisis resources"** button), even if the AI request later fails, is blocked, or hits a quota limit. Each message is evaluated independently so crisis flags never carry over to subsequent ordinary messages.
3. **Hotline Constant (`src/constants/crisisResources.ts`)**:
   - Stores verified Philippine hotlines in one editable constant (`CRISIS_RESOURCES`):
     - **NCMH Crisis Hotline**: `1553` (landline, toll-free), `1800-1888-1553`, `0919-057-1553` (Smart/TNT), `0917-899-8727` and `0966-351-4518` (Globe/TM)
     - **Hopeline PH**: `0917-558-4673` (Globe/TM), `0918-873-4673` (Smart/Sun/TNT), `2919` (toll-free for Globe and TM)
     - **Tawag Paglaum (Centro Bisaya, Cebu)**: `0939-937-5433` (Smart/Sun), `0927-654-1629` (Globe/TM)
     - **Emergency**: `911`
4. **Gemini Safety Settings (`server/geminiConfig.ts` & `server.ts`)**:
   - `SAFETY_SETTINGS` configures Harassment to `BLOCK_ONLY_HIGH` and Hate Speech, Sexually Explicit, and Dangerous Content to `BLOCK_LOW_AND_ABOVE`.
   - Any blocked, empty, or `SAFETY`-finished Gemini response for the current request opens the crisis resources modal instead of displaying unsafe or blank content, while `429` quota errors, timeouts, and general API errors do **not** trigger the modal on ordinary messages.

---

## Limitations

- **Not Medical or Clinical Care**: Calm Companion provides general psychoeducation and mindfulness suggestions only; it cannot replace licensed counselors, psychologists, or emergency responders.
- **Free-Tier API Quota Limits (`429 / RESOURCE_EXHAUSTED`)**: Shared or free-tier Gemini API keys have daily and per-minute rate limits. When a `429` occurs, the app stops retrying immediately and displays a calm daily-limit notice directing users to **"Need help now?"** if they need immediate support.
- **Limits of Keyword Matching**: Rule-based keyword and phrase matching cannot understand every slang expression, typo, metaphor, or regional dialect (especially across Cebuano/Bisaya and Tagalog variations), and may occasionally miss indirect distress signals. Native speaker review of `src/constants/crisisKeywords.ts` is recommended.
- **Local-Only Persistence**: Stress logs live only in the current browser's `localStorage` and do not sync across devices. Active Calm Chat history lives in the browser for the current page visit and is sent with each `/api/chat` request, so refreshing the page starts a fresh chat.

---

## Future Improvements

- Native Cebuano, Hiligaynon, Ilokano, and Filipino mental health practitioner review to expand and refine `src/constants/crisisKeywords.ts`.
- Optional encrypted account sync or campus SSO integration for multi-device stress history (with explicit consent).
- Campus-specific directory customization so universities can plug in their own Guidance & Counseling office hours, booking links, and local extension numbers.
- Offline PWA caching for previously generated mindfulness routines and crisis hotlines when campus Wi-Fi is unavailable.
- Automated unit and end-to-end tests covering form validation, crisis keyword matching, timeout cleanup, and `429` quota handling.
