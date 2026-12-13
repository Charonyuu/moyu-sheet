# 試算表摸魚 隱私權政策

最後更新：2026-12-14

「試算表摸魚」（以下稱本擴充）是一個 Chrome 擴充功能，在一張試算表樣式的頁面裡顯示你自選的台股報價和你貼上的 YouTube 影片。本擴充沒有開發者自己的伺服器，不蒐集、不上傳、不販售任何使用者資料。

## 存在你電腦上的資料

以下設定只用 `chrome.storage.local` 存在你自己的瀏覽器，不會傳給開發者：

- 自選股代號清單與排序
- 報價更新頻率、按老闆鍵時是否暫停影片
- 目前插入的影片 ID、所在儲存格與大小

移除本擴充時，Chrome 會一併刪除這些資料。

## 會連到的外部網站

本擴充只連到兩個網站，都是為了顯示你要看的內容：

1. **臺灣證券交易所 基本市況報導網站**（`mis.twse.com.tw`）：用你的自選股代號查詢報價。請求內容只有股票代號，對方會看到一般網路請求會帶的資訊（例如 IP 位址）。報價可能延遲，僅供參考，不構成任何投資建議。
2. **YouTube 隱私強化模式**（`www.youtube-nocookie.com`）：只有在你插入影片時，才以內嵌播放器載入該影片。播放器由 YouTube 提供，適用 [Google 隱私權政策](https://policies.google.com/privacy)。本擴充會替「自己頁面發出的內嵌請求」補上一個固定的 Referer 標頭（`https://moyu-sheet.local/`），因為 YouTube 拒絕沒有 Referer 的內嵌；這個標頭不含任何個人資料，也不影響你瀏覽的其他網頁。

本擴充不讀取你的瀏覽紀錄、分頁、Cookie、密碼或其他網頁內容，不放廣告，也沒有任何分析或追蹤程式。

## 聯絡

有問題請到 GitHub 開 issue：https://github.com/Charonyuu/moyu-sheet/issues

---

# Privacy Policy (English)

Last updated: 2026-12-14

Moyu Sheet ("the extension") shows your own Taiwan stock watchlist quotes and a YouTube video you paste, inside a spreadsheet-style page. The extension has no developer server and does not collect, upload or sell any user data.

**Stored locally only** (`chrome.storage.local`, never sent to the developer): your watchlist codes and order, refresh interval, whether to pause the video on the boss key, and the current video ID, cell and size. Removing the extension deletes this data.

**External sites contacted**, only to show what you asked for:

1. **Taiwan Stock Exchange market information site** (`mis.twse.com.tw`): queried with your watchlist codes only. Quotes may be delayed, are for reference only, and are not investment advice.
2. **YouTube privacy-enhanced mode** (`www.youtube-nocookie.com`): loaded only when you insert a video, through YouTube's embedded player, which is subject to the [Google Privacy Policy](https://policies.google.com/privacy). The extension sets a fixed Referer header (`https://moyu-sheet.local/`) on embed requests made by its own page, because YouTube refuses embeds without one. The header contains no personal data and does not affect any other website.

The extension does not read your browsing history, tabs, cookies, passwords or page content, shows no ads, and contains no analytics or tracking.

Contact: https://github.com/Charonyuu/moyu-sheet/issues
