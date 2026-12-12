const SAMPLE_LOGS = `[2026-12-03 09:14:02] INFO 192.168.1.15 GET /api/users 200 34ms "User list loaded"
[2026-12-03 09:14:18] WARN 10.0.0.42 POST /api/login?token=abc987xyz 401 120ms "Invalid password for admin@site.ru"
[2026-12-03 09:15:01] ERROR 192.168.1.15 GET /api/orders/99 500 845ms "Database timeout"
--- server worker restarted manually ---
[2026-12-03 09:15:33] INFO 172.16.0.8 POST /api/orders 201 62ms "Order created by user@mail.ru"
[2026-12-03 09:16:10] WARN 192.168.1.15 DELETE /api/users/5 403 18ms "Access denied"
[2026-12-03 09:16:45] INFO 10.0.0.42 GET /api/products?api_key=SECRET_KEY_42 200 29ms "Catalog fetched"
[2026-12-03 09:17:02] ERROR 192.168.1.15 GET /api/payments 502 1520ms "Upstream gateway error"
BROKEN LINE WITHOUT FORMAT
[2026-12-03 09:17:40] INFO 172.16.0.8 GET /api/health 200 5ms "OK"
[2026-12-03 09:18:11] WARN 85.140.12.99 GET /admin 404 11ms "Route not found"
[2026-12-03 09:18:55] ERROR 10.0.0.42 POST /api/export 500 910ms "Out of memory"`;

const LOG_REGEX = new RegExp(
  String.raw`^\[(?<timestamp>\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\] ` +
  String.raw`(?<level>INFO|WARN|ERROR) ` +
  String.raw`(?<ip>(?:\d{1,3}\.){3}\d{1,3}) ` +
  String.raw`(?<method>GET|POST|PUT|PATCH|DELETE) ` +
  String.raw`(?<path>\S+) ` +
  String.raw`(?<status>\d{3}) ` +
  String.raw`(?<duration>\d+)ms ` +
  String.raw`"(?<message>[^"]*)"[ \t]*\r?$`,
  'gm'
);

// ========== Элементы ==========
const logsEl = document.getElementById('logs');
const statsEl = document.getElementById('stats');
const tbodyEl = document.getElementById('table-body');
const levelEl = document.getElementById('filter-level');
const statusEl = document.getElementById('filter-status');
const searchEl = document.getElementById('filter-search');
const shownEl = document.getElementById('shown');
const anonymizedEl = document.getElementById('anonymized');
const copyStatusEl = document.getElementById('copy-status');

let parsed = { entries: [], totalLines: 0, unrecognized: 0 };

// ========== 1. Парсинг ==========
function parseLogs(rawText) {
  const entries = [];
  for (const match of rawText.matchAll(LOG_REGEX)) {
    const g = match.groups;
    entries.push({
      timestamp: g.timestamp,
      level: g.level,
      ip: g.ip,
      method: g.method,
      path: g.path,
      status: Number(g.status),
      duration: Number(g.duration),
      message: g.message,
    });
  }
  const totalLines = rawText.split(/\r?\n/).filter((line) => /\S/.test(line)).length;
  return { entries, totalLines, unrecognized: totalLines - entries.length };
}

// ========== 2. Статистика ==========
function calcStats(entries) {
  const total = entries.length;
  const errors = entries.filter((e) => e.status >= 400).length;
  const durations = entries.map((e) => e.duration);
  const avg = total ? durations.reduce((a, b) => a + b, 0) / total : 0;
  const max = total ? Math.max(...durations) : 0;

  const byIp = {};
  for (const e of entries) byIp[e.ip] = (byIp[e.ip] || 0) + 1;
  const topIps = Object.entries(byIp).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return {
    total,
    errors,
    errorPercent: total ? (errors / total) * 100 : 0,
    avg,
    max,
    topIps,
  };
}

function addStat(title, value) {
  const div = document.createElement('div');
  div.className = 'stat';
  const b = document.createElement('b');
  b.textContent = value;
  div.append(b, document.createTextNode(title));
  statsEl.append(div);
}

function renderStats({ entries, totalLines, unrecognized }) {
  const s = calcStats(entries);
  statsEl.textContent = '';
  addStat('Всего непустых строк', totalLines);
  addStat('Распознано записей', entries.length);
  addStat('Не распознано строк', unrecognized);
  addStat('Ошибок (статус ≥ 400)', `${s.errors} (${s.errorPercent.toFixed(1)}%)`);
  addStat('Среднее / максимальное время ответа', `${s.avg.toFixed(1)} ms / ${s.max} ms`);
  addStat('Топ-3 IP', s.topIps.map(([ip, n]) => `${ip} — ${n}`).join('\n') || '—');
}

// ========== Таблица и фильтры ==========
function filterEntries(entries) {
  const level = levelEl.value;
  const statusClass = statusEl.value;
  const query = searchEl.value.trim().toLowerCase();

  return entries.filter((e) => {
    if (level !== 'all' && e.level !== level) return false;
    if (statusClass !== 'all' && String(e.status)[0] !== statusClass) return false;
    if (query) {
      const haystack = `${e.ip} ${e.path} ${e.message}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function renderTable() {
  const rows = filterEntries(parsed.entries);
  tbodyEl.textContent = '';

  for (const e of rows) {
    const tr = document.createElement('tr');
    tr.className = `level-${e.level}`;

    const cells = [e.timestamp, null, e.ip, e.method, e.path, e.status, `${e.duration} ms`, e.message];
    cells.forEach((value, i) => {
      const td = document.createElement('td');
      if (i === 1) {
        const badge = document.createElement('span');
        badge.className = `badge badge-${e.level}`;
        badge.textContent = e.level;
        td.append(badge);
      } else {
        td.textContent = value;
      }
      tr.append(td);
    });
    tbodyEl.append(tr);
  }
  shownEl.textContent = `Показано: ${rows.length} из ${parsed.entries.length}`;
}

// ========== 3. Обезличивание ==========
function anonymizeLogs(text) {
  return text
    .replace(/\b([\w])[\w.+-]*@([\w-]+(?:\.[\w-]+)+)/g, '$1***@$2')
    .replace(/([?&](?:token|api_key|password)=)[^&\s"]*/gi, '$1***')
    .replace(/\b(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}\b/g, '$1.xxx');
}

// ========== Обработчики ==========
document.getElementById('btn-sample').addEventListener('click', () => {
  logsEl.value = SAMPLE_LOGS;
});

document.getElementById('btn-parse').addEventListener('click', () => {
  parsed = parseLogs(logsEl.value);
  renderStats(parsed);
  renderTable();
});

document.getElementById('btn-anonymize').addEventListener('click', () => {
  anonymizedEl.textContent = anonymizeLogs(logsEl.value);
  copyStatusEl.textContent = '';
});

document.getElementById('btn-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(anonymizedEl.textContent);
    copyStatusEl.textContent = 'Скопировано';
  } catch (err) {
    copyStatusEl.textContent = 'Не удалось скопировать';
  }
});

levelEl.addEventListener('change', renderTable);
statusEl.addEventListener('change', renderTable);
searchEl.addEventListener('input', renderTable);
