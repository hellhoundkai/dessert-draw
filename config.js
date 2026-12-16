/**
 * 甜蜜抽抽樂｜Firebase Cloud Firestore 全域設定檔
 *
 * 專案：dessert-draw（區域：asia-east1 台灣）
 * 資料庫路徑：/apps/dessert-draw
 */
window.DESSERT_APP_CONFIG = {
  FIREBASE_CONFIG: {
    apiKey: 'AIzaSyACtKSUhhePLuf-rOCkH2gE1vLibmXuMk8',
    authDomain: 'dessert-draw.firebaseapp.com',
    projectId: 'dessert-draw',
    storageBucket: 'dessert-draw.firebasestorage.app',
    messagingSenderId: '61779475047',
    appId: '1:61779475047:web:5668cc8063726bfb47f2c2'
  },

  // Firestore 單一狀態文件路徑
  FIRESTORE_COLLECTION: 'apps',
  FIRESTORE_DOC_ID: 'dessert-draw',

  // Firebase Console 快速連結（供管理介面開啟查看）
  CONSOLE_URL: 'https://console.firebase.google.com/project/dessert-draw/firestore/databases/-default-/data/~2Fapps~2Fdessert-draw',

  // 從原 Google Sheet 匯入的初始點心清單（首次連線若資料庫為空將自動寫入）
  INITIAL_DESSERTS: [
    { id: 'd_7fb327f1', name: '星太郎點心麵', emoji: '🥧', initial: 90, remaining: 90 },
    { id: 'd_03948bfb', name: '麥香紅茶', emoji: '🍵', initial: 72, remaining: 72 },
    { id: 'd_ef6c12ac', name: '科學麵', emoji: '🍪', initial: 50, remaining: 50 },
    { id: 'd_a7e7a355', name: '士力架', emoji: '🍫', initial: 74, remaining: 74 },
    { id: 'd_a9c18e3e', name: 'MM巧克力', emoji: '🍫', initial: 50, remaining: 50 },
    { id: 'd_d5967cb2', name: '彩紅糖', emoji: '🍬', initial: 60, remaining: 60 },
    { id: 'd_3c64f66b', name: '三角巧克力', emoji: '🍫', initial: 50, remaining: 50 },
    { id: 'd_85f6b14e', name: '軟糖一把', emoji: '🍬', initial: 100, remaining: 100 }
  ]
};
