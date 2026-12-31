// VELOXA — Telegram reminder for tasks that are due soon or overdue.
// Runs from GitHub Actions (.github/workflows/telegram-reminder.yml). No npm dependencies.
//
// Env:
//   FIREBASE_SERVICE_ACCOUNT  service account JSON (Firebase Console → Project settings → Service accounts)
//   TELEGRAM_BOT_TOKEN        bot token from @BotFather
//   TELEGRAM_CHAT_ID          chat to send to (group id like -100123..., or a user id)
//   WORKSPACE_ID              default "default"
//   DUE_SOON_DAYS             default 3
//   APP_URL                   link at the bottom of the message (default https://veloxa-manage.pages.dev)
//   SEND_WHEN_EMPTY           "true" to send a message even when nothing is due
//   DRY_RUN                   "true" to print the message instead of sending it

import crypto from 'node:crypto';

const env = process.env;
const WS = env.WORKSPACE_ID || 'default';
const SOON = Math.max(0, parseInt(env.DUE_SOON_DAYS || '3', 10) || 0);
const APP_URL = env.APP_URL || 'https://veloxa-manage.pages.dev';
const DRY = env.DRY_RUN === 'true';
const TZ = 'Asia/Kuala_Lumpur';

// ── Dates (all in Malaysia time; dueDate is stored as "YYYY-MM-DD") ──
export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function dayDiff(fromISO, toISO) {
  return Math.round((Date.parse(toISO + 'T00:00:00Z') - Date.parse(fromISO + 'T00:00:00Z')) / 864e5);
}
function fmtDate(iso) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// ── Firestore REST ──
function decode(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
function decodeFields(fields) {
  const o = {};
  for (const [k, v] of Object.entries(fields || {})) o[k] = decode(v);
  return o;
}

async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url');
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  });
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig })
  });
  if (!res.ok) throw new Error('Google token request failed: ' + res.status + ' ' + await res.text());
  return (await res.json()).access_token;
}

export function firestoreClient(projectId, token, fetchImpl = fetch) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/`;
  return async function list(path) {
    const out = [];
    let pageToken = '';
    do {
      const url = base + path + '?pageSize=300' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
      const res = await fetchImpl(url, { headers: { Authorization: 'Bearer ' + token } });
      if (!res.ok) throw new Error(`Firestore list ${path} failed: ${res.status} ${await res.text()}`);
      const j = await res.json();
      for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...decodeFields(d.fields) });
      pageToken = j.nextPageToken || '';
    } while (pageToken);
    return out;
  };
}

// ── Collect open items with a due date (tasks + level-2 subtasks) ──
export async function collectItems(list, ws = WS) {
  const [projects, users] = await Promise.all([list(`workspaces/${ws}/projects`), list('users')]);
  const names = Object.fromEntries(users.map(u => [u.id, u.name || u.email || '']));
  const items = [];
  for (const p of projects) {
    const tasks = await list(`workspaces/${ws}/projects/${p.id}/tasks`);
    for (const t of tasks) {
      const who = [...(t.assignees || []).map(uid => names[uid]).filter(Boolean), ...(t.externalAssignees || [])];
      if (t.status !== 'done' && t.dueDate) items.push({ project: p.name || 'Untitled project', title: t.title || 'Untitled', dueDate: t.dueDate, who });
      if ((t.subtaskCount || 0) > 0) {
        const subs = await list(`workspaces/${ws}/projects/${p.id}/tasks/${t.id}/subtasks`);
        for (const s of subs) {
          if (s.status === 'done' || !s.dueDate) continue;
          const sWho = [...(s.assignees || []).map(uid => names[uid]).filter(Boolean), ...(s.externalAssignees || [])];
          items.push({ project: p.name || 'Untitled project', title: `${t.title || 'Untitled'} › ${s.title || 'Untitled'}`, dueDate: s.dueDate, who: sWho.length ? sWho : who });
        }
      }
    }
  }
  return items;
}

// ── Build the Telegram message (HTML parse mode) ──
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function buildMessages(items, today, soonDays = SOON, appUrl = APP_URL) {
  const groups = { overdue: [], today: [], soon: [] };
  for (const it of items) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(it.dueDate)) continue;
    const d = dayDiff(today, it.dueDate);
    if (d < 0) groups.overdue.push({ ...it, d });
    else if (d === 0) groups.today.push({ ...it, d });
    else if (d <= soonDays) groups.soon.push({ ...it, d });
  }
  const total = groups.overdue.length + groups.today.length + groups.soon.length;
  const header = `⏰ <b>VELOXA — Task reminder</b>\n${esc(new Date(today + 'T00:00:00Z').toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}`;
  if (!total) return { total, messages: [`${header}\n\n✅ No tasks overdue or due in the next ${soonDays} day(s).`] };

  const line = it => {
    const when = it.d < 0 ? `due ${fmtDate(it.dueDate)} · <b>${-it.d} day(s) late</b>` : it.d === 0 ? 'due today' : `due ${fmtDate(it.dueDate)} · in ${it.d} day(s)`;
    return `• ${esc(it.title)} — ${when}${it.who.length ? ' · 👤 ' + esc(it.who.join(', ')) : ''}`;
  };
  const section = (title, arr, sort) => {
    if (!arr.length) return [];
    arr.sort(sort);
    const out = [`\n${title} (${arr.length})`];
    let proj = null;
    for (const it of arr.sort((a, b) => a.project.localeCompare(b.project) || sort(a, b))) {
      if (it.project !== proj) { proj = it.project; out.push(`<b>${esc(proj)}</b>`); }
      out.push(line(it));
    }
    return out;
  };
  const lines = [
    ...section('🔴 <b>Overdue</b>', groups.overdue, (a, b) => a.d - b.d),
    ...section('🟠 <b>Due today</b>', groups.today, (a, b) => a.title.localeCompare(b.title)),
    ...section(`🟡 <b>Due in the next ${soonDays} day(s)</b>`, groups.soon, (a, b) => a.d - b.d),
  ];
  const footer = `\n🔗 ${esc(appUrl)}`;

  // Telegram limit is 4096 chars per message: split on line boundaries
  const messages = [];
  let cur = header;
  for (const l of lines) {
    if ((cur + '\n' + l).length > 3800) { messages.push(cur); cur = '(continued)'; }
    cur += '\n' + l;
  }
  messages.push(cur + '\n' + footer);
  return { total, messages };
}

async function sendTelegram(text) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true })
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.ok) throw new Error('Telegram sendMessage failed: ' + res.status + ' ' + JSON.stringify(j));
}

async function main() {
  // Not set up yet: skip quietly (a warning in the run log) instead of failing every day
  const missing = ['FIREBASE_SERVICE_ACCOUNT', ...(DRY ? [] : ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'])].filter(k => !env[k]);
  if (missing.length) {
    console.log(`::warning::Telegram reminder skipped: missing secret(s) ${missing.join(', ')}. See docs/telegram-reminder.md`);
    return;
  }
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const list = firestoreClient(sa.project_id, await googleToken(sa));
  const today = todayISO();
  const { total, messages } = buildMessages(await collectItems(list), today);
  console.log(`[reminder] ${today}: ${total} item(s), ${messages.length} message(s)`);
  if (!total && env.SEND_WHEN_EMPTY !== 'true') { console.log('[reminder] nothing due, not sending'); return; }
  for (const m of messages) {
    if (DRY) console.log('----\n' + m);
    else await sendTelegram(m);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(e => { console.error(e.message || e); process.exit(1); });
}
