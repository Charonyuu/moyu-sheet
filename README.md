# 試算表摸魚

Chrome 擴充（MV3）。打開一張看起來像報表的試算表，裡面其實是自選股報價和塞進儲存格的 YouTube 影片；按 Esc 換成正經的部門預算表。

- 報價：證交所 `mis.twse.com.tw/stock/api/getStockInfo.jsp`，上市上櫃一起查，預設每 10 秒更新。漲紅跌綠用淡底條件格式。僅供參考，可能有延遲。
- 影片：選一格，按「插入影片」或在公式列打 `=VIDEO("YouTube 網址")`，也可以選格子直接貼網址。影片預設一格大，拉右下角放大，雙擊控制點回到一格大；按一下控制點就選到影片那格，按 Delete 移除。
- 老闆鍵：Esc（影片會暫停藏起來，再按一次還原）。快速開啟：Alt+Shift+S。
- 設定（右上滑桿圖示或 popup「管理」）：加減自選股、拖曳排序、更新頻率、老闆鍵時要不要暫停影片。資料只存在 `chrome.storage.local`。

## 安裝

1. 下載這個 repo（綠色 Code 按鈕 → Download ZIP，解壓縮），或 `git clone`。
2. Chrome 開 `chrome://extensions`，打開右上角「開發人員模式」。
3. 按「載入未封裝項目」，選這個資料夾。

Chrome 線上應用程式商店版本審核中，上架後會放連結。

## YouTube 嵌入的坑

擴充自己的頁面（`chrome-extension://`）嵌 YouTube 會出現「錯誤 153」（沒有 Referer）。`sheet.js` 開頭用 declarativeNetRequest（權限是不跳警告的 `declarativeNetRequestWithHostAccess`，只對 `www.youtube-nocookie.com` 有效）**session rule**、`initiatorDomains: [擴充 id]` 只替本擴充發出的內嵌補 Referer，而且要在建 iframe 之前設好。第一次試在背景頁註冊 dynamic rule 沒成功，現行寫法實測能播。點影片後焦點會進 iframe，`sheet.js` 會把焦點拉回來，Esc 才一直有效。

## 檔案

- `sheet.html/css/js`：試算表頁（報價、影片物件、老闆鍵、設定）
- `lib.js`：純函式（網址解析、報價解析、格式化）
- `popup.html/js`、`background.js`（快捷鍵）
- `promo/store-shots.cjs`：拍商店截圖和小型宣傳圖（`promo/tile.html`）

## 測試

```bash
node --test test/lib.test.js
```

```bash
node test/e2e.cjs
```

e2e 用 `~/ig-get` 的 playwright-core 和 Playwright 的 Chrome for Testing（正式版 Google Chrome 137 起不吃 `--load-extension`），實際抓報價、插影片（確認真的在播）、拉大、老闆鍵暫停、重開後保留位置大小、設定、popup，截圖到 `promo/`。

## 安裝（開發者模式）

`chrome://extensions` → 開啟開發人員模式 → 載入未封裝項目 → 選這個資料夾。

## 隱私

不蒐集任何資料，設定只存在瀏覽器，詳見 [PRIVACY.md](PRIVACY.md)。

## 授權

MIT。
