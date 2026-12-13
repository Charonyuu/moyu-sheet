const test = require('node:test');
const assert = require('node:assert');
const L = require('../lib.js');

test('videoId 認得各種 YouTube 網址', () => {
  for (const u of ['https://www.youtube.com/watch?v=jfKfPfyJRdk', 'https://youtu.be/jfKfPfyJRdk?t=3',
    'https://www.youtube.com/watch?list=x&v=jfKfPfyJRdk', 'https://youtube.com/shorts/jfKfPfyJRdk',
    'https://www.youtube.com/live/jfKfPfyJRdk', 'jfKfPfyJRdk']) assert.strictEqual(L.videoId(u), 'jfKfPfyJRdk', u);
  assert.strictEqual(L.videoId('https://example.com/watch?v=abc'), null);
});

test('videoFormula', () => {
  assert.strictEqual(L.videoFormula('=VIDEO("https://youtu.be/jfKfPfyJRdk")'), 'jfKfPfyJRdk');
  assert.strictEqual(L.videoFormula('=video(https://youtu.be/jfKfPfyJRdk)'), 'jfKfPfyJRdk');
  assert.strictEqual(L.videoFormula('=SUM(A1:A3)'), null);
});

test('parseQuotes：沒成交時退回 pz / 買價 / 昨收', () => {
  const q = L.parseQuotes({ msgArray: [
    { c: '2330', n: '台積電', z: '2010.0000', y: '2110.0000', o: '2010', h: '2035', l: '2000', v: '32658', d: '20261211', t: '13:30:00', ex: 'tse' },
    { c: '2317', n: '鴻海', z: '-', pz: '206.5', y: '213', d: '20261211', t: '10:00:00' },
    { c: '2454', n: '聯發科', z: '-', b: '3480.0000_3475.0000_', y: '3795', d: '20261211', t: '10:00:00' },
    { c: '9999', n: '沒資料', z: '-', y: '-' },
  ] });
  assert.strictEqual(q['2330'].price, 2010);
  assert.strictEqual(q['2330'].change, -100);
  assert.ok(Math.abs(q['2330'].pct + 4.739) < 0.01);
  assert.strictEqual(q['2317'].price, 206.5);
  assert.strictEqual(q['2454'].price, 3480);
  assert.strictEqual(q['9999'], undefined);
});

test('quoteUrl 同時查上市上櫃', () => {
  assert.match(decodeURIComponent(L.quoteUrl(['2330', '6488'], 1)), /ex_ch=tse_2330\.tw\|otc_2330\.tw\|tse_6488\.tw\|otc_6488\.tw&/);
});

test('isClosed', () => {
  const now = new Date(2026, 11, 11, 10, 0);
  assert.strictEqual(L.isClosed({ date: '20261211', time: '10:00:00' }, now), false);
  assert.strictEqual(L.isClosed({ date: '20261211', time: '13:30:00' }, now), true);
  assert.strictEqual(L.isClosed({ date: '20261210', time: '11:00:00' }, now), true);
});

test('格式化', () => {
  assert.strictEqual(L.f2(2010), '2,010.00');
  assert.strictEqual(L.signed(-4.95), '-4.95');
  assert.strictEqual(L.signed(1.2, '%'), '+1.20%');
  assert.strictEqual(L.int(338925), '338,925');
});
