"use strict";
/* ClubKit frontend — vanilla JS, no build step. JA/EN toggle. */

const STRINGS = {
ja: {
brandSub: "部活運営スイート", logout: "ログアウト", loading: "読み込み中…",
heroTitle: "連絡が、流れて消えない。",
heroLead: "欠席連絡はグループチャットの雑談に埋もれ、引継ぎは担当者の記憶と一緒に卒業していく。ClubKitは部活の情報を部に蓄積し、集約一覧・引継ぎ書・報告書・公開ボードの形に変換します。",
tryDemo: "デモ部活を試す（登録不要）", haveCode: "部活コードを持っている",
point1: "入室は部活コードだけ。アカウント作成なし",
point2: "欠席理由はカテゴリのみ必須、詳細は顧問と送信者本人だけに表示",
point3: "役割（部員／部長／顧問／来場者）ごとに画面と権限を分離",
f1Title: "出欠・報連相",
f1Body: "休む連絡を構造化フォームで受付。部長・顧問は当日の欠席者を集約一覧で確認し、未確認はリマインド文をコピーして送れます。重要な連絡はハイライト、曲目や日程は投票、イベントはカウントダウン表示。",
f2Title: "引継ぎ書ジェネレータ",
f2Body: "白紙に書かせず、役職ごとの質問に答えるだけ。月1回ほどのイベントの動き方と振り返りも蓄積し、引継ぎ書と行事カレンダーを生成します。",
f3Title: "部活会計",
f3Body: "レシート写真を撮って、確認して保存。学校にそのまま出せる印刷形式の収支報告書を生成します。",
f4Title: "文化祭 待ち時間ボード",
f4Body: "スタッフがタップするだけで、QRコードで開く公開ボードが更新されます。来場者は登録不要・読み取り専用。",
joinTitle: "部活コードで入室", codeLabel: "部活コード", yourName: "あなたの名前",
partLabel: "パート／担当（任意）", joinBtn: "入室する",
joinNote: "部員・部長・顧問でコードが分かれています。渡されたコードを入れてください。",
createTitle: "新しい部活を作る", clubName: "部活名", schoolName: "学校名（任意）",
yourName2: "あなたの名前（部長として登録）", partLabel2: "パート／担当（任意）",
createBtn: "作成してコードを発行",
boardKicker: "待ち時間ボード", boardFoot: "自動で更新されます。登録は不要です。",
codesTitle: "部活コードを発行しました",
codesNote: "安全のため、コードはこの画面と再発行直後しか表示されません。コピーして役割ごとに渡してください。紛失・漏洩したら設定から再発行できます（古いコードは使えなくなります）。",
codesClose: "保存しました。始める",
footerNote: "部活の情報が「人に紐づいて消える」状態をなくす。",
roleMember: "部員", roleLeader: "部長・役職", roleAdvisor: "顧問",
tabHome: "ホーム", tabAbsence: "出欠連絡", tabHandover: "引継ぎ書",
tabMoney: "会計", tabWait: "待ち時間", tabSettings: "設定",
daysTo: "まであと", days: "日", today: "今日",
notices: "連絡事項", pinned: "重要", noNotices: "連絡はまだありません。",
addNotice: "連絡を追加", noticeTitle: "タイトル", noticeBody: "本文（任意）",
pinIt: "重要としてハイライト", post: "投稿", del: "削除",
events: "イベントカレンダー", noEvents: "予定はまだありません。", addEvent: "イベントを追加",
eventTitle: "イベント名", date: "日付", place: "場所（任意）", note: "メモ（任意）",
polls: "投票", noPolls: "投票はまだありません。", addPoll: "投票を作る",
pollQuestion: "質問", pollOptions: "選択肢（1行に1つ）", votes: "票", anonymous: "匿名投票",
todayAbsences: "今日・明日の欠席", unconfirmed: "未確認", confirmed: "確認済み", pending: "未確認",
absenceForm: "休む連絡をする", category: "理由カテゴリ（必須）",
detail: "詳細（任意・顧問と送信者本人だけに表示）", sendAbsence: "送信する",
absenceSent: "欠席連絡を送信しました。部長・顧問の一覧に表示されます。",
myAbsences: "あなたの連絡", allAbsences: "欠席連絡の集約一覧",
noAbsences: "欠席連絡はありません。", confirm: "確認済みにする",
reminder: "リマインド文をコピー", copied: "コピーしました",
handoverTitle: "引継ぎ書ジェネレータ", handoverLead: "役職ごとに質問へ答えると、引継ぎ書が育ちます。イベントの動き方と振り返りも蓄積しましょう。",
roleName: "役職名", save: "保存", saved: "保存しました", progress: "記入率",
downloadDoc: "引継ぎ書をダウンロード（Markdown）",
handoverStaffOnly: "引継ぎ回答の編集は部長・顧問のみです（閲覧は全員できます）。",
eventRecords: "イベントの記録", addRecord: "記録を追加",
flow: "動き方（集合〜撤収）", reflection: "振り返り", noRecords: "記録はまだありません。",
moneyTitle: "部活会計", income: "収入", expense: "支出", balance: "残高",
addEntry: "記録を追加", kind: "種別", amount: "金額（円）", memo: "用途・メモ",
receipt: "レシート写真（任意）", printReport: "収支報告書を印刷",
reportTitle: "収支報告書", staffOnly: "会計は部長・顧問のみ閲覧できます。",
waitTitle: "文化祭 待ち時間ボード", waitLead: "スタッフがタップすると、公開ボードに即時反映されます。",
addSpot: "展示・模擬店を追加", spotName: "名前", publicLink: "公開ボードのリンク（QRコード用）",
copyLink: "リンクをコピー", min: "分", noWait: "待ちなし",
qrCaption: "QRコードを読み取ると公開ボードが開きます（登録不要）",
settingsTitle: "設定", regen: "再発行", regenNote: "再発行すると古いコードは使えなくなります。",
privacyTitle: "プライバシー設計",
privacyBody: "欠席理由はカテゴリのみ必須で、詳細は顧問と送信者本人だけに表示されます（部長・他の部員には表示されません）。公開ボードには個人情報を出しません。来場者は登録不要です。",
privacyNote: "入力された名前・パート／担当・学校名は、部活内の出欠・連絡・引継ぎのためにのみ使われ、部活のメンバー・部長・顧問以外には表示されません。欠席理由の詳細は顧問と送信者本人だけに表示されます。公開ボードに個人情報は出ません。",
privacyLink: "プライバシーポリシー",
demoNote: "これはデモ部活です。自由に触ってください（データはこのデモ専用です）。",
errorGeneric: "エラーが発生しました。もう一度お試しください。",
copyCode: "コピー",
errCodeNotFound: "部活コードが見つかりません。文字の読み違いがないか確認して、もう一度入力してください。",
errCodeNameRequired: "部活コードと名前を入力してください。",
errTooMany: "試行回数が多すぎます。しばらく待ってからもう一度お試しください。",
codesSettingsNote: "コードは安全のため再表示できません（ハッシュのみ保存）。紛失・漏洩した場合は再発行してください。再発行すると古いコードは使えなくなり、その役割で入室済みの他の端末はログアウトされます。",
viewPhoto: "写真を見る",
},
en: {
brandSub: "Club Operations Suite", logout: "Log out", loading: "Loading…",
heroTitle: "Club messages shouldn't scroll away and vanish.",
heroLead: "Absence notices get buried in group-chat small talk, and know-how graduates with the seniors who hold it. ClubKit accumulates a club's information in the club itself — as an aggregated list, a handover book, a report, and a public board.",
tryDemo: "Try the demo club (no sign-up)", haveCode: "I have a club code",
point1: "Join with a club code only. No accounts.",
point2: "Absence reason = category only; details are shown to the advisor and the sender alone",
point3: "Separate screens and permissions per role (member / leader / advisor / visitor)",
f1Title: "Attendance & communication",
f1Body: "Structured absence form; leaders and the advisor see one aggregated list, with copy-ready reminders for unconfirmed notices. Highlighted announcements, polls for songs and dates, and an event countdown.",
f2Title: "Handover book generator",
f2Body: "No blank page: answer role-by-role questions. Monthly event flows and reflections accumulate into a generated handover book and annual calendar.",
f3Title: "Club accounting",
f3Body: "Photograph a receipt, check it, save it. Generate a print-ready income/expense report for the school.",
f4Title: "Festival wait-time board",
f4Body: "Staff tap to update; visitors open the public board from a QR code. No registration, read-only.",
joinTitle: "Join with a club code", codeLabel: "Club code", yourName: "Your name",
partLabel: "Part / role (optional)", joinBtn: "Join",
joinNote: "Members, leaders and the advisor each have their own code. Enter the one you were given.",
createTitle: "Create a new club", clubName: "Club name", schoolName: "School (optional)",
yourName2: "Your name (registered as leader)", partLabel2: "Part / role (optional)",
createBtn: "Create & issue codes",
boardKicker: "Wait times", boardFoot: "Updates automatically. No registration needed.",
codesTitle: "Your club codes",
codesNote: "For safety, codes are shown only here and right after regeneration. Copy each code and hand it to the right role. If one is lost or leaks, regenerate it in Settings (the old code stops working).",
codesClose: "Saved. Let's start",
footerNote: "So club know-how stops disappearing with the people who hold it.",
roleMember: "Member", roleLeader: "Leader", roleAdvisor: "Advisor",
tabHome: "Home", tabAbsence: "Absence", tabHandover: "Handover",
tabMoney: "Accounting", tabWait: "Wait board", tabSettings: "Settings",
daysTo: "in", days: "days", today: "Today",
notices: "Announcements", pinned: "Important", noNotices: "No announcements yet.",
addNotice: "Add announcement", noticeTitle: "Title", noticeBody: "Body (optional)",
pinIt: "Highlight as important", post: "Post", del: "Delete",
events: "Event calendar", noEvents: "No events yet.", addEvent: "Add event",
eventTitle: "Event name", date: "Date", place: "Place (optional)", note: "Note (optional)",
polls: "Polls", noPolls: "No polls yet.", addPoll: "Create poll",
pollQuestion: "Question", pollOptions: "Options (one per line)", votes: "votes", anonymous: "Anonymous",
todayAbsences: "Absences today & tomorrow", unconfirmed: "unconfirmed", confirmed: "Confirmed", pending: "Unconfirmed",
absenceForm: "Send an absence notice", category: "Reason category (required)",
detail: "Details (optional, advisor and sender only)", sendAbsence: "Send",
absenceSent: "Absence notice sent. It now appears in the leaders' list.",
myAbsences: "Your notices", allAbsences: "All absence notices (aggregated)",
noAbsences: "No absence notices.", confirm: "Mark confirmed",
reminder: "Copy reminder text", copied: "Copied",
handoverTitle: "Handover book generator", handoverLead: "Answer questions per role and the handover book grows. Record each event's flow and reflection too.",
roleName: "Role name", save: "Save", saved: "Saved", progress: "Completion",
downloadDoc: "Download handover book (Markdown)",
handoverStaffOnly: "Only leaders and the advisor can edit handover answers (everyone can read).",
eventRecords: "Event records", addRecord: "Add record",
flow: "Flow (meet-up to teardown)", reflection: "Reflection", noRecords: "No records yet.",
moneyTitle: "Club accounting", income: "Income", expense: "Expenses", balance: "Balance",
addEntry: "Add entry", kind: "Type", amount: "Amount (JPY)", memo: "Purpose / memo",
receipt: "Receipt photo (optional)", printReport: "Print report",
reportTitle: "Income & Expense Report", staffOnly: "Accounting is visible to leaders and the advisor only.",
waitTitle: "Festival wait-time board", waitLead: "Staff taps update the public board instantly.",
addSpot: "Add a spot", spotName: "Name", publicLink: "Public board link (for QR code)",
copyLink: "Copy link", min: "min", noWait: "No wait",
qrCaption: "Scan the QR code to open the public board (no registration)",
settingsTitle: "Settings", regen: "Regenerate", regenNote: "Regenerating invalidates the old code.",
privacyTitle: "Privacy by design",
privacyBody: "Absence reasons are category-only; details go to the advisor and the sender alone (not to leaders or other members). The public board carries no personal data, and visitors never register.",
privacyNote: "Your name, part / role and school name are used only for attendance, communication and handover within your club, and are never shown to anyone outside the club's members, leaders and advisor. Absence-reason details are shown to the advisor and the sender alone. No personal information appears on the public board.",
privacyLink: "Privacy Policy",
demoNote: "This is a demo club. Poke around freely — the data belongs to this demo only.",
errorGeneric: "Something went wrong. Please try again.",
copyCode: "Copy",
errCodeNotFound: "Club code not found. Check each character and try again.",
errCodeNameRequired: "Enter the club code and your name.",
errTooMany: "Too many attempts. Wait a while and try again.",
codesSettingsNote: "Codes cannot be shown again for safety (only hashes are stored). If a code is lost or leaks, regenerate it; the old code stops working and other signed-in devices of that role are signed out.",
viewPhoto: "View photo",
},
};

let lang = localStorage.getItem("ck_lang") ||
(navigator.language && navigator.language.startsWith("ja")? "ja": "en");
const t = (key) => (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.ja[key] || key;
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s?? "").replace(/[&<>"']/g, (c) =>
({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

let state = { dash: null, handover: null, ledger: null, tab: "home", handoverRole: ""};

async function api(path, options = {}) {
const res = await fetch(path, {
headers: { "content-type": "application/json"},
...options,
body: options.body? JSON.stringify(options.body): undefined,
});
const data = await res.json().catch(() => ({}));
if (!res.ok) {
const byCode = { code_not_found: "errCodeNotFound",
code_name_required: "errCodeNameRequired", too_many_attempts: "errTooMany"};
throw new Error(byCode[data.code]? t(byCode[data.code]): (data.error || t("errorGeneric")));
}
return data;
}
function toast(msg) {
const el = $("#toast");
el.textContent = msg;
el.classList.remove("hidden");
setTimeout(() => el.classList.add("hidden"), 2600);
}
function applyStaticStrings() {
document.documentElement.lang = lang;
document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t);});
$("#langToggle").textContent = lang === "ja"? "EN": "日本語";
}
function roleLabel(role) {
return t(role === "advisor"? "roleAdvisor": role === "leader"? "roleLeader": "roleMember");
}
function isStaff() {
return state.dash && (state.dash.me.role === "leader" || state.dash.me.role === "advisor");
}
function daysUntil(dateStr) {
const today = new Date(state.dash.today + "T00:00:00");
const target = new Date(dateStr + "T00:00:00");
return Math.round((target - today) / 86400000);
}

/* ---------- landing ---------- */
function showLanding(error, formId) {
$("#loading").classList.add("hidden");
$("#clubApp").classList.add("hidden");
$("#board").classList.add("hidden");
$("#landing").classList.remove("hidden");
$("#logoutBtn").classList.add("hidden");
if (error) {
const el = formId? document.querySelector(`#${formId} .form-error`): $("#landingError");
if (el) { el.textContent = error; el.classList.remove("hidden");}
}
}
function showCodes(codes) {
const rows = [
["member", t("roleMember")], ["leader", t("roleLeader")], ["advisor", t("roleAdvisor")],
].map(([key, label]) =>
`<div class="code-row"><span class="c-role">${esc(label)}</span><span class="c-value">${esc(codes[key])}</span><button class="small-btn" type="button" data-copy-code="${esc(codes[key])}">${esc(t("copyCode"))}</button></div>`
).join("");
$("#codesList").innerHTML = rows;
document.querySelectorAll("[data-copy-code]").forEach((btn) =>
btn.addEventListener("click", async () => {
await navigator.clipboard.writeText(btn.dataset.copyCode).catch(() => {});
toast(t("copied"));
}));
$("#codesModal").classList.remove("hidden");
}

/* ---------- public board ---------- */
async function showBoard(token) {
$("#loading").classList.add("hidden");
$("#landing").classList.add("hidden");
$("#clubApp").classList.add("hidden");
$("#board").classList.remove("hidden");
const render = async () => {
try {
const data = await api("/api/board/" + encodeURIComponent(token));
$("#boardClubName").textContent = data.club.name;
$("#boardSchool").textContent = data.club.school || "";
$("#boardSpots").innerHTML = data.spots.length
? data.spots.map((s) => `
<div class="board-spot">
<div><div class="b-name">${esc(s.name)}</div>
${s.note? `<div class="muted">${esc(s.note)}</div>`: ""}</div>
<div class="b-wait">${s.wait_min === 0? esc(t("noWait")): `${s.wait_min}<small> ${esc(t("min"))}</small>`}</div>
</div>`).join("")
: `<p class="empty center">${esc(t("noEvents"))}</p>`;
} catch (e) {
$("#boardSpots").innerHTML = `<p class="error center">${esc(e.message)}</p>`;
}
};
await render();
setInterval(render, 5000);
}

/* ---------- club app ---------- */
async function loadDashboard() {
state.dash = await api("/api/dashboard");
renderApp();
}
function renderApp() {
$("#loading").classList.add("hidden");
$("#landing").classList.add("hidden");
$("#board").classList.add("hidden");
$("#clubApp").classList.remove("hidden");
$("#logoutBtn").classList.remove("hidden");
const d = state.dash;
$("#clubName").textContent = d.club.name + (d.club.school? ` — ${d.club.school}`: "");
$("#meLine").innerHTML =
`${esc(d.me.name)}${d.me.part? " · " + esc(d.me.part): ""} <span class="chip role">${esc(roleLabel(d.me.role))}</span>` +
(d.club.isDemo? `<br>${esc(t("demoNote"))}`: "");
const next = d.events.find((e) => daysUntil(e.date) >= 0);
const cd = $("#countdown");
if (next) {
const days = daysUntil(next.date);
cd.classList.remove("hidden");
cd.innerHTML = `<div class="cd-days">${days === 0? esc(t("today")): days}</div>
<div class="cd-label">${days === 0? "": esc(t("days")) + " · "}${esc(next.title)} (${esc(next.date)})</div>`;
} else cd.classList.add("hidden");

const tabs = [
["home", t("tabHome")],
["absence", t("tabAbsence") + (d.unconfirmed? `<span class="badge">${d.unconfirmed}</span>`: "")],
["handover", t("tabHandover")],
["money", t("tabMoney")],
["wait", t("tabWait")],
...(isStaff()? [["settings", t("tabSettings")]]: []),
];
$("#tabs").innerHTML = tabs.map(([key, label]) =>
`<button class="tab-btn ${state.tab === key? "active": ""}" data-tab="${key}" role="tab">${label}</button>`
).join("");
document.querySelectorAll("[data-tab]").forEach((btn) =>
btn.addEventListener("click", () => { state.tab = btn.dataset.tab; renderApp();}));

const panels = { home: renderHome, absence: renderAbsence, handover: renderHandover,
money: renderMoney, wait: renderWait, settings: renderSettings};
(panels[state.tab] || renderHome)();
}

function noticeHtml(n) {
return `<div class="notice ${n.pinned? "pinned": ""}">
<div class="n-title">${n.pinned? `<span class="pin-mark">★ ${esc(t("pinned"))}</span> `: ""}${esc(n.title)}</div>
${n.body? `<div class="n-body">${esc(n.body)}</div>`: ""}
<div class="n-meta">${esc(n.author)} · ${esc((n.created_at || "").slice(0, 10))}
${isStaff()? ` · <button class="small-btn danger" data-del-notice="${n.id}">${esc(t("del"))}</button>`: ""}</div>
</div>`;
}
function absenceRow(a) {
return `<div class="row-item">
<div class="row-main">
<div class="row-title">${esc(a.date)} · ${esc(a.member_name)}${a.part? ` (${esc(a.part)})`: ""}</div>
<div class="row-sub">${esc(a.category)}${a.detail? " — " + esc(a.detail): ""}</div>
</div>
<div style="display:flex;gap:.4rem;align-items:center">
<span class="chip ${a.status}">${esc(a.status === "confirmed"? t("confirmed"): t("pending"))}</span>
${isStaff() && a.status === "pending"
? `<button class="small-btn solid" data-confirm="${a.id}">${esc(t("confirm"))}</button>`: ""}
</div>
</div>`;
}

function renderHome() {
const d = state.dash;
const soon = d.absences.filter((a) => daysUntil(a.date) >= 0 && daysUntil(a.date) <= 1);
$("#tabPanels").innerHTML = `<div class="panel"><div class="panel-grid">
<div>
<div class="section-card"><h2>${esc(t("notices"))}</h2>
${d.announcements.length? d.announcements.map(noticeHtml).join(""): `<p class="empty">${esc(t("noNotices"))}</p>`}
${isStaff()? `<details class="add-box"><summary>${esc(t("addNotice"))}</summary>
<form id="noticeForm" class="inline-form" style="margin-top:.8rem">
<input name="title" required maxlength="120" placeholder="${esc(t("noticeTitle"))}">
<textarea name="body" rows="2" maxlength="1000" placeholder="${esc(t("noticeBody"))}"></textarea>
<label style="margin:0;font-weight:600"><input type="checkbox" name="pinned" style="width:auto"> ${esc(t("pinIt"))}</label>
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>`: ""}
</div>
<div class="section-card"><h2>${esc(t("polls"))}</h2>
${d.polls.length? d.polls.map((p) => {
const total = p.counts.reduce((s, n) => s + n, 0);
return `<div style="margin-bottom:1.2rem"><div class="row-title">${esc(p.question)}
${p.anonymous? `<span class="chip role">${esc(t("anonymous"))}</span>`: ""}</div>
${p.options.map((opt, i) => `
<div class="poll-option">
<button class="small-btn" data-vote="${p.id}:${i}" style="text-align:left">
${p.myVote === i? "✓ ": ""}${esc(opt)} — ${p.counts[i]} ${esc(t("votes"))}</button>
<div class="poll-bar-wrap"><div class="poll-bar" style="width:${total? Math.round(p.counts[i] / total * 100): 0}%"></div></div>
</div>`).join("")}
</div>`;
}).join(""): `<p class="empty">${esc(t("noPolls"))}</p>`}
${isStaff()? `<details class="add-box"><summary>${esc(t("addPoll"))}</summary>
<form id="pollForm" class="inline-form" style="margin-top:.8rem">
<input name="question" required maxlength="160" placeholder="${esc(t("pollQuestion"))}">
<textarea name="options" required rows="3" placeholder="${esc(t("pollOptions"))}"></textarea>
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>`: ""}
</div>
</div>
<div>
${isStaff()? `<div class="section-card"><h2>${esc(t("todayAbsences"))}
${d.unconfirmed? `<span class="chip pending">${d.unconfirmed} ${esc(t("unconfirmed"))}</span>`: ""}</h2>
${soon.length? soon.map(absenceRow).join(""): `<p class="empty">${esc(t("noAbsences"))}</p>`}
${d.unconfirmed? `<button class="secondary-btn" id="reminderBtn" style="margin-top:.8rem">${esc(t("reminder"))}</button>`: ""}
</div>`: ""}
<div class="section-card"><h2>${esc(t("events"))}</h2>
${d.events.length? d.events.map((e) => {
const days = daysUntil(e.date);
return `<div class="row-item"><div class="row-main">
<div class="row-title">${esc(e.title)}</div>
<div class="row-sub">${esc(e.date)}${e.place? " · " + esc(e.place): ""}${e.note? " · " + esc(e.note): ""}</div>
</div><span class="chip role">${days === 0? esc(t("today")): `${days} ${esc(t("days"))}`}</span>
${isStaff()? `<button class="small-btn danger" data-del-event="${e.id}">${esc(t("del"))}</button>`: ""}</div>`;
}).join(""): `<p class="empty">${esc(t("noEvents"))}</p>`}
${isStaff()? `<details class="add-box"><summary>${esc(t("addEvent"))}</summary>
<form id="eventForm" class="inline-form" style="margin-top:.8rem">
<input name="title" required maxlength="120" placeholder="${esc(t("eventTitle"))}">
<div class="cols"><input name="date" type="date" required>
<input name="place" maxlength="80" placeholder="${esc(t("place"))}"></div>
<input name="note" maxlength="300" placeholder="${esc(t("note"))}">
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>`: ""}
</div>
</div>
</div></div>`;
bindCommon();
const nf = $("#noticeForm");
if (nf) nf.addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(nf);
await api("/api/announcements", { method: "POST", body: {
title: f.get("title"), body: f.get("body"), pinned:!!f.get("pinned")}});
await loadDashboard();
});
const pf = $("#pollForm");
if (pf) pf.addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(pf);
await api("/api/polls", { method: "POST", body: {
question: f.get("question"),
options: String(f.get("options")).split("\n").map((s) => s.trim()).filter(Boolean)}});
await loadDashboard();
});
const ef = $("#eventForm");
if (ef) ef.addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(ef);
await api("/api/events", { method: "POST", body: {
title: f.get("title"), date: f.get("date"), place: f.get("place"), note: f.get("note")}});
await loadDashboard();
});
const rb = $("#reminderBtn");
if (rb) rb.addEventListener("click", async () => {
const pending = state.dash.absences.filter((a) => a.status === "pending");
const text = lang === "ja"
? `未確認の欠席連絡が${pending.length}件あります。\n` +
pending.map((a) => `・${a.date} ${a.member_name}（${a.category}）`).join("\n") +
`\n確認したらClubKitで「確認済み」にしてください。`
: `[ClubKit reminder] ${pending.length} unconfirmed absence notice(s):\n` +
pending.map((a) => `- ${a.date} ${a.member_name} (${a.category})`).join("\n") +
`\nPlease mark them confirmed in ClubKit.`;
await navigator.clipboard.writeText(text).catch(() => {});
toast(t("copied"));
});
}

function renderAbsence() {
const d = state.dash;
const categories = lang === "ja"
? ["体調不良", "家庭の事情", "学校行事・試験", "通院", "その他"]
: ["Sick", "Family", "School event / exam", "Medical appointment", "Other"];
$("#tabPanels").innerHTML = `<div class="panel"><div class="panel-grid">
<div class="section-card"><h2>${esc(t("absenceForm"))}</h2>
<form id="absenceForm" class="inline-form">
<label><span>${esc(t("date"))}</span><input name="date" type="date" required value="${esc(d.today)}"></label>
<label><span>${esc(t("category"))}</span>
<select name="category">${categories.map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
<label><span>${esc(t("detail"))}</span><textarea name="detail" rows="2" maxlength="300"></textarea></label>
<button class="primary-btn" type="submit">${esc(t("sendAbsence"))}</button>
</form>
</div>
<div class="section-card"><h2>${esc(isStaff()? t("allAbsences"): t("myAbsences"))}</h2>
${d.absences.length? d.absences.map(absenceRow).join(""): `<p class="empty">${esc(t("noAbsences"))}</p>`}
</div>
</div></div>`;
bindCommon();
$("#absenceForm").addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(e.target);
await api("/api/absences", { method: "POST", body: {
date: f.get("date"), category: f.get("category"), detail: f.get("detail")}});
toast(t("absenceSent"));
await loadDashboard();
});
}

async function renderHandover() {
if (!state.handover) state.handover = await api("/api/handover");
const h = state.handover;
const roles = [...new Set(h.answers.map((a) => a.role_name))];
if (!state.handoverRole) state.handoverRole = roles[0] || (lang === "ja"? "部長": "President");
const role = state.handoverRole;
const answered = h.questions.filter((q) =>
h.answers.some((a) => a.role_name === role && a.question_key === q.key && a.answer.trim())).length;
const pct = Math.round(answered / h.questions.length * 100);
$("#tabPanels").innerHTML = `<div class="panel">
<div class="section-card"><h2>${esc(t("handoverTitle"))}</h2>
<p class="muted">${esc(t("handoverLead"))}</p>
${isStaff()? "": `<p class="muted">${esc(t("handoverStaffOnly"))}</p>`}
<div class="inline-form" style="grid-template-columns:1fr auto;align-items:end">
<label style="margin:0"><span>${esc(t("roleName"))}</span>
<input id="handoverRole" list="roleList" value="${esc(role)}" maxlength="60">
<datalist id="roleList">${roles.map((r) => `<option value="${esc(r)}">`).join("")}</datalist></label>
<button class="secondary-btn" id="roleSwitch" type="button">${esc(t("save"))} / OK</button>
</div>
<p style="margin:1rem 0.4rem"><strong>${esc(t("progress"))}: ${answered}/${h.questions.length} (${pct}%)</strong></p>
<div class="progress-wrap"><div class="progress-bar" style="width:${pct}%"></div></div>
<div style="margin-top:1.2rem">
${h.questions.map((q) => {
const a = h.answers.find((x) => x.role_name === role && x.question_key === q.key);
return `<div class="handover-q">
<div class="q-text">Q. ${esc(lang === "ja"? q.ja: q.en)}</div>
<textarea data-answer="${q.key}" maxlength="2000" ${isStaff()? "": "readonly"}>${esc(a? a.answer: "")}</textarea>
<div style="margin-top:.4rem;display:flex;gap:.6rem;align-items:center">
${isStaff()? `<button class="small-btn solid" data-save-answer="${q.key}">${esc(t("save"))}</button>`: ""}
${a? `<span class="muted" style="font-size:.82rem">${esc(a.author)} · ${esc((a.updated_at || "").slice(0, 10))}</span>`: ""}
</div></div>`;
}).join("")}
</div>
<button class="primary-btn" id="downloadDoc" type="button">${esc(t("downloadDoc"))}</button>
</div>
<div class="section-card"><h2>${esc(t("eventRecords"))}</h2>
${h.records.length? h.records.map((r) => `
<div class="notice"><div class="n-title">${esc(r.event_date)} ${esc(r.event_title)}</div>
<div class="n-body"><strong>${esc(t("flow"))}:</strong> ${esc(r.flow)}</div>
<div class="n-body"><strong>${esc(t("reflection"))}:</strong> ${esc(r.reflection)}</div>
<div class="n-meta">${esc(r.author)}</div></div>`).join("")
: `<p class="empty">${esc(t("noRecords"))}</p>`}
<details class="add-box"><summary>${esc(t("addRecord"))}</summary>
<form id="recordForm" class="inline-form" style="margin-top:.8rem">
<div class="cols"><input name="eventTitle" required maxlength="120" placeholder="${esc(t("eventTitle"))}">
<input name="eventDate" type="date"></div>
<textarea name="flow" rows="2" maxlength="2000" placeholder="${esc(t("flow"))}"></textarea>
<textarea name="reflection" rows="2" maxlength="2000" placeholder="${esc(t("reflection"))}"></textarea>
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>
</div>
</div>`;
$("#roleSwitch").addEventListener("click", () => {
state.handoverRole = $("#handoverRole").value.trim() || state.handoverRole;
renderHandover();
});
document.querySelectorAll("[data-save-answer]").forEach((btn) =>
btn.addEventListener("click", async () => {
const key = btn.dataset.saveAnswer;
const answer = document.querySelector(`[data-answer="${key}"]`).value;
await api("/api/handover/answers", { method: "POST", body: {
roleName: state.handoverRole, questionKey: key, answer}});
state.handover = await api("/api/handover");
toast(t("saved"));
renderHandover();
}));
$("#downloadDoc").addEventListener("click", async () => {
const res = await fetch("/api/handover/document");
const text = await res.text();
const a = document.createElement("a");
a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown"}));
a.download = "clubkit-handover.md";
a.click();
URL.revokeObjectURL(a.href);
});
$("#recordForm").addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(e.target);
await api("/api/handover/records", { method: "POST", body: {
eventTitle: f.get("eventTitle"), eventDate: f.get("eventDate"),
flow: f.get("flow"), reflection: f.get("reflection")}});
state.handover = await api("/api/handover");
renderHandover();
});
}

async function renderMoney() {
if (!isStaff()) {
$("#tabPanels").innerHTML = `<div class="panel"><div class="section-card">
<h2>${esc(t("moneyTitle"))}</h2><p class="empty">${esc(t("staffOnly"))}</p></div></div>`;
return;
}
if (!state.ledger) state.ledger = await api("/api/ledger");
const L = state.ledger;
const yen = (n) => "¥" + n.toLocaleString("ja-JP");
$("#tabPanels").innerHTML = `<div class="panel">
<div class="section-card">
<h2>${esc(t("moneyTitle"))}
<button class="small-btn no-print" id="printBtn" style="margin-left:auto">${esc(t("printReport"))}</button></h2>
<div class="money-summary">
<div class="money-box"><div class="m-label">${esc(t("income"))}</div><div class="m-value">${yen(L.income)}</div></div>
<div class="money-box"><div class="m-label">${esc(t("expense"))}</div><div class="m-value">${yen(L.expense)}</div></div>
<div class="money-box"><div class="m-label">${esc(t("balance"))}</div><div class="m-value">${yen(L.balance)}</div></div>
</div>
<h3>${esc(t("reportTitle"))} — ${esc(state.dash.club.name)}</h3>
<div style="overflow-x:auto"><table class="report">
<thead><tr><th>${esc(t("date"))}</th><th>${esc(t("kind"))}</th><th>${esc(t("memo"))}</th>
<th class="num">${esc(t("amount"))}</th><th class="no-print"></th></tr></thead>
<tbody>${L.entries.map((e) => `<tr>
<td>${esc(e.date)}</td>
<td><span class="chip ${e.kind}">${esc(t(e.kind))}</span></td>
<td>${esc(e.category)}${e.memo? " · " + esc(e.memo): ""}</td>
<td class="num">${yen(e.amount)}</td>
<td class="no-print">${e.has_photo? `<button class="small-btn" data-photo="${e.id}">${esc(t("viewPhoto"))}</button>`: ""}</td>
</tr>`).join("")}</tbody>
</table></div>
<div id="photoArea"></div>
<details class="add-box no-print"><summary>${esc(t("addEntry"))}</summary>
<form id="ledgerForm" class="inline-form" style="margin-top:.8rem">
<div class="cols">
<label><span>${esc(t("date"))}</span><input name="date" type="date" required value="${esc(state.dash.today)}"></label>
<label><span>${esc(t("kind"))}</span><select name="kind">
<option value="expense">${esc(t("expense"))}</option>
<option value="income">${esc(t("income"))}</option></select></label>
</div>
<div class="cols">
<label><span>${esc(t("amount"))}</span><input name="amount" type="number" min="1" required></label>
<label><span>${esc(t("memo"))}</span><input name="memo" maxlength="200"></label>
</div>
<label><span>${esc(t("receipt"))}</span>
<input name="photo" type="file" accept="image/*" capture="environment"></label>
<img id="receiptPreview" class="receipt-thumb hidden" alt="">
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>
</div></div>`;
$("#printBtn").addEventListener("click", () => window.print());
document.querySelectorAll("[data-photo]").forEach((btn) =>
btn.addEventListener("click", async () => {
const data = await api(`/api/ledger/${btn.dataset.photo}/photo`);
$("#photoArea").innerHTML = `<img class="receipt-thumb" src="${data.photo}" alt="receipt">`;
}));
let photoData = "";
const fileInput = document.querySelector('#ledgerForm input[name="photo"]');
fileInput.addEventListener("change", () => {
const file = fileInput.files[0];
if (!file) return;
const img = new Image();
img.onload = () => {
const scale = Math.min(1, 1000 / img.width);
const canvas = document.createElement("canvas");
canvas.width = Math.round(img.width * scale);
canvas.height = Math.round(img.height * scale);
canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
photoData = canvas.toDataURL("image/jpeg", 0.72);
const prev = $("#receiptPreview");
prev.src = photoData;
prev.classList.remove("hidden");
URL.revokeObjectURL(img.src);
};
img.src = URL.createObjectURL(file);
});
$("#ledgerForm").addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(e.target);
await api("/api/ledger", { method: "POST", body: {
date: f.get("date"), kind: f.get("kind"), amount: Number(f.get("amount")),
memo: f.get("memo"), category: "", photo: photoData}});
state.ledger = await api("/api/ledger");
renderMoney();
});
}

function renderWait() {
const d = state.dash;
const boardUrl = `${location.origin}/board/${d.club.boardToken}`;
$("#tabPanels").innerHTML = `<div class="panel">
<div class="section-card"><h2>${esc(t("waitTitle"))}</h2>
<p class="muted">${esc(t("waitLead"))}</p>
${d.waitSpots.length? d.waitSpots.map((s) => `
<div class="row-item"><div class="row-main">
<div class="row-title">${esc(s.name)}</div>
<div class="row-sub">${esc((s.updated_at || "").slice(11, 16))} ${lang === "ja"? "更新": "updated"}</div>
</div>
<div class="wait-now">${s.wait_min === 0? esc(t("noWait")): `${s.wait_min} ${esc(t("min"))}`}</div>
${isStaff()? `<div class="wait-controls">
${[0, 5, 10, 15, 30, 45, 60].map((m) =>
`<button class="small-btn ${s.wait_min === m? "solid": ""}" data-wait="${s.id}:${m}">${m === 0? "0": m}</button>`).join("")}
<button class="small-btn danger" data-del-spot="${s.id}">${esc(t("del"))}</button>
</div>`: ""}</div>`).join("")
: `<p class="empty">${esc(t("noEvents"))}</p>`}
${isStaff()? `<details class="add-box"><summary>${esc(t("addSpot"))}</summary>
<form id="spotForm" class="inline-form" style="margin-top:.8rem">
<input name="name" required maxlength="80" placeholder="${esc(t("spotName"))}">
<button class="primary-btn" type="submit">${esc(t("post"))}</button>
</form></details>`: ""}
<h3>${esc(t("publicLink"))}</h3>
<div class="inline-form" style="grid-template-columns:1fr auto">
<input id="boardUrl" readonly value="${esc(boardUrl)}">
<button class="secondary-btn" id="copyBoard" type="button">${esc(t("copyLink"))}</button>
</div>
<div id="qrArea" style="margin-top:1rem"></div>
</div></div>`;
document.querySelectorAll("[data-wait]").forEach((btn) =>
btn.addEventListener("click", async () => {
const [id, min] = btn.dataset.wait.split(":");
await api(`/api/wait/spots/${id}`, { method: "POST", body: { waitMin: Number(min)}});
await loadDashboard();
}));
document.querySelectorAll("[data-del-spot]").forEach((btn) =>
btn.addEventListener("click", async () => {
await api(`/api/wait/spots/${btn.dataset.delSpot}`, { method: "DELETE", body: {}});
await loadDashboard();
}));
const sf = $("#spotForm");
if (sf) sf.addEventListener("submit", async (e) => {
e.preventDefault();
await api("/api/wait/spots", { method: "POST", body: { name: new FormData(sf).get("name")}});
await loadDashboard();
});
$("#copyBoard").addEventListener("click", async () => {
await navigator.clipboard.writeText(boardUrl).catch(() => {});
toast(t("copied"));
});
// QR code for the public board, generated locally by /qr.js (same origin).
// A CDN library here was silently blocked by the CSP (script-src 'self'),
// so the QR never rendered in production. The payload is the uppercase URL:
// alphanumeric mode keeps it at QR version 4, and the server/app accept the
// uppercase /BOARD/<TOKEN> form. The copyable link above always works too.
try {
const canvas = document.createElement("canvas");
canvas.className = "qr-canvas";
canvas.setAttribute("role", "img");
canvas.setAttribute("aria-label", t("qrCaption"));
window.ClubKitQR.toCanvas(canvas, boardUrl.toUpperCase(), 240);
const caption = document.createElement("p");
caption.className = "muted";
caption.textContent = t("qrCaption");
$("#qrArea").append(canvas, caption);
} catch { /* link-only fallback */ }
}

function renderSettings() {
const roles = [["member", t("roleMember")], ["leader", t("roleLeader")]];
if (state.dash.me.role === "advisor") roles.push(["advisor", t("roleAdvisor")]);
$("#tabPanels").innerHTML = `<div class="panel">
<div class="section-card"><h2>${esc(t("settingsTitle"))}</h2>
<p class="muted">${esc(t("codesSettingsNote"))}</p>
${roles.map(([key, label]) => `
<div class="row-item"><div class="row-title">${esc(label)}</div>
<span id="regen-${key}"></span>
<button class="small-btn" data-regen="${key}">${esc(t("regen"))}</button></div>`).join("")}
</div>
<div class="section-card"><h2>${esc(t("privacyTitle"))}</h2>
<p>${esc(t("privacyBody"))}</p>
<p><a href="/privacy.html">${esc(t("privacyLink"))}</a></p></div>
</div>`;
document.querySelectorAll("[data-regen]").forEach((btn) =>
btn.addEventListener("click", async () => {
const data = await api("/api/codes/regenerate", { method: "POST", body: { role: btn.dataset.regen}});
const slot = document.querySelector(`#regen-${data.role}`);
slot.innerHTML =
`<span class="chip role" style="font-family:ui-monospace,monospace;font-size:.95rem">${esc(data.code)}</span> ` +
`<button class="small-btn" type="button" data-copy-code="${esc(data.code)}">${esc(t("copyCode"))}</button>`;
slot.querySelector("[data-copy-code]").addEventListener("click", async (ev) => {
await navigator.clipboard.writeText(ev.currentTarget.dataset.copyCode).catch(() => {});
toast(t("copied"));
});
toast(t("saved"));
}));
}

function bindCommon() {
document.querySelectorAll("[data-confirm]").forEach((btn) =>
btn.addEventListener("click", async () => {
await api(`/api/absences/${btn.dataset.confirm}/confirm`, { method: "POST", body: {}});
await loadDashboard();
}));
document.querySelectorAll("[data-vote]").forEach((btn) =>
btn.addEventListener("click", async () => {
const [pollId, idx] = btn.dataset.vote.split(":");
await api(`/api/polls/${pollId}/vote`, { method: "POST", body: { optionIdx: Number(idx)}});
await loadDashboard();
}));
document.querySelectorAll("[data-del-notice]").forEach((btn) =>
btn.addEventListener("click", async () => {
await api(`/api/announcements/${btn.dataset.delNotice}`, { method: "DELETE", body: {}});
await loadDashboard();
}));
document.querySelectorAll("[data-del-event]").forEach((btn) =>
btn.addEventListener("click", async () => {
await api(`/api/events/${btn.dataset.delEvent}`, { method: "DELETE", body: {}});
await loadDashboard();
}));
}

/* ---------- boot ---------- */
async function boot() {
applyStaticStrings();
// Case-insensitive: QR codes encode the uppercase /BOARD/<TOKEN> form.
const boardMatch = location.pathname.match(/^\/board\/([a-f0-9]+)/i);
if (boardMatch) { await showBoard(boardMatch[1].toLowerCase()); return;}
// Real-data demo club, linked from the interactive demo page (/demo).
if (new URLSearchParams(location.search).get("demo") === "real") {
history.replaceState(null, "", "/");
try {
const data = await api("/api/demo", { method: "POST", body: {}});
await loadDashboard();
showCodes(data.codes);
} catch (e) { showLanding(e.message);}
return;
}
try {
await loadDashboard();
} catch {
showLanding();
}
}
$("#langToggle").addEventListener("click", () => {
lang = lang === "ja"? "en": "ja";
localStorage.setItem("ck_lang", lang);
applyStaticStrings();
if (state.dash) renderApp();
});
$("#logoutBtn").addEventListener("click", async () => {
await api("/api/logout", { method: "POST", body: {}}).catch(() => {});
state = { dash: null, handover: null, ledger: null, tab: "home", handoverRole: ""};
showLanding();
});
// Demo entry: interactive role-switching demo page (Astra form, adapted).
// The real seeded demo club stays available via /?demo=real from that page.
$("#demoBtn").addEventListener("click", () => {
location.href = "/demo";
});
$("#join").addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(e.target);
try {
await api("/api/join", { method: "POST", body: {
code: f.get("code"), name: f.get("name"), part: f.get("part")}});
await loadDashboard();
} catch (err) { showLanding(err.message, "join");}
});
$("#create").addEventListener("submit", async (e) => {
e.preventDefault();
const f = new FormData(e.target);
try {
const data = await api("/api/clubs", { method: "POST", body: {
name: f.get("name"), school: f.get("school"),
creatorName: f.get("creatorName"), part: f.get("part")}});
await loadDashboard();
showCodes(data.codes);
} catch (err) { showLanding(err.message, "create");}
});
$("#codesClose").addEventListener("click", () => $("#codesModal").classList.add("hidden"));
boot();
