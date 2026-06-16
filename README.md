# 🧠 LIFE CEO(LEO) — Your AI-Powered Personal Accountability System

> *"You don't need more motivation. You need a CEO who won't let you quit."*

Life CEO(LEO) is an **Electron desktop application** that acts as an aggressive, memory-aware AI chief executive of your personal life. You give it a goal. It builds your roadmap, assigns your daily tasks, tracks your behavior, and when you slip — it sends a message that hits where it hurts, because it *knows* you.

---

## 📸 Screenshots

The app features a dark, premium design with gold accents:
- **Onboarding** — 6-step wizard to set up your goal, why, deadline, and CEO tone
- **Dashboard** — Morning brief, today's tasks, streak counter, goal progress
- **CEO Chat** — Direct conversation with your AI accountability partner
- **History** — GitHub-style heatmap + past CEO messages
- **Settings** — Tone, schedule, data export, danger zone

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18 or later — [Download](https://nodejs.org/)
- **Gemini API Key** — [Get one free](https://aistudio.google.com/app/apikey)

### Installation

```bash
# 1. Clone or navigate to the project
cd life-ceo

# 2. Install dependencies
npm install

# 3. Set up your API key
copy .env.example .env
```

Now **edit the `.env` file** and replace `your_gemini_api_key_here` with your actual Gemini API key:

```env
GEMINI_API_KEY=AIzaSy...your_actual_key_here
```

### Running

```bash
# Development mode (hot-reload)
npm run dev

# Production build
npm run build
```

> **Important:** The app must be launched with `npm run dev` (which starts both Vite + Electron). Opening `http://localhost:5173` in a browser alone will NOT work — the backend requires Electron.

---

## 🏗️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Desktop Framework | **Electron** v33 | Cross-platform desktop app (Windows, Mac, Linux) |
| Frontend UI | **React** v18 | Component-based UI |
| Styling | **Tailwind CSS** v3 | Utility-first CSS with custom design system |
| AI Brain | **Google Gemini** (`gemini-2.0-flash`) | Goal breakdown, task generation, CEO responses |
| Local Database | **SQLite** via `better-sqlite3` | All data stored locally, zero cloud dependency |
| State Management | **Zustand** v5 | Lightweight global state |
| Scheduling | **node-cron** | Timed reminders, auto check-ins, weekly reviews |
| Icons | **lucide-react** | Minimal, consistent iconography |
| Build Tool | **Vite** v6 | Fast HMR for renderer process |
| Packaging | **electron-builder** | Creates installers for Win/Mac/Linux |

---

## 📁 Project Structure

```
life-ceo/
├── ai/                              # AI module (runs in main process ONLY)
│   ├── gemini.js                    # Central Gemini API wrapper
│   └── prompts/                     # Prompt templates
│       ├── accountability.js        # CEO response after check-in
│       ├── dailyPlanner.js          # Daily task generation
│       ├── goalBreakdown.js         # Goal → milestone roadmap
│       ├── morningBrief.js          # Start-of-day message
│       └── weeklyReview.js          # End-of-week analysis
│
├── main/                            # Electron main process
│   ├── main.js                      # App entry: window, IPC handlers, lifecycle
│   ├── preload.cjs                  # Secure contextBridge (CommonJS)
│   ├── notifications.js             # Native OS notification templates
│   ├── scheduler.js                 # Cron jobs for reminders & reviews
│   └── db/
│       └── database.js              # SQLite schema + CRUD operations
│
├── renderer/                        # React frontend (Vite-powered)
│   ├── index.html                   # HTML entry + Google Fonts
│   ├── main.jsx                     # React entry point
│   ├── App.jsx                      # Layout + routing
│   ├── index.css                    # Complete design system (CSS)
│   ├── store/
│   │   └── useStore.js              # Zustand global state + all actions
│   ├── pages/
│   │   ├── Onboarding.jsx           # 6-step setup wizard
│   │   ├── Dashboard.jsx            # Main daily view
│   │   ├── CEO.jsx                  # Direct chat interface
│   │   ├── History.jsx              # Activity heatmap + past messages
│   │   └── Settings.jsx             # Preferences + data management
│   └── components/
│       ├── Sidebar.jsx              # Navigation + streak badge
│       ├── TaskCard.jsx             # Animated task cards with checkboxes
│       ├── StreakBar.jsx             # Current/best streak + total stats
│       ├── CEOMessage.jsx           # Typewriter effect + 5-second lock
│       ├── CheckInModal.jsx         # 3-step check-in flow
│       └── GoalProgress.jsx         # Milestone progress visualization
│
├── shared/
│   └── constants.js                 # Shared enums, tones, fallback messages
│
├── package.json                     # Dependencies + scripts
├── vite.config.js                   # Vite config for renderer
├── tailwind.config.js               # Design system tokens
├── postcss.config.js                # PostCSS plugins
├── .env.example                     # API key template
└── .gitignore
```

---

## 🔐 Security Architecture

All sensitive operations are isolated in the **Electron main process**. The React frontend (renderer) has **zero direct access** to:
- The Gemini API key (loaded via `dotenv` in main process only)
- The SQLite database (accessed only via IPC)
- Node.js APIs (disabled via `nodeIntegration: false`)

### How it works:

```
┌─────────────────────────────────────────────┐
│  RENDERER (React)                           │
│  - Cannot access Node.js                    │
│  - Cannot access filesystem                 │
│  - Cannot read .env                         │
│  - Communicates via window.api only         │
└──────────────┬──────────────────────────────┘
               │  IPC (invoke/handle)
               │  via contextBridge
┌──────────────▼──────────────────────────────┐
│  MAIN PROCESS (Electron + Node.js)          │
│  - Loads GEMINI_API_KEY from .env           │
│  - All AI calls happen here                 │
│  - All database queries happen here         │
│  - Sends results back to renderer           │
└─────────────────────────────────────────────┘
```

**Security settings enforced:**
- `contextIsolation: true`
- `nodeIntegration: false`
- `webSecurity: true`
- Content Security Policy headers
- `.env` excluded from git

---

## 🗄️ Database Schema

Five tables created automatically on first run:

| Table | Purpose |
|---|---|
| `users` | Name, goal, deadline, why, tone, schedule |
| `milestones` | 4-8 roadmap milestones with target dates |
| `tasks` | Daily tasks linked to milestones (pending/done/skipped) |
| `checkins` | Daily check-in records with CEO responses |
| `memory_log` | Behavioral patterns, wins, failures, excuses |

The database is stored at: `%APPDATA%/life-ceo/life-ceo.db` (Windows)

---

## 🤖 AI System

### How the CEO "thinks"

Every CEO response includes:
1. **User context** — Name, goal, personal "why", days remaining
2. **Today's performance** — Tasks done vs total, user's note, mood score
3. **Failure streak** — Consecutive days below 50% completion
4. **Memory log** — Last 10 behavioral entries (patterns, excuses, wins)
5. **Tone setting** — Gentle/Balanced/Brutal (auto-escalates on long streaks)

### Tone Override System

| Failure Streak | Effect |
|---|---|
| 0-2 days | Uses user's chosen tone |
| 3-4 days | Minimum tone = Balanced (overrides Gentle) |
| 5+ days | Forces Brutal mode regardless of setting |

### Memory System

The `memory_log` is auto-populated:

| Trigger | Entry Type | Example |
|---|---|---|
| 3+ day failure streak | `pattern` | "5 consecutive days with < 50% completion" |
| 7/14/21/30-day win streak | `win` | "Achieved 7-day streak on 2025-03-15" |
| Excuse-like language in notes | `excuse` | "I was too tired after work" |
| Milestone completed | `win` | "Completed milestone: Launch MVP" |
| Milestone deadline passed | `failure` | "Milestone deadline passed, behind schedule" |

### Fallback Messages

If the Gemini API is unavailable, pre-written messages are used (3 per tone level). The app **never shows a blank CEO message**.

---

## ⏰ Scheduled Jobs

| Job | Default Time | Action |
|---|---|---|
| Morning Brief | User's wake time | Generates + delivers daily message |
| Midday Nudge | 12:00 PM | Shows task completion progress |
| Check-in Reminder | 30 min before check-in | "Time to check in with your CEO" |
| Auto Check-in | 11:00 PM | Marks pending tasks as skipped, logs failure |
| Weekly Review | Sunday 8:00 PM | Full week analysis with patterns |

All times are configurable from Settings.

---

## 🎨 Design System

**Theme:** Dark, premium, power-tool aesthetic

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#0a0a0f` | App background |
| `--bg-surface` | `#12121a` | Card backgrounds |
| `--bg-elevated` | `#1a1a26` | Elevated surfaces |
| `--accent-gold` | `#c9a84c` | Primary accent, CTAs |
| `--accent-red` | `#e05252` | Failures, danger |
| `--accent-green` | `#52c478` | Wins, success |
| `--text-primary` | `#f0f0f5` | Main text |
| `--text-secondary` | `#8888a8` | Secondary text |

**Typography:**
- **Headings:** DM Serif Display — commanding, serious
- **Body/Data:** IBM Plex Mono — clinical, precise
- **UI Labels:** Inter — clean, functional

**Key Animations:**
- CEO messages: typewriter effect (35ms/character)
- Task completion: strikethrough animation
- Progress bars: smooth eased fills
- Dashboard sections: staggered fade-in

---

## 🔧 Troubleshooting

### "Build My Roadmap" doesn't work
1. Make sure you're running the app with `npm run dev` (not just opening the browser)
2. Check that your `.env` file has a valid `GEMINI_API_KEY`
3. The app has fallback milestones even without an API key — if it still fails, check the Electron DevTools console (Ctrl+Shift+I) for errors

### Native module errors (better-sqlite3)
```bash
# Rebuild native modules for your Electron version
npm run postinstall
# Or manually:
npx electron-rebuild -f -w better-sqlite3
```

### App shows blank screen
- Make sure Vite dev server is running on port 5173
- Try: `npx vite` in one terminal, then `npx electron .` in another

### API errors
- The app works offline with fallback messages
- Check your API key at [Google AI Studio](https://aistudio.google.com/)
- Model used: `gemini-2.0-flash` (free tier supported)

---

## 📦 Building for Distribution

```bash
npm run build
```

This creates platform-specific installers in the `release/` directory:
- **Windows:** `.exe` installer (NSIS)
- **macOS:** `.dmg`
- **Linux:** `.AppImage`

---

## 🛣️ Roadmap

### ✅ Phase 1 — Core (Complete)
- Electron app with SQLite database
- 6-step onboarding wizard
- AI-powered roadmap generation
- Dashboard with daily tasks
- Check-in modal with CEO response
- Typewriter effect + 5-second dismiss lock
- Cron-based scheduling + notifications

### ✅ Phase 2 — Memory & Depth (Complete)
- Memory log auto-population
- Memory-aware CEO responses
- History screen with activity heatmap
- Streak tracking and milestone badges
- Failure streak tone escalation

### ✅ Phase 3 — Polish (Complete)
- CEO Chat direct conversation screen
- Settings with full customization
- Data export (JSON)
- Dynamic task difficulty adjustment
- Pattern detection in memory

### 🔮 Phase 4 — Future
- [ ] Google Calendar sync
- [ ] Multiple goals / life areas
- [ ] App usage blocking during task hours
- [ ] Shareable accountability links
- [ ] Mobile companion app


---

## 🙏 Credits

- **AI:** Google Gemini API (`gemini-2.0-flash`)
- **Icons:** [Lucide](https://lucide.dev/)
- **Fonts:** DM Serif Display, IBM Plex Mono, Inter (Google Fonts)
- **Inspiration:** The idea that productivity tools should be *active*, not *passive*
