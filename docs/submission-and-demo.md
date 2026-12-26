# ClubKit 提出準備（Cosmo Hacks 2026 / High School division）

締切: 2027-01-19 07:00 JST（2027-01-18 16:00 CST）。提出直前の最終確認は本人が1回行う。
Syntax Hacks へは課題も中核も違う別作品を出す（同一作品の二重提出はしない、2026-12-19本人決定）。

## Devpost 説明文ドラフト（英語）

### Inspiration
In my school choir club, absence notices go to a group chat and get buried.
Nobody knows who is absent today, or whether the leader saw it. Events happen
monthly, but how they are run lives only in seniors' memory — there is no
handover book, so know-how graduates every year. Club information is tied to a
chat stream and to people, so it disappears instead of accumulating.

### What it does
ClubKit is one web app entered with a club code — no accounts. Members send
structured absence notices (reason category only; details are visible only to the
advisor and the sender). Leaders and the advisor see one aggregated list, track
unconfirmed notices, and copy a ready-made reminder. Announcements are
highlighted so they don't scroll away; polls decide songs and dates; the event
calendar counts down to the next performance. The handover generator asks
role-by-role questions and accumulates each event's flow and reflection, then
generates a handover book and annual calendar. Extensions: club accounting
(receipt photo → check → save → print-ready report for the school) and a
festival wait-time board visitors open via QR code with no registration.

### How we built it
One Cloudflare Worker + D1 (SQLite), vanilla JS frontend with JA/EN toggle.
Separate codes per role (member/leader/advisor), stored as HMAC-SHA256
digests keyed with a server-side pepper,
server-side permission checks on every request. The wait board polls every
5 seconds — deliberately simpler than Durable Objects at this scale.

### Challenges
Designing permissions that are strict (absence details visible only to the advisor and the sender,
accounting staff-only, public board with zero personal data) without making
joining painful: one code, no account, no password.

### Accomplishments / What we learned
A working multi-role product with a one-tap demo club, built from a real
problem in my own club. Structuring information beats adding another chat.

### What's next
Receipt OCR with confirm-before-save, per-school report templates, LINE/push
reminders, and a real trial in my club measuring missed notices,
time-to-confirm, and handover gaps.

### AI disclosure
Muse (Meta AI agent) was used under my direction for implementation, testing,
deployment and documentation drafts; I set the concept, priorities and
constraints and review the results. DeepSeek (via Vibe CLI) gave second
opinions on architecture. The concept existed before the build period as an
idea brief (2026-12-05) and a contest entry sheet (submitted 2026-12-15,
idea stage, no code). All code in the repository was written during the
Cosmo Hacks build period; see commit history.

## デモ動画台本（2〜3分、冒頭で部門を言う）

1. (0:00) "Hi, I'm Tatsuya, High School division. This is ClubKit."
2. (0:10) 課題: グループチャットに埋もれる欠席連絡、引継ぎ書のない部活（10秒）
3. (0:25) デモをワンタップで開く → 部員として欠席連絡を送信、顧問に切り替えると理由が見える（20秒）
4. (0:45) 部長画面: 集約一覧に即表示、未確認バッジ、リマインド文コピー、確認済みにする（25秒）
5. (1:10) 連絡ハイライト・投票・カウントダウンを一瞬（15秒）
6. (1:25) 引継ぎ書: 質問に答える→記入率が上がる→イベント記録→引継ぎ書ダウンロード生成（45秒、山場）
7. (2:10) 会計の収支報告書と待ち時間ボード（QR公開）を一瞬（15秒）
8. (2:25) 技術とプライバシー: Worker+D1、役割別コード、詳細は顧問と送信者本人のみ、AI開示（20秒）
9. (2:45) 締め: "Club information should stay with the club."（5秒）

録画はライブ依存を避け、デモ（/demo.html、役割切替・架空データ）で収録する。実データ版デモ部活はデモ画面の「実データ版」から開ける。

## 提出チェックリスト

- [ ] Devpost プロフィール: division = High School、country 設定
- [ ] 公開GitHubリポジトリURL
- [ ] ライブURL（clubkit.mct-official.com）
- [ ] デモ動画2〜3分（冒頭で部門明示）— 無いと賞対象外
- [ ] 説明文（問題／解決策／AIツールの使い方の開示）
- [ ] ワークショップ: 録画視聴＋takeawayフォーム（締切2027-01-18 16:00 CST = 01-19 07:00 JST、1件+3点・最大21点＝7件）

## ワークショップ（2026-12-26 公式サイト確認）

録画はYouTubeチャンネル @cosmohacks2026 で公開予定（個別動画は未索引）。
ライブ参加が原則で、時差で参加できない場合はフォームに理由を書き、録画を見て
短いtakeawayを出す。開催済み6件＋最終日1件:

| ワークショップ | 開催（CST） | JST |
| --- | --- | --- |
| Formaloo | 12-19 14:00 | 12-20 05:00 |
| Momen | 12-19 21:00 | 12-20 12:00 |
| Defold | 12-20 10:30 | 12-21 01:30 |
| GradBuddy（進路を最適化問題として） | 12-20 12:30 | 12-21 03:30 |
| IMC FRC 4191（FRCでのAI活用） | 12-20 14:30 | 12-21 05:30 |
| Building with AI（Satyam Sharma） | 12-20 16:00 | 12-21 07:00 |
| Thunderstrike FTC 33535（機械設計） | 2027-01-18 10:30 | 01-19 01:30 |

大半が日本の深夜〜早朝で、時差理由は正当。takeawayは本人が録画を見たうえで
書く（下書き補助は可、未視聴で提出しない）。フォームの場所はDevpost/Discord側で要確認。
- [ ] 提出直前の最終確認（本人）
