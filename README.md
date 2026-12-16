# Mohar (मोहर)

**Ghar ki rasoi se, har shelf tak.** From the home kitchen to every shelf in India.

Mohar is an AI growth coach for India's home-based and micro food makers: achaar, papad, masala, millet and snack units. It talks with them in their language, lays out five ways to sell beyond their town, then **does the legwork**: it drafts the marketplace listing, a print-ready label, a per-jar price sheet and a pre-filled FSSAI Basic Registration. She approves every one before anything goes anywhere.

> Tech4Bharat · Problem 6.3 · Agentic AI. This repository is the working web prototype.
> Sunita, the maker in the demo, is an illustrative persona. All demo data is illustrative.

---

## What a judge can do in 3 minutes

1. Open the app and click **Explore Sunita's Demo**.
2. **Talk to Mohar** is a WhatsApp-style chat with Sunita's onboarding history. Tap a quick reply (*"Mera munafa kitna hai?"*), or use the **mic** button to send a voice note (real browser speech-to-text in Chrome, or a clearly marked simulated demo note).
3. **Growth Plan** ranks five paths with fit scores and reasons drawn from her profile, with pros, cons and requirements for each. You can **Compare all paths**, **Ask Mohar** about any path, or **Choose this path**.
4. Choosing a path opens **My Documents**. The agent works through four independent tasks (Pending → In progress → Completed → Needs approval) and keeps a visible THINK/DO log.
5. Edit and approve each document:
   - **Listing**: edit, approve, download (.txt)
   - **Label**: live printable preview, edit fields, approve, print or save as PDF
   - **Pricing**: every cost and price is editable with sliders, and profit recalculates instantly
   - **FSSAI draft**: edit, save, download, mark as reviewed
6. When all four are approved, the screen shows **"Your business preparation pack is ready."**
7. **My Business** is the dashboard. Its journey stepper, metrics, next steps and activity all reflect live state.
8. **Mohar Saathi**: switch to the Saathi view and move a task through Accept → Start → Complete.
9. **Premium**: upgrade in demo mode (no payment) to unlock simulated follow-up calls, mentor intros and Saathi booking.
10. **Reset Sunita's demo** from the sidebar, the "More" menu on mobile, or the profile chip.

To try a fresh business instead, click **Start growing with Mohar** and pick हिंदी / English / मराठी.

## Demo video script (≈2 minutes)

| Time | Show | Say |
|---|---|---|
| 0:00 | Home page | "25 lakh home food makers stop at the edge of their town. Mohar is an AI coach on WhatsApp that gets them onto shelves." |
| 0:15 | Explore Sunita's Demo → chat | "Mohar says it's an AI in its first line, then asks one question at a time in Hinglish." |
| 0:30 | Tap *Mera munafa kitna hai?* | "It remembers her costs: ₹184 a jar, ₹220 price, only ₹36 profit, which she never knew." |
| 0:40 | Mic → demo voice note → send | "Voice notes work too. Here she asks about selling nimbu achaar." |
| 0:55 | Growth Plan | "Five paths ranked from her own facts. Three kirana contacts, so start local, then Amazon Saheli." |
| 1:10 | Choose Kirana → Documents | "Now it's an agent: four tasks, with a THINK/DO log of what it's doing." |
| 1:25 | Pricing → move mango slider | "Every number is editable and profit updates instantly: ₹299 online, ₹60 after estimated fees." |
| 1:35 | Label → FSSAI | "The label never invents an FSSAI number or shelf life. The FSSAI form is a draft she submits herself." |
| 1:45 | Approve all → milestone → Dashboard | "Nothing goes out without her tap on Approve. The dashboard tracks her journey." |
| 1:55 | Saathi → Premium | "Local students earn per task, makers pay ₹199 for premium, and buyers pay for verified suppliers." |

---

## Features

| Module | What's built |
|---|---|
| **A. Welcome** | Hero, AI disclosure, language picker (हिंदी / English / मराठी), demo mode |
| **B. Chat** | WhatsApp-style UI, typing indicator, timestamps and ticks, quick replies, voice notes, language switch mid-chat, inline cards (growth plan, price summary) |
| **C. Growth paths** | 5 contextual cards with rule-based fit scores and reasons, compare table, Ask Mohar, path stored in profile |
| **D. Agent workspace** | 4 independent tasks with 5 states, a real generator behind each, a THINK/DO log that resumes after reload |
| **Approvals** | Preview, edit, approve, reopen, download for each document. Editing an approved document re-opens it. Price edits flow into the unapproved listing and label |
| **E. Dashboard** | Journey stepper, 6 metrics, products, strategy, documents, profitability bars, planner-driven next steps, activity log, editable profile |
| **F. Mohar Saathi** | Maker and Saathi views, Available → Accepted → In progress → Completed, earnings, posting gated by Premium |
| **G. Premium** | Free / ₹199 Premium / B2B tiers, simulated checkout, simulated follow-up call with agenda from the planner, mentor intro requests |

### Conversation engine (works with no API key)

`src/lib/ai/engine.ts` is a slot-filling state machine, not a fixed script:

- It scans **every** message for **any** missing fact, so "Aam achaar, Nashik se hoon, 14 saal se" fills three slots at once.
- It never asks for something it already knows.
- Optional questions can be skipped, and "pata nahi" / "not sure" is handled (for labour cost it estimates and says so).
- It detects Hinglish, English and Marathi (Devanagari or Roman) and **switches language mid-chat**.
- It answers side questions (*are you human? FSSAI kya hai? nimbu bhi bech sakti hoon?*) and then re-asks the pending question.
- Once it has the costs, it does the "true cost" calculation in conversation.
- After onboarding it answers profit, path, document-status, Saathi and Premium questions from business memory, and accepts price updates.

Run it headless: `npm run test:engine`.

## Architecture: TALK → THINK → DO

```
src/
├─ app/                         Next.js App Router pages + API routes
│  ├─ page.tsx                  A. Welcome / onboarding
│  ├─ chat/                     B. WhatsApp-style conversation
│  ├─ growth/                   C. Five growth paths
│  ├─ documents/                D. Agent execution workspace + approvals
│  ├─ business/                 E. Dashboard
│  ├─ saathi/                   F. Mohar Saathi task board
│  ├─ premium/                  G. Membership
│  └─ api/
│     ├─ ai-status/             tells the client if an LLM is configured (never the key)
│     ├─ chat/                  LLM answer for free-form questions (optional)
│     └─ generate/              LLM polish of listing copy as structured JSON (optional)
├─ components/                  UI kit, app shell, voice sheet, document editors
└─ lib/
   ├─ types.ts                  BusinessProfile, Workspace, deliverable types
   ├─ store.tsx                 React context + localStorage persistence (per-profile workspaces)
   ├─ ai/                       TALK + THINK
   │  ├─ engine.ts              conversation state machine
   │  ├─ copy.ts                every line Mohar says, in hi / en / mr
   │  ├─ lexicon.ts             number words, language detection, cities
   │  └─ provider.ts            server-only LLM provider (OpenAI-compatible or Anthropic)
   └─ services/                 THINK + DO (pure functions)
      ├─ profile.ts             getBusinessProfile(), updateBusinessProfile()
      ├─ growth.ts              recommendGrowthPaths()
      ├─ documents.ts           generateMarketplaceListing(), generateProductLabel(), generateFSSAIForm()
      ├─ pricing.ts             calculatePricing()
      ├─ deliverables.ts        approveDeliverable(), reopen, update with propagation
      ├─ saathi.ts              createSaathiTask(), updateTaskStatus()
      └─ planner.ts             next-action planner + journey stages
```

- **The UI, business logic and AI layers are separate.** Services are pure TypeScript with no React, so they can move to a server or a WhatsApp webhook unchanged.
- **Every module reads and writes the same `Workspace`**, keyed by business profile. Data is isolated per profile, and you can switch between the demo and your own business from the profile chip.
- **Documents are structured JSON** (`MarketplaceListing`, `ProductLabel`, `PricingInputs`, `FSSAIDraft`).

## Pricing model (illustrative, from the pitch deck)

| Item | ₹ per 500 g jar |
|---|---|
| Raw mango | 62 |
| Mustard oil | 38 |
| Spices and salt | 21 |
| Jar and label | 28 |
| Gas and labour | 35 |
| **True cost** | **184** |
| Local price → profit | 220 → **36** |
| Suggested online MRP | **299**: the lowest "…9" price leaving ≥20% after fees, never below local × 1.15 |
| Fees (10% commission rounded + ₹25 shipping) | 55 |
| **Online profit** | **60** |

All of these are calculated, not hard-coded. The fee rates are editable and labelled as estimates.

## Honesty rules built into the product

- Mohar's first message says it is an AI, and the chat header repeats it.
- No FSSAI number is ever invented. The label shows **"Pending registration"** until a valid 14-digit number is entered.
- Shelf life shows **"To be determined through appropriate shelf-life testing."**
- The FSSAI draft says **"AI-prepared draft. Verify all information before submission."** Food safety certification and shelf-life verification remain with FSSAI and accredited labs.
- Nothing is submitted to FSSAI, Amazon, Blinkit, Zepto or ONDC. The UI says so.
- Voice: the browser's speech-to-text is used where it exists, and demo voice notes are marked **SIMULATED**. Uploaded audio is not transcribed, and the UI says so.
- Premium checkout, follow-up calls, mentors, Saathis and B2B interest are all simulated and labelled.

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Framer Motion · Lucide icons · self-hosted Mukta (Devanagari + Latin) and Fraunces fonts. No database: state lives in `localStorage`, and the store is the only place that touches it.

## Setup

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
npm run typecheck
npm run test:engine  # headless conversation test
```

Requires Node 18.18+ (tested on Node 22).

## Environment variables (all optional)

Copy `.env.example` to `.env.local`. **With no variables, the app runs fully on the built-in engine.**

| Variable | Purpose |
|---|---|
| `AI_PROVIDER` | `openai-compatible`, `anthropic`, or empty / `none` |
| `AI_API_KEY` | Provider key. Read only on the server and never sent to the browser |
| `AI_MODEL` | e.g. `gpt-4o-mini`, `sarvam-m`, `claude-haiku-4-5` |
| `AI_BASE_URL` | For OpenAI-compatible providers, e.g. `https://api.sarvam.ai/v1`, `http://localhost:11434/v1` |

When an LLM is configured:

1. Free-form questions the engine can't answer go to `/api/chat`, along with the business memory. Replies carry a ✨ marker.
2. The listing's wording is polished through `/api/generate` as JSON, and facts are never changed.

The state machine stays in charge of onboarding either way.

## Deploy to Vercel

1. Push this repo to GitHub.
2. On vercel.com, choose **Add New → Project**, import the repo, and click **Deploy**. No settings or environment variables are needed.
3. (Optional) Add the `AI_*` variables in Project → Settings → Environment Variables, then redeploy.

## Known limitations

- Prototype persistence uses browser `localStorage`, so data is per device and per browser.
- No real WhatsApp Business API, Exotel, Sarvam or Bhashini, FSSAI, marketplace or payment integration. These are simulated and labelled.
- Speech-to-text depends on the browser (best in Chrome), and Marathi recognition quality varies.
- The deterministic engine understands common phrasings for the onboarding questions. Unusual phrasing may get "Sorry, I didn't quite get that", after which the user can retry, use a quick reply or skip.
- Marketplace fees are illustrative, not platform rate cards.
- The label layout is a draft and must be checked against current FSSAI labelling regulations before bulk printing.

## Future integrations

- **WhatsApp Business Cloud API** webhook → the same `processMessage()` engine (it's pure and server-safe)
- **Sarvam AI / Bhashini** for speech-to-text and text-to-speech in 22 languages, replacing the browser speech API
- **Exotel** for the scheduled follow-up calls behind Premium
- **Postgres / Supabase** per-profile storage in place of `localStorage`, plus auth by phone OTP
- **ONDC seller-app APIs** and marketplace listing feeds, used only after the maker approves
- **GS1 barcode** guidance, and photo upload with background clean-up for listings
- A Saathi verification and payout flow, and a B2B supplier-discovery portal for buyers
