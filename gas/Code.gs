/**
 * 甜蜜抽抽樂｜Google Apps Script 後端 API
 *
 * 使用方式：
 * 1. 開啟試算表「甜蜜抽抽樂－甜點資料庫」
 * 2. 點選上方選單「擴充功能 (Extensions)」→「Apps Script」
 * 3. 將此檔案內容完整貼入 Code.gs 並儲存
 * 4. 點選右上角「部署 (Deploy)」→「新增部署作業 (New deployment)」
 *    - 類型：網頁應用程式 (Web app)
 *    - 執行身分：我 (Me)
 *    - 誰可以存取：所有人 (Anyone)
 * 5. 複製產生的網頁應用程式網址 (https://script.google.com/macros/s/.../exec)，貼到前端網頁設定中即可！
 */

const SHEET_DESSERTS = 'Desserts';
const SHEET_STATS = 'Stats';

const SAMPLE_DESSERTS = [
  { id: 'd1', name: '草莓鮮奶油蛋糕', emoji: '🍓', initial: 3, remaining: 3 },
  { id: 'd2', name: '經典提拉米蘇', emoji: '🍰', initial: 2, remaining: 2 },
  { id: 'd3', name: '法式脆皮可麗露', emoji: '🥐', initial: 3, remaining: 3 },
  { id: 'd4', name: '宇治抹茶千層', emoji: '🍵', initial: 2, remaining: 2 },
  { id: 'd5', name: '手工焦糖烤布丁', emoji: '🍮', initial: 2, remaining: 2 }
];

function doGet(e) {
  try {
    const state = readState_();
    return jsonResponse_({ ok: true, state: state });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // 最多等待 10 秒取得鎖定，防止多人同時抽獎超抽
    lock.waitLock(10000);

    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = payload.action;

    let result = { ok: true };

    switch (action) {
      case 'draw':
        result = handleDraw_(payload);
        break;
      case 'batchDraw':
        result = handleBatchDraw_(payload);
        break;
      case 'add':
        result = handleAdd_(payload);
        break;
      case 'batchAdd':
        result = handleBatchAdd_(payload);
        break;
      case 'updateQty':
        result = handleUpdateQty_(payload);
        break;
      case 'delete':
        result = handleDelete_(payload);
        break;
      case 'resetRound':
        result = handleResetRound_();
        break;
      case 'loadSample':
        result = handleLoadSample_();
        break;
      case 'clearAll':
        result = handleClearAll_();
        break;
      case 'setMystery':
        result = handleSetMystery_(payload);
        break;
      default:
        result = { ok: false, error: '未知的操作：' + action };
    }

    return jsonResponse_(result);
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

/* ==================== 各項業務邏輯 ==================== */

function handleDraw_(payload) {
  const state = readState_();
  const available = state.desserts.filter(function (d) { return d.remaining > 0; });
  const totalRemaining = available.reduce(function (sum, d) { return sum + d.remaining; }, 0);

  if (totalRemaining <= 0) {
    return { ok: false, error: '今日甜點已全數抽完！', state: state };
  }

  const preferredId = payload && payload.preferredId ? String(payload.preferredId) : '';
  const preferredName = payload && payload.preferredName ? String(payload.preferredName) : '';
  let winner = null;
  let conflict = false;

  // 若前端已於 0.5 秒內先抽出結果，優先扣除該品項（確保前後端一致）
  if (preferredId || preferredName) {
    winner = available.find(function (d) {
      return (preferredId && d.id === preferredId) || (preferredName && d.name === preferredName);
    }) || null;
    if (!winner) {
      conflict = true;
    }
  }

  // 若未指定或指定品項剛好被同時搶光，依剩餘份數做加權隨機
  if (!winner) {
    let r = Math.floor(Math.random() * totalRemaining);
    winner = available[0];
    for (let i = 0; i < available.length; i++) {
      if (r < available[i].remaining) {
        winner = available[i];
        break;
      }
      r -= available[i].remaining;
    }
  }

  winner.remaining = Math.max(0, winner.remaining - 1);
  state.drawnCount = (state.drawnCount || 0) + 1;

  writeState_(state);
  return { ok: true, winner: winner, conflict: conflict, state: state };
}

function handleBatchDraw_(payload) {
  const items = Array.isArray(payload && payload.items) ? payload.items : [];
  const state = readState_();

  if (items.length === 0) {
    return { ok: true, state: state };
  }

  items.forEach(function (req) {
    const preferredId = req && req.id ? String(req.id) : '';
    const preferredName = req && req.name ? String(req.name) : '';
    const available = state.desserts.filter(function (d) { return d.remaining > 0; });
    if (available.length === 0) return;

    let target = available.find(function (d) {
      return (preferredId && d.id === preferredId) || (preferredName && d.name === preferredName);
    }) || null;

    if (!target) {
      const totalRemaining = available.reduce(function (sum, d) { return sum + d.remaining; }, 0);
      let r = Math.floor(Math.random() * totalRemaining);
      target = available[0];
      for (let i = 0; i < available.length; i++) {
        if (r < available[i].remaining) {
          target = available[i];
          break;
        }
        r -= available[i].remaining;
      }
    }

    target.remaining = Math.max(0, target.remaining - 1);
    state.drawnCount = (state.drawnCount || 0) + 1;
  });

  writeState_(state);
  return { ok: true, state: state };
}

function handleAdd_(payload) {
  const name = String(payload.name || '').trim();
  const qty = Math.max(1, parseInt(payload.qty, 10) || 1);
  const emoji = String(payload.emoji || '🍰').trim() || '🍰';

  if (!name) {
    return { ok: false, error: '請輸入甜點名稱' };
  }

  const state = readState_();
  const existing = state.desserts.find(function (d) { return d.name === name; });
  if (existing) {
    existing.remaining += qty;
    existing.initial += qty;
    existing.emoji = emoji;
  } else {
    state.desserts.push({
      id: generateId_(),
      name: name,
      emoji: emoji,
      initial: qty,
      remaining: qty
    });
  }

  writeState_(state);
  return { ok: true, state: state };
}

function handleBatchAdd_(payload) {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) {
    return { ok: false, error: '沒有可匯入的甜點項目' };
  }

  const state = readState_();
  items.forEach(function (item) {
    const name = String(item.name || '').trim();
    const qty = Math.max(1, parseInt(item.qty, 10) || 1);
    const emoji = String(item.emoji || '🍰').trim() || '🍰';
    if (!name) return;

    const existing = state.desserts.find(function (d) { return d.name === name; });
    if (existing) {
      existing.remaining += qty;
      existing.initial += qty;
    } else {
      state.desserts.push({
        id: generateId_(),
        name: name,
        emoji: emoji,
        initial: qty,
        remaining: qty
      });
    }
  });

  writeState_(state);
  return { ok: true, state: state };
}

function handleUpdateQty_(payload) {
  const id = String(payload.id || '');
  const delta = parseInt(payload.delta, 10) || 0;
  const state = readState_();
  const item = state.desserts.find(function (d) { return d.id === id; });

  if (!item) {
    return { ok: false, error: '找不到指定的甜點', state: state };
  }

  item.remaining = Math.max(0, item.remaining + delta);
  if (item.remaining > item.initial) {
    item.initial = item.remaining;
  }

  writeState_(state);
  return { ok: true, state: state };
}

function handleDelete_(payload) {
  const id = String(payload.id || '');
  const state = readState_();
  state.desserts = state.desserts.filter(function (d) { return d.id !== id; });
  writeState_(state);
  return { ok: true, state: state };
}

function handleResetRound_() {
  const state = readState_();
  state.desserts.forEach(function (d) {
    d.remaining = Math.max(1, d.initial || 1);
  });
  state.drawnCount = 0;
  writeState_(state);
  return { ok: true, state: state };
}

function handleLoadSample_() {
  const state = readState_();
  state.desserts = SAMPLE_DESSERTS.map(function (d) {
    return {
      id: generateId_(),
      name: d.name,
      emoji: d.emoji,
      initial: d.initial,
      remaining: d.remaining
    };
  });
  state.drawnCount = 0;
  writeState_(state);
  return { ok: true, state: state };
}

function handleClearAll_() {
  const state = readState_();
  state.desserts = [];
  state.drawnCount = 0;
  writeState_(state);
  return { ok: true, state: state };
}

function handleSetMystery_(payload) {
  const state = readState_();
  state.mysteryMode = Boolean(payload.mysteryMode);
  writeState_(state);
  return { ok: true, state: state };
}

/* ==================== 試算表讀寫工具 ==================== */

function getSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let dessertsSheet = ss.getSheetByName(SHEET_DESSERTS);
  if (!dessertsSheet) {
    dessertsSheet = ss.insertSheet(SHEET_DESSERTS);
    dessertsSheet.appendRow(['id', 'name', 'emoji', 'initial', 'remaining']);
  }
  let statsSheet = ss.getSheetByName(SHEET_STATS);
  if (!statsSheet) {
    statsSheet = ss.insertSheet(SHEET_STATS);
    statsSheet.getRange(1, 1, 4, 2).setValues([
      ['key', 'value'],
      ['drawnCount', 0],
      ['mysteryMode', false],
      ['lastUpdated', '']
    ]);
  }
  return { dessertsSheet: dessertsSheet, statsSheet: statsSheet };
}

function readState_() {
  const sheets = getSheets_();
  const dValues = sheets.dessertsSheet.getDataRange().getValues();
  const desserts = [];

  for (let i = 1; i < dValues.length; i++) {
    const row = dValues[i];
    const name = String(row[1] || '').trim();
    if (!name) continue;
    const id = String(row[0] || '').trim() || ('row_' + i);
    const emoji = String(row[2] || '').trim() || '🍰';
    const initial = Math.max(0, parseInt(row[3], 10) || 0);
    const remaining = Math.max(0, parseInt(row[4], 10) || 0);
    desserts.push({
      id: id,
      name: name,
      emoji: emoji,
      initial: initial,
      remaining: remaining
    });
  }

  const sValues = sheets.statsSheet.getDataRange().getValues();
  const statsMap = {};
  for (let i = 1; i < sValues.length; i++) {
    const k = String(sValues[i][0] || '').trim();
    if (k) statsMap[k] = sValues[i][1];
  }

  return {
    desserts: desserts,
    drawnCount: parseInt(statsMap.drawnCount, 10) || 0,
    mysteryMode: statsMap.mysteryMode === true || String(statsMap.mysteryMode).toLowerCase() === 'true',
    lastUpdated: String(statsMap.lastUpdated || '')
  };
}

function writeState_(state) {
  const sheets = getSheets_();
  const dSheet = sheets.dessertsSheet;

  // 清空舊資料並寫入最新甜點清單
  const maxRows = Math.max(dSheet.getLastRow(), 1);
  if (maxRows > 1) {
    dSheet.getRange(2, 1, maxRows - 1, 5).clearContent();
  }

  if (state.desserts.length > 0) {
    const rows = state.desserts.map(function (d) {
      return [d.id, d.name, d.emoji, d.initial, d.remaining];
    });
    dSheet.getRange(2, 1, rows.length, 5).setValues(rows);
  }

  const nowIso = new Date().toISOString();
  state.lastUpdated = nowIso;

  sheets.statsSheet.getRange(1, 1, 4, 2).setValues([
    ['key', 'value'],
    ['drawnCount', state.drawnCount || 0],
    ['mysteryMode', Boolean(state.mysteryMode)],
    ['lastUpdated', nowIso]
  ]);
}

function generateId_() {
  return 'd_' + Utilities.getUuid().slice(0, 8);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
