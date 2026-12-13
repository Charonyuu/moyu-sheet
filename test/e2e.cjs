// 端對端自測：載入 unpacked 擴充，抓真報價、插入影片、老闆鍵、設定、popup，截圖到 promo/
// 用法：node test/e2e.cjs   （要 ~/ig-get 的 playwright-core 和 Playwright 的 Chrome for Testing；
// 正式版 Google Chrome 137 起不吃 --load-extension）
const { chromium } = require(process.env.HOME + '/ig-get/node_modules/playwright-core');
const path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert');

const EXT = path.resolve(__dirname, '..');
const OUT = path.join(EXT, 'promo');
const CFT = fs.readdirSync(path.join(os.homedir(), 'Library/Caches/ms-playwright')).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
const EXE = path.join(os.homedir(), 'Library/Caches/ms-playwright', CFT, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const VIDEO = process.env.VIDEO || 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'moyu-'));
  const ctx = await chromium.launchPersistentContext(prof, {
    executablePath: EXE, headless: false, viewport: { width: 1280, height: 800 }, locale: 'zh-TW',
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--autoplay-policy=no-user-gesture-required'],
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const p = ctx.pages()[0] || await ctx.newPage();
  const shot = (name, page = p) => page.screenshot({ path: path.join(OUT, name + '.png') });

  // 1. 主畫面：真的抓到報價
  await p.goto(`chrome-extension://${id}/sheet.html`);
  await p.waitForFunction(() => /\d/.test(document.querySelectorAll('[data-r="3"]')[2]?.textContent || ''), null, { timeout: 20000 });
  const row = await p.$$eval('[data-r="3"]', (els) => els.map((e) => e.textContent));
  console.log('第 3 列：', row.slice(0, 10).join(' | '));
  console.log('狀態列：', await p.textContent('#status'));
  assert.strictEqual(row[1], '台積電');
  await shot('1-main');

  // 2. 設定：加一檔、確認名稱查得到，取消
  await p.click('#settingsBtn');
  await p.fill('#addCode', '2412');
  await p.click('#addForm button');
  await p.waitForFunction(() => document.querySelector('#list').textContent.includes('中華電'), null, { timeout: 15000 });
  await shot('4-settings');
  await p.fill('#addCode', '9999');
  await p.click('#addForm button');
  await p.waitForSelector('#addErr:not([hidden])');
  console.log('錯誤提示：', await p.textContent('#addErr'));
  await p.click('#cancelSettings');

  // 3. 老闆鍵
  await p.keyboard.press('Escape');
  assert.strictEqual(await p.title(), '2026 Q4 部門費用預算');
  await shot('3-boss');
  await p.keyboard.press('Escape');
  assert.strictEqual(await p.title(), 'Q4 營運數據追蹤');

  // 4. 影片：選 L3，公式列打 =VIDEO(...)，影片直接塞在那格播
  await p.click('[data-r="3"][data-c="11"]');
  await p.click('#videoBtn');
  await p.keyboard.type(VIDEO);
  await p.keyboard.press('Enter');
  await p.waitForSelector('.vo:not([hidden]) iframe[src*="youtube-nocookie.com/embed/"]');
  const yt = () => p.frames().find((f) => f.url().includes('youtube-nocookie.com/embed/'));
  await p.waitForFunction(() => true);
  for (let i = 0; i < 60 && !(yt() && await yt().evaluate(() => (document.querySelector('video')?.currentTime || 0) > 1).catch(() => false)); i++) await p.waitForTimeout(500);
  const st = await yt().evaluate(() => { const v = document.querySelector('video'); return { t: v && v.currentTime.toFixed(1), paused: v && v.paused, err: document.querySelector('.ytp-error')?.innerText || null }; });
  const tiny = await (await p.$('.vo')).boundingBox();
  console.log('一格大小的影片：', st, [tiny.width, tiny.height]);
  assert.ok(+st.t >= 1 && !st.err, '影片要真的在播');
  assert.ok(tiny.width < 120 && tiny.height < 40, '影片應該只有一格大');
  await shot('2a-video-tiny');

  // 拉右下角放大
  const h = await (await p.$('.vo .handle')).boundingBox();
  await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await p.mouse.down();
  await p.mouse.move(h.x + 250, h.y + 165, { steps: 12 });
  await p.mouse.up();
  await p.waitForTimeout(1500);
  const big = await (await p.$('.vo')).boundingBox();
  console.log('拉大後：', [big.width, big.height].map(Math.round));
  assert.ok(big.width > 300 && big.height > 160, '拉大後應該變大');
  await shot('2-video');

  // 老闆鍵：先點一下影片（焦點會跑進 iframe），Esc 還是要有效；影片要暫停、藏起來
  await p.mouse.click(big.x + big.width / 2, big.y + big.height / 2);
  await p.waitForTimeout(600);
  await p.mouse.click(big.x + big.width / 2, big.y + big.height / 2); // 再點一下恢復播放
  await p.waitForTimeout(600);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1000);
  const bossSt = { paused: await yt().evaluate(() => document.querySelector('video').paused), hidden: await p.$eval('.vo', (e) => e.hidden), title: await p.title() };
  console.log('老闆鍵後：', bossSt);
  assert.ok(bossSt.paused && bossSt.hidden);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1200);
  const again = await yt().evaluate(() => !document.querySelector('video').paused);
  console.log('還原後在播：', again);
  assert.ok(again);

  // 重開試算表：影片還在原來那格、原來的大小
  await p.reload();
  await p.waitForSelector('.vo:not([hidden]) iframe[src*="youtube-nocookie"]');
  const kept = await (await p.$('.vo')).boundingBox();
  assert.ok(Math.abs(kept.width - big.width) < 2, '重開後大小要保留');

  // 5. popup
  const pop = await ctx.newPage();
  await pop.setViewportSize({ width: 340, height: 460 });
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.waitForTimeout(300);
  await shot('5-popup', pop);

  await ctx.close();
  console.log('全部通過，截圖在', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
