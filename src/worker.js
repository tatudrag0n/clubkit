// ClubKit — 部活運営スイート
// One Cloudflare Worker + D1. Static assets in /public, JSON API under /api.
// Design rule: club information must not live in a chat stream or one person's
// memory. Absence notices, announcements, polls, events, handover notes,
// accounting and the festival wait board all accumulate per club, with
// server-side role checks (member / leader / advisor / public visitor).

// No look-alike characters (B/8, S/5, Z/2, G/6, O/0, I/1, L, U): codes are
// read aloud and hand-copied in classrooms, transcription is the failure mode.
const CODE_ALPHABET = "ACDEFHJKMNPQRTVWXY3479";
const SESSION_DAYS = 60;

function uid() {
  return crypto.randomUUID();
}
function nowISO() {
  return new Date().toISOString();
}
function todayJST(offsetDays = 0) {
  const d = new Date(Date.now() + 9 * 3600 * 1000 + offsetDays * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function makeCode() {
  // Rejection sampling: 256 is not a multiple of the alphabet length, so a
  // plain % would bias toward the first characters. Discard bytes in the
  // incomplete final block and redraw until we have 10 unbiased chars.
  const limit = 256 - (256 % CODE_ALPHABET.length);
  const chars = [];
  while (chars.length < 10) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b >= limit) continue;
      chars.push(CODE_ALPHABET[b % CODE_ALPHABET.length]);
      if (chars.length === 10) break;
    }
  }
  return chars.slice(0, 5).join("") + "-" + chars.slice(5).join("");
}
function normalizeCode(code) {
  // NFKC folds full-width IME input (ＺＭＭＣＫ－ＮＲ２４２) to ASCII;
  // spaces, dashes and the long-vowel mark are dropped as separators.
  return String(code || "").normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
// Club codes are stored as HMAC-SHA256 keyed by a server-side pepper
// (env.CODE_PEPPER, a Worker secret never stored in the DB or repo), so a
// leaked database alone cannot be brute-forced back to the ~44.6-bit codes.
// Stored value is "v2:<hex>". Legacy rows hold a plain salted SHA-256 hex;
// they still join once and are transparently upgraded to v2 on success.
async function codeHash(env, code) {
  if (!env.CODE_PEPPER) throw new Error("CODE_PEPPER secret is not configured");
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(env.CODE_PEPPER),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign(
    "HMAC", key, new TextEncoder().encode("clubkit-code:v2:" + normalizeCode(code)));
  return "v2:" + [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function legacyCodeHash(code) {
  return sha256("clubkit-code:" + normalizeCode(code));
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}
function err(message, status = 400, code = "") {
  return json(code ? { error: message, code } : { error: message }, status);
}
async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
function clean(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

async function audit(env, clubId, actor, action, detail = "") {
  await env.DB.prepare(
    "INSERT INTO audit (id, club_id, actor, action, detail, created_at) VALUES (?,?,?,?,?,?)"
  ).bind(uid(), clubId, actor, action, detail.slice(0, 300), nowISO()).run();
}

async function createSession(env, clubId, memberId, request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, club_id, member_id, expires_at) VALUES (?,?,?,?)"
  ).bind(await sha256(token), clubId, memberId, expires).run();
  return `ck_session=${token}; Path=/; HttpOnly${secure}; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

async function getAuth(env, request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/ck_session=([a-f0-9]{64})/);
  if (!match) return null;
  const row = await env.DB.prepare(
    `SELECT s.club_id, s.expires_at, m.id AS member_id, m.name, m.part, m.role,
            c.name AS club_name, c.school, c.board_token, c.is_demo
     FROM sessions s
     JOIN members m ON m.id = s.member_id
     JOIN clubs c ON c.id = s.club_id
     WHERE s.token_hash = ?`
  ).bind(await sha256(match[1])).first();
  if (!row || row.expires_at < nowISO()) return null;
  return row;
}

async function rateLimit(env, request, bucket, limit = 30) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const key = `${bucket}:${ip}`;
  const windowStart = new Date(Date.now() - 3600 * 1000).toISOString();
  const row = await env.DB.prepare("SELECT count, window_start FROM rate_limits WHERE key = ?")
    .bind(key).first();
  if (!row || row.window_start < windowStart) {
    await env.DB.prepare(
      "INSERT INTO rate_limits (key, count, window_start) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start"
    ).bind(key, 1, nowISO()).run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").bind(key).run();
  return true;
}

async function createClub(env, { name, school, creatorName, part, isDemo = 0 }) {
  const clubId = uid();
  const codes = { member: makeCode(), leader: makeCode(), advisor: makeCode() };
  const boardToken = [...crypto.getRandomValues(new Uint8Array(12))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const memberId = uid();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO clubs (id, name, school, member_code_hash, leader_code_hash, advisor_code_hash, board_token, is_demo, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`
    ).bind(
      clubId, name, school,
      await codeHash(env, codes.member), await codeHash(env, codes.leader), await codeHash(env, codes.advisor),
      boardToken, isDemo, nowISO()
    ),
    env.DB.prepare(
      "INSERT INTO members (id, club_id, name, part, role, created_at) VALUES (?,?,?,?,?,?)"
    ).bind(memberId, clubId, creatorName, part, "leader", nowISO()),
  ]);
  return { clubId, memberId, codes, boardToken };
}

async function seedDemo(env, clubId) {
  const stmts = [];
  const add = (sql, ...binds) => stmts.push(env.DB.prepare(sql).bind(...binds));
  const members = [
    ["Aoi (部長)", "Soprano", "leader"],
    ["Ren", "Tenor", "member"],
    ["Mio", "Alto", "member"],
    ["Sora", "Bass", "member"],
    ["Tanaka-sensei", "顧問", "advisor"],
  ];
  const memberIds = {};
  for (const [name, part, role] of members) {
    const id = uid();
    memberIds[name] = id;
    add("INSERT INTO members (id, club_id, name, part, role, created_at) VALUES (?,?,?,?,?,?)",
      id, clubId, name, part, role, nowISO());
  }
  // Absences: one confirmed, one still unconfirmed (the reminder case).
  add(`INSERT INTO absences (id, club_id, member_id, member_name, part, date, category, detail, status, confirmed_by, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    uid(), clubId, memberIds["Mio"], "Mio", "Alto", todayJST(0), "体調不良 / Sick", "", "confirmed", "Aoi (部長)", nowISO());
  add(`INSERT INTO absences (id, club_id, member_id, member_name, part, date, category, detail, status, confirmed_by, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    uid(), clubId, memberIds["Ren"], "Ren", "Tenor", todayJST(1), "家庭の事情 / Family", "詳細は顧問と送信者本人にのみ表示されます", "pending", "", nowISO());
  add("INSERT INTO announcements (id, club_id, title, body, pinned, author, created_at) VALUES (?,?,?,?,?,?,?)",
    uid(), clubId, "本番当日の集合は9:00 / Concert day: meet at 9:00",
    "楽譜と衣装を忘れずに。Bring your score and costume.", 1, "Aoi (部長)", nowISO());
  add("INSERT INTO announcements (id, club_id, title, body, pinned, author, created_at) VALUES (?,?,?,?,?,?,?)",
    uid(), clubId, "楽譜の提出期限 / Score deadline", "金曜までにパートリーダーへ。", 1, "Tanaka-sensei", nowISO());
  const pollId = uid();
  add("INSERT INTO polls (id, club_id, question, options_json, anonymous, created_by, created_at) VALUES (?,?,?,?,?,?,?)",
    pollId, clubId, "次の演奏曲は？ / Next song?",
    JSON.stringify(["曲A / Song A", "曲B / Song B", "曲C / Song C"]), 1, "Aoi (部長)", nowISO());
  for (const [name, idx] of [["Ren", 0], ["Mio", 0], ["Sora", 1]]) {
    add("INSERT INTO poll_votes (poll_id, member_id, option_idx) VALUES (?,?,?)", pollId, memberIds[name], idx);
  }
  add("INSERT INTO events (id, club_id, title, date, place, note, created_at) VALUES (?,?,?,?,?,?,?)",
    uid(), clubId, "定期演奏会 / Regular concert", todayJST(12), "市民ホール", "集合9:00、リハ10:00", nowISO());
  add("INSERT INTO events (id, club_id, title, date, place, note, created_at) VALUES (?,?,?,?,?,?,?)",
    uid(), clubId, "文化祭ステージ / School festival stage", todayJST(40), "体育館", "", nowISO());
  const answers = [
    ["部長 / President", "weekly", "月・水・金の放課後練習。欠席連絡は前日21時までにClubKitへ。"],
    ["部長 / President", "advisor", "顧問への連絡は練習日の昼休みに職員室へ。緊急時は電話。"],
    ["部長 / President", "event_flow", "集合→発声→リハ→本番→撤収。集合は本番3時間前。"],
    ["会計 / Treasurer", "weekly", "レシートはその日のうちに写真を撮ってClubKitへ。月末に集計。"],
    ["会計 / Treasurer", "money", "部費は学期ごとに集金。支出は顧問の確認後に記録。"],
  ];
  for (const [role, key, answer] of answers) {
    add(`INSERT INTO handover_answers (id, club_id, role_name, question_key, answer, author, updated_at)
         VALUES (?,?,?,?,?,?,?)`, uid(), clubId, role, key, answer, "Aoi (部長)", nowISO());
  }
  const records = [
    ["12月公演 / December concert", todayJST(-20),
     "9:00集合、10:00リハ、13:00本番、15:00撤収完了。",
     "楽譜の予備を2部用意すると安心。衣装チェックは前日に。"],
    ["文化祭 / School festival", todayJST(-55),
     "待ち時間ボードをQRで公開。スタッフが15分ごとに更新。",
     "ピークは11時。案内係を1人増やすと回転が上がる。"],
  ];
  for (const [title, date, flow, reflection] of records) {
    add(`INSERT INTO event_records (id, club_id, event_title, event_date, flow, reflection, author, created_at)
         VALUES (?,?,?,?,?,?,?,?)`, uid(), clubId, title, date, flow, reflection, "Aoi (部長)", nowISO());
  }
  const ledger = [
    [todayJST(-30), "income", "部費 / Dues", 24000, "前期部費 24名分"],
    [todayJST(-12), "expense", "楽譜 / Scores", 8640, "定期演奏会の楽譜"],
    [todayJST(-5), "expense", "交通費 / Transport", 3200, "ホール下見"],
  ];
  for (const [date, kind, category, amount, memo] of ledger) {
    add(`INSERT INTO ledger (id, club_id, date, kind, category, amount, memo, photo, created_by, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?)`, uid(), clubId, date, kind, category, amount, memo, "", "Aoi (部長)", nowISO());
  }
  const spots = [["合唱部ステージ / Choir stage", 15], ["展示室 / Exhibition", 5], ["模擬店 / Food stall", 25]];
  for (const [name, wait] of spots) {
    add("INSERT INTO wait_spots (id, club_id, name, wait_min, note, updated_at) VALUES (?,?,?,?,?,?)",
      uid(), clubId, name, wait, "", nowISO());
  }
  await env.DB.batch(stmts);
}

const HANDOVER_QUESTIONS = [
  { key: "weekly", ja: "普段の活動の流れは？（曜日・時間・場所）", en: "What does a normal week look like? (days, times, place)" },
  { key: "advisor", ja: "顧問への連絡は、いつ・どうやって？", en: "When and how do you contact the advisor?" },
  { key: "event_flow", ja: "イベント当日の動き方は？（集合〜撤収）", en: "How does an event day flow? (meet-up to teardown)" },
  { key: "money", ja: "お金の扱いは？（集金・支出・報告）", en: "How is money handled? (dues, spending, reporting)" },
  { key: "trouble", ja: "よくあるトラブルと対処法は？", en: "Common problems and how you handle them?" },
  { key: "advice", ja: "次の担当者へのアドバイスは？", en: "Advice for the next person in this role?" },
];

async function dashboard(env, auth) {
  const clubId = auth.club_id;
  const isStaff = auth.role === "leader" || auth.role === "advisor";
  const [announcements, events, polls, absences, spots] = await Promise.all([
    env.DB.prepare("SELECT * FROM announcements WHERE club_id = ? ORDER BY pinned DESC, created_at DESC LIMIT 30")
      .bind(clubId).all(),
    env.DB.prepare("SELECT * FROM events WHERE club_id = ? AND date >= ? ORDER BY date LIMIT 30")
      .bind(clubId, todayJST(-1)).all(),
    env.DB.prepare("SELECT * FROM polls WHERE club_id = ? ORDER BY created_at DESC LIMIT 10").bind(clubId).all(),
    isStaff
      ? env.DB.prepare("SELECT * FROM absences WHERE club_id = ? AND date >= ? ORDER BY date, created_at LIMIT 100")
          .bind(clubId, todayJST(-1)).all()
      : env.DB.prepare("SELECT * FROM absences WHERE club_id = ? AND member_id = ? ORDER BY date DESC LIMIT 30")
          .bind(clubId, auth.member_id).all(),
    env.DB.prepare("SELECT * FROM wait_spots WHERE club_id = ? ORDER BY name").bind(clubId).all(),
  ]);
  const pollData = [];
  for (const poll of polls.results) {
    const votes = await env.DB.prepare(
      "SELECT option_idx, COUNT(*) AS n FROM poll_votes WHERE poll_id = ? GROUP BY option_idx"
    ).bind(poll.id).all();
    const mine = await env.DB.prepare(
      "SELECT option_idx FROM poll_votes WHERE poll_id = ? AND member_id = ?"
    ).bind(poll.id, auth.member_id).first();
    const options = JSON.parse(poll.options_json);
    pollData.push({
      id: poll.id, question: poll.question, anonymous: poll.anonymous,
      options, counts: options.map((_, i) => votes.results.find((v) => v.option_idx === i)?.n || 0),
      myVote: mine ? mine.option_idx : null, created_by: poll.created_by,
    });
  }
  return {
    me: { name: auth.name, part: auth.part, role: auth.role },
    club: { name: auth.club_name, school: auth.school, boardToken: auth.board_token, isDemo: !!auth.is_demo },
    announcements: announcements.results,
    events: events.results,
    polls: pollData,
    // Privacy: absence detail is visible to the advisor and the sender only.
    absences: absences.results.map((a) => ({
      ...a,
      detail: auth.role === "advisor" || a.member_id === auth.member_id ? a.detail : "",
    })),
    unconfirmed: isStaff ? absences.results.filter((a) => a.status === "pending").length : 0,
    waitSpots: spots.results,
    today: todayJST(0),
  };
}

// Security headers on every response (assets and API).
// CSP matches the app's reality: external /app.js and /style.css only,
// inline style attributes in JS-generated HTML, receipt photos as data: URLs.
const SECURITY_HEADERS = {
  "content-security-policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; " +
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};
function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Demo clubs are ephemeral verification sandboxes: each POST /api/demo makes a
// fresh seeded club (is_demo = 1) isolated from real clubs. Old demo clubs are
// purged so verification writes never accumulate in production data.
async function purgeOldDemos(env, keepClubId = null) {
  const cutoff = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
  const old = await env.DB.prepare(
    "SELECT id FROM clubs WHERE is_demo = 1 AND created_at < ? AND id != ? LIMIT 50"
  ).bind(cutoff, keepClubId || "").all();
  for (const { id } of old.results) await deleteClubData(env, id, true);
}
async function deleteClubData(env, clubId, deleteClub = false) {
  const tables = ["absences", "announcements", "events", "handover_answers",
    "event_records", "ledger", "wait_spots", "audit"];
  const stmts = [
    env.DB.prepare("DELETE FROM poll_votes WHERE poll_id IN (SELECT id FROM polls WHERE club_id = ?)").bind(clubId),
    env.DB.prepare("DELETE FROM polls WHERE club_id = ?").bind(clubId),
    ...tables.map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE club_id = ?`).bind(clubId)),
  ];
  if (deleteClub) {
    stmts.push(
      env.DB.prepare("DELETE FROM sessions WHERE club_id = ?").bind(clubId),
      env.DB.prepare("DELETE FROM members WHERE club_id = ?").bind(clubId),
      env.DB.prepare("DELETE FROM clubs WHERE id = ?").bind(clubId),
    );
  }
  await env.DB.batch(stmts);
}

export default {
  async fetch(request, env) {
    return withSecurityHeaders(await handleRequest(request, env));
  },
};

async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith("/api/")) {
      // Public wait board: /board/<token> serves the same app shell.
      // Fetch "/" (not "/index.html", which the assets layer 307-redirects
      // to "/", losing the /board/<token> pathname the app boots from).
      // Case-insensitive: QR codes encode the uppercase /BOARD/<TOKEN> form
      // (alphanumeric mode keeps the code small); the app lowercases the token.
      if (/^\/board\//i.test(path)) {
        return env.ASSETS.fetch(new Request(new URL("/", url), request));
      }
      return env.ASSETS.fetch(request);
    }
    const method = request.method;
    try {
      // ---- public board (no login, no personal data) ----
      if (method === "GET" && path.startsWith("/api/board/")) {
        const token = (path.split("/")[3] || "").toLowerCase();
        const club = await env.DB.prepare("SELECT id, name, school FROM clubs WHERE board_token = ?")
          .bind(token).first();
        if (!club) return err("board not found", 404);
        const spots = await env.DB.prepare(
          "SELECT name, wait_min, note, updated_at FROM wait_spots WHERE club_id = ? ORDER BY wait_min"
        ).bind(club.id).all();
        return json({ club: { name: club.name, school: club.school }, spots: spots.results });
      }

      // ---- create club / demo / join ----
      if (method === "POST" && path === "/api/clubs") {
        if (!(await rateLimit(env, request, "create", 10))) return err("too many requests", 429);
        const body = await readBody(request);
        const name = clean(body.name, 60);
        const creatorName = clean(body.creatorName, 40);
        if (!name || !creatorName) return err("club name and your name are required");
        const { clubId, memberId, codes, boardToken } = await createClub(env, {
          name, school: clean(body.school, 60), creatorName, part: clean(body.part, 40),
        });
        await audit(env, clubId, creatorName, "club_created", name);
        const cookie = await createSession(env, clubId, memberId, request);
        return json({ codes, boardToken }, 201, { "set-cookie": cookie });
      }
      if (method === "POST" && path === "/api/demo") {
        if (!(await rateLimit(env, request, "demo", 20))) return err("too many requests", 429);
        const { clubId, memberId, codes, boardToken } = await createClub(env, {
          name: "音楽部（合唱）/ Choir Club", school: "Demo High School",
          creatorName: "You (部長)", part: "Soprano", isDemo: 1,
        });
        await seedDemo(env, clubId);
        await purgeOldDemos(env, clubId);
        const cookie = await createSession(env, clubId, memberId, request);
        return json({ codes, boardToken, demo: true }, 201, { "set-cookie": cookie });
      }
      if (method === "POST" && path === "/api/join") {
        if (!(await rateLimit(env, request, "join", 30))) return err("too many attempts, try later", 429, "too_many_attempts");
        const body = await readBody(request);
        const name = clean(body.name, 40);
        if (!name || !body.code) return err("code and name are required", 400, "code_name_required");
        const lookup = (hash) => env.DB.prepare(
          `SELECT id,
             CASE WHEN member_code_hash = ?1 THEN 'member'
                  WHEN leader_code_hash = ?1 THEN 'leader'
                  WHEN advisor_code_hash = ?1 THEN 'advisor' END AS role
           FROM clubs
           WHERE member_code_hash = ?1 OR leader_code_hash = ?1 OR advisor_code_hash = ?1`
        ).bind(hash).first();
        let club = await lookup(await codeHash(env, body.code));
        if (!club) {
          club = await lookup(await legacyCodeHash(body.code));
          if (club) {
            // Transparent migration: re-store this role's code as v2 HMAC.
            const column = { member: "member_code_hash", leader: "leader_code_hash", advisor: "advisor_code_hash" }[club.role];
            await env.DB.prepare(`UPDATE clubs SET ${column} = ? WHERE id = ?`)
              .bind(await codeHash(env, body.code), club.id).run();
          }
        }
        if (!club) {
          // Log only the normalized length, never the attempted code itself.
          console.warn("join failed: normalized code length", normalizeCode(body.code).length);
          return err("code not found", 404, "code_not_found");
        }
        let member = await env.DB.prepare(
          "SELECT id FROM members WHERE club_id = ? AND name = ? AND role = ?"
        ).bind(club.id, name, club.role).first();
        if (!member) {
          const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE club_id = ?")
            .bind(club.id).first();
          if (count.n >= 300) return err("club is full", 403);
          const id = uid();
          await env.DB.prepare(
            "INSERT INTO members (id, club_id, name, part, role, created_at) VALUES (?,?,?,?,?,?)"
          ).bind(id, club.id, name, clean(body.part, 40), club.role, nowISO()).run();
          member = { id };
          await audit(env, club.id, name, "member_joined", club.role);
        }
        const cookie = await createSession(env, club.id, member.id, request);
        return json({ role: club.role }, 200, { "set-cookie": cookie });
      }

      // ---- everything below needs a session ----
      const auth = await getAuth(env, request);
      if (!auth) return err("not signed in", 401);
      const isStaff = auth.role === "leader" || auth.role === "advisor";
      const body = method === "POST" || method === "DELETE" ? await readBody(request) : {};

      // Reset a demo club to its seeded state (verification sandbox only).
      // Real clubs cannot use this; the club and role codes stay the same.
      if (method === "POST" && path === "/api/demo/reset") {
        if (!auth.is_demo) return err("demo clubs only", 403);
        await deleteClubData(env, auth.club_id, false);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM sessions WHERE club_id = ? AND member_id != ?")
            .bind(auth.club_id, auth.member_id),
          env.DB.prepare("DELETE FROM members WHERE club_id = ? AND id != ?")
            .bind(auth.club_id, auth.member_id),
        ]);
        await seedDemo(env, auth.club_id);
        return json({ ok: true, reset: true });
      }
      if (method === "GET" && path === "/api/dashboard") return json(await dashboard(env, auth));
      if (method === "POST" && path === "/api/logout") {
        return json({ ok: true }, 200, {
          "set-cookie": "ck_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
        });
      }

      // Absences
      if (method === "POST" && path === "/api/absences") {
        const date = clean(body.date, 10);
        const category = clean(body.category, 60);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !category) return err("date and category are required");
        // Idempotency: a double-submit (same member, date and category)
        // updates the existing notice instead of registering a duplicate.
        const detail = clean(body.detail, 300);
        const existing = await env.DB.prepare(
          "SELECT id FROM absences WHERE club_id = ? AND member_id = ? AND date = ? AND category = ? ORDER BY created_at LIMIT 1"
        ).bind(auth.club_id, auth.member_id, date, category).first();
        if (existing) {
          if (detail) {
            await env.DB.prepare("UPDATE absences SET detail = ? WHERE id = ? AND club_id = ?")
              .bind(detail, existing.id, auth.club_id).run();
          }
          return json({ ok: true, duplicate: true, id: existing.id }, 200);
        }
        const id = uid();
        await env.DB.prepare(
          `INSERT INTO absences (id, club_id, member_id, member_name, part, date, category, detail, status, confirmed_by, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`
        ).bind(id, auth.club_id, auth.member_id, auth.name, auth.part, date, category,
          detail, "pending", "", nowISO()).run();
        return json({ ok: true, id }, 201);
      }
      const confirmMatch = path.match(/^\/api\/absences\/([\w-]+)\/confirm$/);
      if (method === "POST" && confirmMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        const res = await env.DB.prepare(
          "UPDATE absences SET status = 'confirmed', confirmed_by = ? WHERE id = ? AND club_id = ?"
        ).bind(auth.name, confirmMatch[1], auth.club_id).run();
        if (!res.meta || res.meta.changes === 0) return err("absence not found", 404);
        await audit(env, auth.club_id, auth.name, "absence_confirmed", confirmMatch[1]);
        return json({ ok: true });
      }

      // Announcements (highlighted notices that do not scroll away)
      if (method === "POST" && path === "/api/announcements") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const title = clean(body.title, 120);
        if (!title) return err("title required");
        await env.DB.prepare(
          "INSERT INTO announcements (id, club_id, title, body, pinned, author, created_at) VALUES (?,?,?,?,?,?,?)"
        ).bind(uid(), auth.club_id, title, clean(body.body, 1000), body.pinned ? 1 : 0, auth.name, nowISO()).run();
        return json({ ok: true }, 201);
      }
      const annMatch = path.match(/^\/api\/announcements\/([\w-]+)$/);
      if (method === "DELETE" && annMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        await env.DB.prepare("DELETE FROM announcements WHERE id = ? AND club_id = ?")
          .bind(annMatch[1], auth.club_id).run();
        return json({ ok: true });
      }

      // Polls
      if (method === "POST" && path === "/api/polls") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const options = (Array.isArray(body.options) ? body.options : [])
          .map((o) => clean(o, 60)).filter(Boolean).slice(0, 8);
        const question = clean(body.question, 160);
        if (!question || options.length < 2) return err("question and 2+ options required");
        await env.DB.prepare(
          "INSERT INTO polls (id, club_id, question, options_json, anonymous, created_by, created_at) VALUES (?,?,?,?,?,?,?)"
        ).bind(uid(), auth.club_id, question, JSON.stringify(options), body.anonymous === false ? 0 : 1, auth.name, nowISO()).run();
        return json({ ok: true }, 201);
      }
      const voteMatch = path.match(/^\/api\/polls\/([\w-]+)\/vote$/);
      if (method === "POST" && voteMatch) {
        const poll = await env.DB.prepare("SELECT options_json FROM polls WHERE id = ? AND club_id = ?")
          .bind(voteMatch[1], auth.club_id).first();
        if (!poll) return err("poll not found", 404);
        const idx = Number(body.optionIdx);
        if (!Number.isInteger(idx) || idx < 0 || idx >= JSON.parse(poll.options_json).length) {
          return err("invalid option");
        }
        await env.DB.prepare(
          `INSERT INTO poll_votes (poll_id, member_id, option_idx) VALUES (?,?,?)
           ON CONFLICT(poll_id, member_id) DO UPDATE SET option_idx = excluded.option_idx`
        ).bind(voteMatch[1], auth.member_id, idx).run();
        return json({ ok: true });
      }

      // Events
      if (method === "POST" && path === "/api/events") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const title = clean(body.title, 120);
        const date = clean(body.date, 10);
        if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return err("title and date required");
        await env.DB.prepare(
          "INSERT INTO events (id, club_id, title, date, place, note, created_at) VALUES (?,?,?,?,?,?,?)"
        ).bind(uid(), auth.club_id, title, date, clean(body.place, 80), clean(body.note, 300), nowISO()).run();
        return json({ ok: true }, 201);
      }
      const eventMatch = path.match(/^\/api\/events\/([\w-]+)$/);
      if (method === "DELETE" && eventMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        await env.DB.prepare("DELETE FROM events WHERE id = ? AND club_id = ?")
          .bind(eventMatch[1], auth.club_id).run();
        return json({ ok: true });
      }

      // Handover generator
      if (method === "GET" && path === "/api/handover") {
        const [answers, records] = await Promise.all([
          env.DB.prepare("SELECT * FROM handover_answers WHERE club_id = ? ORDER BY role_name, question_key")
            .bind(auth.club_id).all(),
          env.DB.prepare("SELECT * FROM event_records WHERE club_id = ? ORDER BY event_date DESC LIMIT 50")
            .bind(auth.club_id).all(),
        ]);
        return json({ questions: HANDOVER_QUESTIONS, answers: answers.results, records: records.results });
      }
      if (method === "POST" && path === "/api/handover/answers") {
        // Role answers are the club's accumulated know-how: only staff
        // (leader/advisor) may write them, so a member cannot overwrite
        // another role's answer.
        if (!isStaff) return err("leaders/advisor only", 403);
        const roleName = clean(body.roleName, 60);
        const key = clean(body.questionKey, 40);
        if (!roleName || !HANDOVER_QUESTIONS.some((q) => q.key === key)) return err("role and question required");
        await env.DB.prepare(
          `INSERT INTO handover_answers (id, club_id, role_name, question_key, answer, author, updated_at)
           VALUES (?,?,?,?,?,?,?)
           ON CONFLICT(club_id, role_name, question_key)
           DO UPDATE SET answer = excluded.answer, author = excluded.author, updated_at = excluded.updated_at`
        ).bind(uid(), auth.club_id, roleName, key, clean(body.answer, 2000), auth.name, nowISO()).run();
        return json({ ok: true });
      }
      if (method === "POST" && path === "/api/handover/records") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const title = clean(body.eventTitle, 120);
        if (!title) return err("event title required");
        await env.DB.prepare(
          `INSERT INTO event_records (id, club_id, event_title, event_date, flow, reflection, author, created_at)
           VALUES (?,?,?,?,?,?,?,?)`
        ).bind(uid(), auth.club_id, title, clean(body.eventDate, 10), clean(body.flow, 2000),
          clean(body.reflection, 2000), auth.name, nowISO()).run();
        return json({ ok: true }, 201);
      }
      if (method === "GET" && path === "/api/handover/document") {
        const [answers, records, events] = await Promise.all([
          env.DB.prepare("SELECT * FROM handover_answers WHERE club_id = ? ORDER BY role_name").bind(auth.club_id).all(),
          env.DB.prepare("SELECT * FROM event_records WHERE club_id = ? ORDER BY event_date").bind(auth.club_id).all(),
          env.DB.prepare("SELECT * FROM events WHERE club_id = ? ORDER BY date").bind(auth.club_id).all(),
        ]);
        const lines = [`# ${auth.club_name} 引継ぎ書 / Handover Book`, "",
          `Generated by ClubKit on ${todayJST(0)}`, ""];
        const roles = [...new Set(answers.results.map((a) => a.role_name))];
        for (const role of roles) {
          lines.push(`## ${role}`, "");
          for (const q of HANDOVER_QUESTIONS) {
            const a = answers.results.find((x) => x.role_name === role && x.question_key === q.key);
            lines.push(`### ${q.ja}`, a?.answer || "（未回答 / not answered yet）", "");
          }
        }
        lines.push("## イベントの記録 / Event records", "");
        for (const r of records.results) {
          lines.push(`### ${r.event_date} ${r.event_title}`, `- 動き方 / Flow: ${r.flow}`,
            `- 振り返り / Reflection: ${r.reflection}`, "");
        }
        lines.push("## 来年度の行事カレンダー / Annual calendar", "");
        for (const e of events.results) lines.push(`- ${e.date} ${e.title}${e.place ? ` @ ${e.place}` : ""}`);
        return new Response(lines.join("\n"), {
          headers: { "content-type": "text/markdown; charset=utf-8" },
        });
      }

      // Accounting (extension module; staff only)
      if (method === "GET" && path === "/api/ledger") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const rows = await env.DB.prepare(
          "SELECT id, date, kind, category, amount, memo, created_by, (photo != '') AS has_photo FROM ledger WHERE club_id = ? ORDER BY date DESC LIMIT 200"
        ).bind(auth.club_id).all();
        const income = rows.results.filter((r) => r.kind === "income").reduce((s, r) => s + r.amount, 0);
        const expense = rows.results.filter((r) => r.kind === "expense").reduce((s, r) => s + r.amount, 0);
        return json({ entries: rows.results, income, expense, balance: income - expense });
      }
      if (method === "POST" && path === "/api/ledger") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const amount = Math.round(Number(body.amount));
        const date = clean(body.date, 10);
        if (!amount || amount <= 0 || amount > 100000000) return err("valid amount required");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err("date required");
        const photo = typeof body.photo === "string" && body.photo.startsWith("data:image/")
          ? body.photo.slice(0, 600000) : "";
        await env.DB.prepare(
          `INSERT INTO ledger (id, club_id, date, kind, category, amount, memo, photo, created_by, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`
        ).bind(uid(), auth.club_id, date, body.kind === "income" ? "income" : "expense",
          clean(body.category, 60), amount, clean(body.memo, 200), photo, auth.name, nowISO()).run();
        return json({ ok: true }, 201);
      }
      const photoMatch = path.match(/^\/api\/ledger\/([\w-]+)\/photo$/);
      if (method === "GET" && photoMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        const row = await env.DB.prepare("SELECT photo FROM ledger WHERE id = ? AND club_id = ?")
          .bind(photoMatch[1], auth.club_id).first();
        if (!row?.photo) return err("no photo", 404);
        return json({ photo: row.photo });
      }

      // Wait board management (extension module; staff updates, public reads)
      if (method === "POST" && path === "/api/wait/spots") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const name = clean(body.name, 80);
        if (!name) return err("name required");
        await env.DB.prepare(
          "INSERT INTO wait_spots (id, club_id, name, wait_min, note, updated_at) VALUES (?,?,?,?,?,?)"
        ).bind(uid(), auth.club_id, name, 0, "", nowISO()).run();
        return json({ ok: true }, 201);
      }
      const waitMatch = path.match(/^\/api\/wait\/spots\/([\w-]+)$/);
      if (method === "POST" && waitMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        const waitMin = Math.max(0, Math.min(600, Math.round(Number(body.waitMin) || 0)));
        await env.DB.prepare(
          "UPDATE wait_spots SET wait_min = ?, note = ?, updated_at = ? WHERE id = ? AND club_id = ?"
        ).bind(waitMin, clean(body.note, 120), nowISO(), waitMatch[1], auth.club_id).run();
        return json({ ok: true });
      }
      if (method === "DELETE" && waitMatch) {
        if (!isStaff) return err("leaders/advisor only", 403);
        await env.DB.prepare("DELETE FROM wait_spots WHERE id = ? AND club_id = ?")
          .bind(waitMatch[1], auth.club_id).run();
        return json({ ok: true });
      }

      // Regenerate a role code (leader/advisor)
      if (method === "POST" && path === "/api/codes/regenerate") {
        if (!isStaff) return err("leaders/advisor only", 403);
        const role = body.role;
        const column = { member: "member_code_hash", leader: "leader_code_hash", advisor: "advisor_code_hash" }[role];
        if (!column) return err("invalid role");
        if (role === "advisor" && auth.role !== "advisor") return err("advisor only", 403);
        const code = makeCode();
        await env.DB.prepare(`UPDATE clubs SET ${column} = ? WHERE id = ?`)
          .bind(await codeHash(env, code), auth.club_id).run();
        // Revoke existing sessions of that role (a leaked code may already
        // have been used to join). The regenerating user's own session is
        // kept so they can hand out the new code; everyone else of that
        // role must re-join with it.
        await env.DB.prepare(
          `DELETE FROM sessions WHERE club_id = ? AND member_id != ?
             AND member_id IN (SELECT id FROM members WHERE club_id = ? AND role = ?)`
        ).bind(auth.club_id, auth.member_id, auth.club_id, role).run();
        await audit(env, auth.club_id, auth.name, "code_regenerated", role);
        return json({ role, code });
      }

      return err("not found", 404);
    } catch (e) {
      console.error(e);
      return err("server error", 500);
    }
}
