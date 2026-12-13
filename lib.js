// 純函式：解析 YouTube 網址、證交所報價、格式化。sheet.js 和 node 測試共用。
const MoyuLib = (() => {
  function videoId(text) {
    const s = String(text || '').trim();
    const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return m[1];
    return /^[\w-]{11}$/.test(s) ? s : null;
  }

  // =VIDEO("網址") 或 =VIDEO(網址)
  function videoFormula(text) {
    const m = String(text || '').trim().match(/^=VIDEO\(\s*"?([^")]*)"?\s*\)$/i);
    return m ? videoId(m[1]) : null;
  }

  const num = (s) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null; };
  const firstOf = (s) => num(String(s || '').split('_')[0]);

  // 證交所 getStockInfo.jsp 的 msgArray → { [代號]: quote }
  // z 是最近成交價，該段沒成交時是 "-"，改用 pz（前一筆）→ 最佳買價 → 昨收
  function parseQuotes(json) {
    const out = {};
    for (const s of (json && json.msgArray) || []) {
      const y = num(s.y);
      const z = num(s.z) ?? num(s.pz) ?? firstOf(s.b) ?? y;
      if (!s.c || z == null || y == null) continue;
      out[s.c] = {
        code: s.c, name: s.n, price: z, prev: y, change: z - y, pct: y ? (z - y) / y * 100 : 0,
        open: num(s.o), high: num(s.h), low: num(s.l), volume: num(s.v), date: s.d, time: s.t, market: s.ex,
      };
    }
    return out;
  }

  // 上市、上櫃都查，只會回有的那個
  function quoteUrl(codes, now = Date.now()) {
    const ch = codes.flatMap((c) => [`tse_${c}.tw`, `otc_${c}.tw`]).join('|');
    return `https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${encodeURIComponent(ch)}&json=1&delay=0&_=${now}`;
  }

  // 台股 13:30 收盤；資料日期不是今天也算收盤
  function isClosed(q, now = new Date()) {
    if (!q) return true;
    const today = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    return q.date !== today || q.time >= '13:30:00';
  }

  const f2 = (n) => n == null ? '' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signed = (n, suffix = '') => n == null ? '' : (n > 0 ? '+' : '') + f2(n) + suffix;
  const int = (n) => n == null ? '' : Math.round(n).toLocaleString('en-US');

  return { videoId, videoFormula, parseQuotes, quoteUrl, isClosed, f2, signed, int };
})();
if (typeof module !== 'undefined') module.exports = MoyuLib;
