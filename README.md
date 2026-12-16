# 🍰 甜蜜抽抽樂（抽甜點系統）

一個免架伺服器、毫秒級即時同步的抽甜點系統，前端託管於 **GitHub Pages**，資料庫使用 **Firebase Cloud Firestore（台灣區 `asia-east1`）**，支援多人同時用手機抽獎、抽完為止、不記錄參加者姓名。

## 線上網址
- **抽甜點公開網址**：https://hellhoundkai.github.io/dessert-draw/
- **Firebase Console**：https://console.firebase.google.com/project/dessert-draw/firestore

## 專案結構
- `index.html`：前端抽獎與甜點管理介面（使用 Firebase Web SDK `onSnapshot` 即時推播 + `runTransaction` 交易防超抽）
- `config.js`：Firebase 連線設定與初始點心清單（從原 Google Sheet 移轉的 8 種點心，共 546 份）
- `firestore.rules`：Cloud Firestore 安全規則（僅開放 `/apps/dessert-draw` 單一狀態文件並強制驗證 Schema）
