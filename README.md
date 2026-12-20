# ClubKit — 部活運営スイート / Club Operations Suite

**Cosmo Hacks 2026 (build period: December 19, 2026 – January 18, 2027) — High School division**

> 連絡が、流れて消えない。引継ぎが、人に紐づいて消えない。
> Club messages shouldn't scroll away and vanish. Know-how shouldn't graduate with the seniors who hold it.

Live: https://clubkit.mct-official.com （「デモ部活を試す / Try the demo club」で、役割を切り替えて触れる登録不要のデモが開きます。実データで動くデモ部活はデモ画面の「実データ版」から）

## The problem

In my school choir club, absence notices go to a group LINE chat, where they get
buried under small talk: nobody knows who is absent today, or whether the leader
even saw the message. Events happen about once a month, but how each event is
run — and how each officer role works — lives only in individual memory. There
is no handover book, so every year the club re-learns the same lessons.

The common structure: **club information is tied to a chat stream and to
individual people, so it disappears instead of accumulating.**

## The solution

One web app, entered with a club code (no accounts), with separate screens and
permissions per role (member / leader / advisor / public visitor):

1. **Attendance & communication （出欠・報連相）** — structured absence form
   (reason *category* required, details optional and visible only to the
   advisor and the sender), one aggregated list for leaders/advisor,
   unconfirmed tracking with a copy-ready reminder text, highlighted
   announcements that don't scroll away,
   polls, and an event calendar with countdown.
2. **Handover book generator （引継ぎ書ジェネレータ）** — role-by-role guided
   questions (no blank page), plus a running log of each event's flow and
   reflection. Generates a handover book + annual calendar as Markdown.
3. **Club accounting （部活会計， extension)** — photograph a receipt, check,
   save; print-ready income/expense report for the school.
4. **Festival wait-time board （文化祭待ち時間ボード， extension)** — staff tap
   to update; visitors open a public, read-only board via QR code, no
   registration, no personal data.

Privacy by design: minimal personal data, absence details visible only to
the advisor and the sender, accounting staff-only, public board carries no
personal data.

## Tech

- Cloudflare Workers (one Worker serves the API + static assets) + D1 (SQLite)
- Vanilla HTML/CSS/JS frontend, no build step; JA/EN toggle
- Role codes: separate codes for member / leader / advisor, stored as
  HMAC-SHA256 digests keyed with a server-side pepper (`v2:` format, the
  pepper itself is never stored in the repo or DB); server-side role checks
  on every request; HttpOnly session cookies; join rate limiting; audit log
- Wait board uses short polling (5 s) — deliberately not Durable Objects:
  at festival scale polling is simpler, cheaper, and robust

Run locally:

```bash
npx wrangler d1 execute clubkit --local --file=schema.sql
npx wrangler dev
```

## Verification demo sandbox

The landing demo button opens `/demo`, a self-contained interactive
demo with role switching (member / leader / advisor) and dummy data.
From there, "実データ版" (`/?demo=real`) creates a real seeded demo club:
`POST /api/demo` creates a fresh, seeded demo club (isolated from real clubs)
and returns member / leader / advisor codes, so anyone — including an
independent verifier — can exercise every role without touching real data.
`POST /api/demo/reset` (demo-club session only) wipes that demo club back to
its seeded state; demo clubs older than 7 days are purged automatically.
See `docs/verification.md` for the step-by-step verification procedure.

## Disclosure （開示）

### AI tools and how they were used / AIツールの使い方

- **Muse (Meta AI agent)** was used as a development agent under my direction:
  implementing code, running tests, deploying, and drafting documentation.
  I set the concept, priorities and constraints, and review the result.
  （構想・優先順位・制約は本人が決め、実装・検証・デプロイ・文書下書きに
  AIエージェントを補助として使用。設計判断と最終確認は本人が行う。）
- **DeepSeek (via Vibe CLI)** was used for second opinions on architecture
  decisions (e.g. D1 vs KV/Durable Objects, role-code design, privacy scope).
- **GPT-6.3 Astra (via Arena)** generated the form of the interactive demo
  page (`public/demo.html`) from a dummy-data-only brief on 2026-12-20;
  it was adapted to ClubKit branding/content and verified (external
  requests, mobile/desktop rendering, role-visibility flow) before use.
  （デモページの形はArena経由でGPT-6.3 Astraがダミーデータ指定で生成し、
  ClubKit向けに適応・検証して採用。実データや個人情報は渡していない。）
- No AI-generated third-party assets (images/music) are used in the app.

### What existed before the hackathon period / 既存だったもの

- The *concept* only: an idea brief (2026-12-05) and an entry sheet submitted
  to the 全国情報教育コンテスト (National Information Education Contest,
  received 2026-12-15, receipt no. 1097) describing ClubKit at idea stage.
  **No code, design assets, or content existed before 2026-12-20 01:00 JST**
  (the start of the Cosmo Hacks build period).

### What was built during the period / 期間中に作ったもの

- Everything in this repository: Worker API, D1 schema, frontend, demo seed
  data, documentation. See the commit history — the first commit is after
  2026-12-20 01:00 JST.

## Roadmap

- Receipt OCR (browser-side, confirm-before-save) for accounting
- Per-school report templates
- Push/LINE notification integration for unconfirmed absences
- Trial in my own club and measurement: missed-notice count, time-to-confirm,
  handover gaps
