# 🍰 甜蜜抽抽樂（抽甜點系統）

一個輕量、免架伺服器的抽甜點系統，前端可託管於 **GitHub Pages**，資料庫使用 **Google Sheet + Google Apps Script**，支援多人同時用手機抽獎、抽完為止、不記錄參加者姓名。

## 專案結構

- `index.html`：前端抽獎與甜點管理介面（支援手機／平板／電腦）
- `config.js`：前端連線設定檔（填入 Google Apps Script 網址後即可全體自動連線）
- `gas/Code.gs`：Google Apps Script 後端 API（內建 `LockService` 併發鎖定，防止多人同時抽獎超抽）

## Google Sheet 資料庫

- 試算表名稱：**甜蜜抽抽樂－甜點資料庫**
- 試算表網址：https://docs.google.com/spreadsheets/d/1JIF6WnERIwEyJ5nVU20ALORvP49w6YXEMUvdHZGzESA/edit
- 工作表結構：
  - `Desserts`：`id`、`name`、`emoji`、`initial`、`remaining`
  - `Stats`：`drawnCount`、`mysteryMode`、`lastUpdated`

## 部署步驟

### 1. 部署 Google Apps Script（約 2 分鐘）
1. 開啟上述 Google Sheet 試算表。
2. 點選上方選單 **擴充功能（Extensions）** → **Apps Script**。
3. 將本專案中 `gas/Code.gs` 的全部內容貼入編輯器並儲存。
4. 點選右上角 **部署（Deploy）** → **新增部署作業（New deployment）**：
   - 類型（Select type）：**網頁應用程式（Web app）**
   - 執行身分（Execute as）：**我（Me）**
   - 誰可以存取（Who has access）：**所有人（Anyone）**
5. 授權完成後，複製產生的網頁應用程式網址（結尾為 `/exec`）。
6. 將網址貼到本專案的 `config.js` 裡的 `APPS_SCRIPT_URL`。

### 2. 推送到 GitHub 並啟用 GitHub Pages
```bash
git add config.js
git commit -m "設定 Google Apps Script 連線網址"
git remote add origin https://github.com/<你的帳號>/<你的儲存庫名稱>.git
git push -u origin main
```
接著到 GitHub 儲存庫的 **Settings → Pages**，將 **Source** 設為 `Deploy from a branch`，分支選擇 `main` / `/ (root)`，儲存後即可取得公開抽獎網址！
