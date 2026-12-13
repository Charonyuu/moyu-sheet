// 試算表頁：自選股報價、儲存格影片、老闆鍵、自選股設定
const L = MoyuLib;
const YT = 'https://www.youtube.com';
const LETTERS = 'ABCDEFGHIJKLMNO'.split('');
const DEFAULTS = {
  codes: ['2330', '2317', '2454', '2881', '2603', '6488', '0050', '00878', '00940'],
  interval: 10, pauseOnBoss: true, video: null, // video: { id, cell: 'L3', w, h }
};
const TITLE = 'Q4 營運數據追蹤', BOSS_TITLE = '2026 Q4 部門費用預算';
const BOSS = [['行政部', '辦公用品', 42800, 39650, 41200, 38900], ['行政部', '設備維護', 128000, 96500, 104300, 117800],
  ['業務部', '差旅費', 186400, 201300, 192750, 214600], ['業務部', '交際費', 64200, 58900, 71300, 69800],
  ['研發部', '雲端服務', 312000, 328400, 341900, 356200], ['研發部', '軟體授權', 98000, 98000, 102400, 102400],
  ['行銷部', '廣告投放', 450000, 386200, 412700, 498300], ['行銷部', '活動費用', 120500, 88400, 156000, 143200],
  ['人資部', '教育訓練', 76800, 81200, 69400, 92300], ['人資部', '招募費用', 54000, 47600, 61800, 58200]];

const $ = (id) => document.getElementById(id);
const grid = $('grid'), scroll = $('scroll'), formula = $('formula');
let S = { ...DEFAULTS }, quotes = {}, fetchErr = false, boss = false, pausedByUs = false, sel = { r: 3, c: 2 }, cells = [], vo = null, tip = null;

const ref = (r, c) => LETTERS[c] + r;
const parseRef = (s) => { const m = /^([A-O])(\d+)$/.exec(s || ''); return m ? { r: +m[2], c: LETTERS.indexOf(m[1]) } : null; };
const save = () => chrome.storage.local.set(S);
// 用 YouTube 播放器的 postMessage API 暫停／播放
const ytCmd = (func) => vo && vo.querySelector('iframe')?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');

// ---------- 資料列：每格 [顯示文字, class, 公式列內容] ----------
function stockRows() {
  const rows = { 1: [[TITLE, 't']], 2: ['代號', '名稱', '成交', '漲跌', '漲跌幅', '開盤', '最高', '最低', '成交量', '時間'].map((h, i) => [h, 'th' + (i >= 2 && i <= 8 ? ' n' : '')]) };
  S.codes.forEach((code, i) => {
    const q = quotes[code];
    if (!q) { rows[3 + i] = [[code, '', code], ['—', '']]; return; }
    const cls = q.change > 0 ? 'up' : q.change < 0 ? 'dn' : '';
    rows[3 + i] = [[code, '', code], [q.name, '', q.name], [L.f2(q.price), 'n', q.price], [L.signed(q.change), 'n ' + cls, +q.change.toFixed(2)],
      [L.signed(q.pct, '%'), 'n ' + cls, +(q.pct / 100).toFixed(4)], [L.f2(q.open), 'n', q.open], [L.f2(q.high), 'n', q.high], [L.f2(q.low), 'n', q.low],
      [L.int(q.volume), 'n', q.volume], [(q.time || '').slice(0, 5), 'n m', q.time]];
  });
  const q = quotes[S.codes.find((c) => quotes[c])];
  const when = q ? `${+q.date.slice(4, 6)}/${+q.date.slice(6)} ${L.isClosed(q) ? '收盤' : '盤中'}` : '讀取中';
  rows[S.codes.length + 4] = [[`資料：證交所公開資訊，${when}。僅供參考。`, 'm']];
  return rows;
}

function bossRows() {
  const rows = { 1: [['2026 Q4 部門費用預算追蹤', 't']], 2: ['部門', '科目', 'Q1', 'Q2', 'Q3', 'Q4', '合計', '年度預算', '執行率', '備註'].map((h, i) => [h, 'th' + (i >= 2 ? ' n' : '')]) };
  const tot = [0, 0, 0, 0, 0, 0];
  BOSS.forEach(([d, k, ...q], i) => {
    const r = 3 + i, s = q.reduce((a, b) => a + b, 0), b = Math.round(s * 1.08 / 1000) * 1000;
    [...q, s, b].forEach((x, j) => { tot[j] += x; });
    rows[r] = [[d, '', d], [k, '', k], ...q.map((x) => [L.int(x), 'n', x]), [L.int(s), 'n', `=SUM(C${r}:F${r})`], [L.int(b), 'n', b],
      [(s / b * 100).toFixed(1) + '%', 'n', `=G${r}/H${r}`], ['', '']];
  });
  rows[13] = [['合計', 'b'], ['', 'b'], ...tot.map((x, j) => [L.int(x), 'n b', `=SUM(${LETTERS[j + 2]}3:${LETTERS[j + 2]}12)`]), [(tot[4] / tot[5] * 100).toFixed(1) + '%', 'n b', '=G13/H13'], ['', 'b']];
  return rows;
}

// ---------- 格子 ----------
function buildGrid() {
  const n = Math.max(30, S.codes.length + 10);
  if (cells.length === n + 1) return;
  grid.textContent = ''; cells = [];
  const add = (cls, text) => { const d = document.createElement('div'); d.className = cls; d.textContent = text || ''; grid.appendChild(d); return d; };
  add('h corner');
  LETTERS.forEach((l) => add('h col', l));
  for (let r = 1; r <= n; r++) {
    add('h row', r);
    cells[r] = LETTERS.map((_, c) => { const d = add(''); d.dataset.r = r; d.dataset.c = c; return d; });
  }
  vo = document.createElement('div'); vo.className = 'vo'; vo.hidden = true;
  vo.innerHTML = '<iframe allow="autoplay; encrypted-media; picture-in-picture" title="影片"></iframe><div class="handle" title="拉這裡放大縮小，雙擊回到一格大"></div>';
  grid.appendChild(vo);
  tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '拉右下角可放大縮小，雙擊回到一格大'; tip.hidden = true;
  grid.appendChild(tip);
  bindVideo();
}

function paint() {
  buildGrid();
  const rows = boss ? bossRows() : stockRows();
  for (let r = 1; r < cells.length; r++) {
    cells[r].forEach((el, c) => {
      const [text = '', cls = ''] = (rows[r] || [])[c] || [];
      el.textContent = text;
      el.className = cls + (sel.r === r && sel.c === c ? ' ms' : '');
    });
  }
  const v = S.video && !boss && parseRef(S.video.cell);
  const onVideo = v && v.r === sel.r && v.c === sel.c;
  $('nameBox').textContent = ref(sel.r, sel.c);
  if (document.activeElement !== formula) {
    const cell = (rows[sel.r] || [])[sel.c];
    formula.value = onVideo ? `=VIDEO("${YT}/watch?v=${S.video.id}")` : cell ? String(cell[2] ?? cell[0]) : '';
  }
  // 狀態列加總：選取那一欄的數字
  const nums = Object.keys(rows).filter((r) => r >= 3).map((r) => (rows[r][sel.c] || [])[2]).filter((x) => typeof x === 'number' && Number.isFinite(x));
  $('sum').textContent = nums.length > 1 && sel.r >= 3 ? '加總：' + (boss ? L.int : L.f2)(nums.reduce((a, b) => a + b, 0)) : '';

  document.title = boss ? BOSS_TITLE : TITLE;
  $('fileTitle').textContent = document.title;
  $('bossLabel').textContent = boss ? '還原' : '老闆鍵';
  $('tab1').textContent = boss ? '預算表' : '自選股';
  $('tab2').textContent = boss ? '人力配置' : '工作表2';
  $('status').textContent = boss ? '上次編輯：今天 10:42' : statusText();
  placeVideo();
}

function statusText() {
  if (fetchErr) return '連線失敗，稍後重試';
  const q = quotes[S.codes.find((c) => quotes[c])];
  if (!q) return '讀取中…';
  const every = `每 ${S.interval} 秒更新`;
  return L.isClosed(q) ? `${+q.date.slice(4, 6)}/${+q.date.slice(6)} ${q.time.slice(0, 5)} 收盤・${every}` : `盤中 ${q.time}・${every}`;
}

// ---------- 報價 ----------
let timer;
async function refresh() {
  clearTimeout(timer);
  try {
    const res = await fetch(L.quoteUrl(S.codes));
    quotes = { ...quotes, ...L.parseQuotes(await res.json()) };
    fetchErr = false;
  } catch (e) { fetchErr = true; }
  paint();
  timer = setTimeout(refresh, S.interval * 1000);
}

// ---------- 影片 ----------
function placeVideo() {
  const v = S.video && !boss && parseRef(S.video.cell);
  if (!v || !cells[v.r]) { vo.hidden = true; tip.hidden = true; return; }
  const cell = cells[v.r][v.c];
  const w = S.video.w || cell.offsetWidth, h = S.video.h || cell.offsetHeight;
  Object.assign(vo.style, { left: cell.offsetLeft + 'px', top: cell.offsetTop + 'px', width: w + 'px', height: h + 'px' });
  vo.hidden = false;
  const f = vo.querySelector('iframe');
  if (f.dataset.id !== S.video.id) {
    f.dataset.id = S.video.id;
    f.src = `https://www.youtube-nocookie.com/embed/${S.video.id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
  }
  tip.hidden = !(sel.r === v.r && sel.c === v.c);
  Object.assign(tip.style, { left: cell.offsetLeft + 'px', top: cell.offsetTop + h + 6 + 'px' });
}

function setVideo(id) {
  S.video = { id, cell: ref(sel.r, sel.c), w: null, h: null };
  save(); paint();
}

function removeVideo() {
  S.video = null; save();
  const f = vo.querySelector('iframe'); f.removeAttribute('src'); delete f.dataset.id;
  paint();
}

function bindVideo() {
  const handle = vo.querySelector('.handle');
  let start = null;
  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    handle.setPointerCapture(e.pointerId);
    sel = parseRef(S.video.cell); paint(); // 影片蓋住格子點不到，按控制點就等於選這格
    start = { x: e.clientX, y: e.clientY, w: vo.offsetWidth, h: vo.offsetHeight };
  });
  handle.addEventListener('pointermove', (e) => {
    if (!start) return;
    S.video.w = Math.max(40, start.w + e.clientX - start.x);
    S.video.h = Math.max(20, start.h + e.clientY - start.y);
    placeVideo();
  });
  handle.addEventListener('pointerup', () => { if (start) { start = null; save(); } });
  const reset = (e) => { e.stopPropagation(); S.video.w = S.video.h = null; save(); placeVideo(); };
  handle.addEventListener('dblclick', reset);
}

// ---------- 老闆鍵 ----------
function toggleBoss() {
  boss = !boss;
  $('settings').hidden = true;
  formula.blur();
  paint();
  // 藏起來的 iframe 還會出聲，照設定暫停；還原時只續播我們暫停的
  if (boss && S.pauseOnBoss && S.video) { ytCmd('pauseVideo'); pausedByUs = true; }
  if (!boss && pausedByUs) { ytCmd('playVideo'); pausedByUs = false; }
}

// ---------- 自選股設定 ----------
let draft = [], names = {};
function openSettings() {
  draft = [...S.codes];
  $('interval').value = String(S.interval);
  $('pauseOnBoss').checked = S.pauseOnBoss;
  $('addErr').hidden = true; $('addCode').value = '';
  renderList();
  $('settings').hidden = false;
  $('addCode').focus();
}
function closeSettings() { $('settings').hidden = true; }

function renderList() {
  const list = $('list'); list.textContent = '';
  draft.forEach((code, i) => {
    const q = quotes[code] || names[code] || {};
    const item = document.createElement('div');
    item.className = 'item'; item.draggable = true; item.dataset.i = i;
    item.innerHTML = '<span class="grip" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span><span class="code"></span><span class="grow"></span><span class="mk"></span><button class="x"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
    item.querySelector('.code').textContent = code;
    item.querySelector('.grow').textContent = q.name || '';
    item.querySelector('.mk').textContent = q.market === 'otc' ? '上櫃' : q.market ? '上市' : '';
    item.querySelector('.x').setAttribute('aria-label', '移除 ' + (q.name || code));
    item.querySelector('.x').onclick = () => { draft.splice(i, 1); renderList(); };
    item.ondragstart = (e) => { e.dataTransfer.setData('text/plain', String(i)); item.classList.add('drag'); };
    item.ondragend = () => item.classList.remove('drag');
    item.ondragover = (e) => e.preventDefault();
    item.ondrop = (e) => {
      e.preventDefault();
      const from = +e.dataTransfer.getData('text/plain');
      const [m] = draft.splice(from, 1); draft.splice(i, 0, m); renderList();
    };
    list.appendChild(item);
  });
}

async function addCode(e) {
  e.preventDefault();
  const code = $('addCode').value.trim().toUpperCase(), err = $('addErr');
  const fail = (msg) => { err.textContent = msg; err.hidden = false; };
  if (!/^[0-9A-Z]{4,6}$/.test(code)) return fail('代號是 4 到 6 碼，例如 2330、00878');
  if (draft.includes(code)) return fail('已經在清單裡了');
  try {
    const q = L.parseQuotes(await (await fetch(L.quoteUrl([code]))).json())[code];
    if (!q) return fail('查不到這個代號');
    names[code] = q; quotes[code] = q;
  } catch (_) { return fail('連線失敗，稍後再試'); }
  err.hidden = true; $('addCode').value = '';
  draft.push(code); renderList();
  $('list').scrollTop = $('list').scrollHeight;
}

function saveSettings() {
  S.codes = draft.length ? draft : S.codes;
  S.interval = +$('interval').value;
  S.pauseOnBoss = $('pauseOnBoss').checked;
  save(); closeSettings(); paint(); refresh();
}

// ---------- 事件 ----------
grid.addEventListener('mousedown', (e) => {
  const d = e.target.closest('[data-r]');
  if (!d) return;
  sel = { r: +d.dataset.r, c: +d.dataset.c };
  formula.blur(); paint();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); return toggleBoss(); }
  if (!$('settings').hidden || document.activeElement === formula || boss) return;
  const v = S.video && parseRef(S.video.cell);
  if ((e.key === 'Delete' || e.key === 'Backspace') && v && v.r === sel.r && v.c === sel.c) return removeVideo();
  const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], Tab: [0, 1] }[e.key];
  if (mv) {
    e.preventDefault();
    sel = { r: Math.min(cells.length - 1, Math.max(1, sel.r + mv[0])), c: Math.min(LETTERS.length - 1, Math.max(0, sel.c + mv[1])) };
    paint();
    cells[sel.r][sel.c].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
});

// 選一格直接貼 YouTube 網址也可以
document.addEventListener('paste', (e) => {
  if (document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName) || boss) return;
  const id = L.videoId(e.clipboardData.getData('text'));
  if (id) { e.preventDefault(); setVideo(id); }
});

formula.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.stopPropagation(); // 不要再被下面的方向鍵處理往下跳一格
  const id = L.videoFormula(formula.value) || L.videoId(formula.value);
  formula.blur();
  if (id) setVideo(id); else paint();
});
formula.addEventListener('blur', () => setTimeout(paint));

// 點影片後焦點會跑進 YouTube iframe，Esc 就收不到了；拉回來，老闆鍵才隨時有效（點擊播放暫停不受影響）
window.addEventListener('blur', () => setTimeout(() => {
  if (document.activeElement && document.activeElement.tagName === 'IFRAME') { document.activeElement.blur(); window.focus(); }
}));
$('videoBtn').onclick = () => { formula.value = '=VIDEO("")'; formula.focus(); formula.setSelectionRange(8, 8); };
$('bossBtn').onclick = toggleBoss;
$('settingsBtn').onclick = openSettings;
$('closeSettings').onclick = $('cancelSettings').onclick = closeSettings;
$('saveSettings').onclick = saveSettings;
$('addForm').onsubmit = addCode;
// 擴充頁嵌 YouTube 沒有 Referer 會出錯誤 153，只替本擴充發出的內嵌補上。要在建 iframe 前設好。
const refererRule = chrome.declarativeNetRequest.updateSessionRules({
  removeRuleIds: [1],
  addRules: [{ id: 1, priority: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'referer', operation: 'set', value: 'https://moyu-sheet.local/' }] },
    condition: { requestDomains: ['youtube-nocookie.com', 'youtube.com'], resourceTypes: ['sub_frame'], initiatorDomains: [chrome.runtime.id] } }],
});

chrome.storage.local.get(DEFAULTS, async (got) => {
  await refererRule;
  S = got;
  if (S.video) sel = parseRef(S.video.cell) || sel;
  paint();
  refresh();
  if (location.hash === '#settings') openSettings();
});
