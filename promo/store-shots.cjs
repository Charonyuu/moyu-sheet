// 商店截圖：真的載入擴充拍 1280x800，外加 440x280 小型宣傳圖。輸出到 OUT（預設 promo/store/）。
// 用法：node promo/store-shots.cjs [輸出資料夾]   （環境需求同 test/e2e.cjs）
const { chromium } = require(process.env.HOME + '/ig-get/node_modules/playwright-core');
const path = require('path'), fs = require('fs'), os = require('os');

const EXT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'store'));
const CFT = fs.readdirSync(path.join(os.homedir(), 'Library/Caches/ms-playwright')).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
const EXE = path.join(os.homedir(), 'Library/Caches/ms-playwright', CFT, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const VID = 'aqz-KE-bpKQ';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'moyu-')), {
    executablePath: EXE, headless: false, viewport: { width: 1280, height: 800 }, locale: 'zh-TW',
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--autoplay-policy=no-user-gesture-required'],
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const p = ctx.pages()[0] || await ctx.newPage();
  const shot = (name, page = p) => page.screenshot({ path: path.join(OUT, name + '.png') });
  const open = async (video) => {
    await p.goto(`chrome-extension://${id}/sheet.html`);
    await p.evaluate((v) => chrome.storage.local.set({ video: v }), video);
    await p.reload();
    await p.waitForFunction(() => /\d/.test(document.querySelectorAll('[data-r="3"]')[2]?.textContent || ''), null, { timeout: 20000 });
    await p.mouse.move(300, 700); // 滑鼠離開影片，播放器控制列才會收起
  };

  // 1. 影片放大在 L3，旁邊是報價
  await open({ id: VID, cell: 'L3', w: 296, h: 167 });
  await p.waitForTimeout(12000);
  await shot('1-sheet-video');
  // 2. 影片縮回一格
  await open({ id: VID, cell: 'L3', w: null, h: null });
  await p.waitForTimeout(6000);
  await p.click('[data-r="5"][data-c="2"]').catch(() => {});
  await shot('2-video-in-cell');
  // 3. 老闆鍵
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  await shot('3-boss-key');
  await p.keyboard.press('Escape');
  // 4. 自選股設定
  await p.click('#settingsBtn');
  await p.fill('#addCode', '2412');
  await p.click('#addForm button');
  await p.waitForFunction(() => document.querySelector('#list').textContent.includes('中華電'), null, { timeout: 15000 });
  await shot('4-watchlist');
  await p.click('#cancelSettings');

  // 5. popup 疊在主畫面右上（兩張都是真畫面）
  await open({ id: VID, cell: 'L3', w: 296, h: 167 });
  await p.waitForTimeout(8000);
  const bg = (await p.screenshot()).toString('base64');
  const pop = await ctx.newPage();
  await pop.setViewportSize({ width: 340, height: 460 });
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.waitForTimeout(500);
  const pp = (await pop.screenshot()).toString('base64');
  await pop.setViewportSize({ width: 1280, height: 800 });
  await pop.setContent(`<body style="margin:0;width:1280px;height:800px;background:url(data:image/png;base64,${bg})">
    <img src="data:image/png;base64,${pp}" style="position:absolute;right:24px;top:8px;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.22),0 0 0 1px rgba(0,0,0,.08)"></body>`);
  await shot('5-popup', pop);

  // 小型宣傳圖 440x280
  const icon = fs.readFileSync(path.join(EXT, 'icons/icon.svg'), 'utf8');
  await pop.setViewportSize({ width: 440, height: 280 });
  await pop.setContent(fs.readFileSync(path.join(__dirname, 'tile.html'), 'utf8').replace('<!--ICON-->', icon));
  await pop.waitForTimeout(300);
  await shot('small-promo-440x280', pop);

  await ctx.close();
  console.log('完成：', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
