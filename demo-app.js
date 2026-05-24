const STORAGE_KEY = "asset-ledger-demo-v1";
const STORAGE_BACKUP_KEY = "asset-ledger-demo-v1-backup";
const STORAGE_MIRROR_KEY = "asset-ledger-demo-v1-mirror";
const STORAGE_DATED_BACKUP_PREFIX = "asset-ledger-demo-v1-daily-";
const PLATFORM_PRESET_VERSION = 4;

const CATEGORIES = ["现金", "基金", "股票", "数字货币", "黄金", "保险", "债权", "负债"];
const CURRENCIES = ["CNY", "HKD", "JPY", "USD"];
const COLORS = ["#0072B2", "#E69F00", "#D55E00", "#CC79A7", "#F0C808", "#56B4E9", "#8B5CF6", "#6B7280"];
const PLATFORM_ALIASES = {
  银行账户: "bank-account",
  基金账户: "fund-account",
  股票账户: "stock-account",
  黄金账户: "gold-account",
};

const defaultState = {
  platformPresetVersion: PLATFORM_PRESET_VERSION,
  rates: {
    CNY: 1,
    HKD: 0.92,
    JPY: 0.05,
    USD: 7.2,
  },
  platforms: buildDefaultPlatforms(),
  snapshots: importedSnapshots(),
};

let state = loadState();

const el = {
  grossAssets: document.querySelector("#grossAssets"),
  liabilities: document.querySelector("#liabilities"),
  netAssets: document.querySelector("#netAssets"),
  latestDate: document.querySelector("#latestDate"),
  pieSubtitle: document.querySelector("#pieSubtitle"),
  platformCategory: document.querySelector("#platformCategory"),
  platformCurrencies: document.querySelector("#platformCurrencies"),
  platformName: document.querySelector("#platformName"),
  platformList: document.querySelector("#platformList"),
  platformForm: document.querySelector("#platformForm"),
  snapshotDate: document.querySelector("#snapshotDate"),
  snapshotNote: document.querySelector("#snapshotNote"),
  entryRows: document.querySelector("#entryRows"),
  historyRows: document.querySelector("#historyRows"),
  currentEntryTotal: document.querySelector("#currentEntryTotal"),
  saveSnapshotBtn: document.querySelector("#saveSnapshotBtn"),
  clearEntryBtn: document.querySelector("#clearEntryBtn"),
  exportExcelBtn: document.querySelector("#exportExcelBtn"),
  exportJsonBtn: document.querySelector("#exportJsonBtn"),
  importJsonInput: document.querySelector("#importJsonInput"),
  categoryPie: document.querySelector("#categoryPie"),
  trendBars: document.querySelector("#trendBars"),
  snapshotDialog: document.querySelector("#snapshotDialog"),
  snapshotDialogTitle: document.querySelector("#snapshotDialogTitle"),
  snapshotDialogSummary: document.querySelector("#snapshotDialogSummary"),
  snapshotDialogNote: document.querySelector("#snapshotDialogNote"),
  snapshotDetailRows: document.querySelector("#snapshotDetailRows"),
  closeSnapshotDialog: document.querySelector("#closeSnapshotDialog"),
};

function loadState() {
  const loaded = readStoredState(STORAGE_KEY) || readStoredState(STORAGE_MIRROR_KEY) || readStoredState(STORAGE_BACKUP_KEY);
  if (!loaded) return structuredClone(defaultState);
  try {
    const nextState = normalizeState(loaded.state);
    persistState(nextState);
    return nextState;
  } catch (error) {
    console.warn("资产台账恢复失败，已回到默认数据。", error);
    return structuredClone(defaultState);
  }
}

function readStoredState(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return { key, state: JSON.parse(raw) };
  } catch (error) {
    console.warn(`台账存储 ${key} 解析失败。`, error);
    return null;
  }
}

function normalizeState(parsed) {
  const nextState = {
    platformPresetVersion: parsed.platformPresetVersion || 1,
    rates: { ...defaultState.rates, ...parsed.rates },
    platforms: Array.isArray(parsed.platforms) ? parsed.platforms : defaultState.platforms,
    snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
  };
  if (nextState.platformPresetVersion < PLATFORM_PRESET_VERSION) {
    nextState.platforms = buildDefaultPlatforms();
    nextState.platformPresetVersion = PLATFORM_PRESET_VERSION;
  }
  nextState.platforms = normalizePlatforms(nextState.platforms);
  nextState.snapshots = mergeImportedSnapshots(nextState.snapshots);
  return nextState;
}

function buildDefaultPlatforms() {
  return [
    { id: "cmb-bank", name: "示例银行 A", category: "现金", currencies: ["CNY", "HKD", "JPY", "USD"] },
    { id: "boc-bank", name: "示例银行 B", category: "现金", currencies: ["CNY", "HKD", "JPY", "USD"] },
    { id: "tencent-cash", name: "移动支付钱包（示例）", category: "现金", currencies: ["CNY"] },
    { id: "alipay-cash", name: "日常零钱账户（示例）", category: "现金", currencies: ["CNY"] },
    { id: "cmb-fund", name: "稳健基金（示例）", category: "基金", currencies: ["CNY"] },
    { id: "tencent-fund", name: "理财账户（示例）", category: "基金", currencies: ["CNY"] },
    { id: "alipay-fund", name: "成长基金（示例）", category: "基金", currencies: ["CNY"] },
    { id: "alipay-gold", name: "黄金账户（示例）", category: "黄金", currencies: ["CNY"] },
    { id: "dg-securities", name: "A 股账户（示例）", category: "股票", currencies: ["CNY"] },
    { id: "eastmoney", name: "证券账户（示例）", category: "股票", currencies: ["CNY"] },
    { id: "ibkr", name: "海外券商（示例）", category: "股票", currencies: ["USD", "HKD", "JPY", "CNY"] },
    { id: "crypto-wallet", name: "数字钱包（示例）", category: "数字货币", currencies: ["USD", "CNY"] },
    { id: "life-insurance", name: "保险账户（示例）", category: "保险", currencies: ["CNY"] },
    { id: "rent-deposit", name: "押金/应收款（示例）", category: "债权", currencies: ["CNY"] },
    { id: "demo-credit-card", name: "信用卡/借款（示例）", category: "负债", currencies: ["CNY"] },
  ];
}

function importedSnapshots() {
  return Array.isArray(window.EXCEL_IMPORTED_SNAPSHOTS)
    ? structuredClone(window.EXCEL_IMPORTED_SNAPSHOTS)
    : [];
}

function mergeImportedSnapshots(existing) {
  const byDate = new Map(importedSnapshots().map((snapshot) => [snapshot.date, snapshot]));
  for (const snapshot of existing) byDate.set(snapshot.date, snapshot);
  return [...byDate.values()].map(migrateSnapshot).sort((a, b) => a.date.localeCompare(b.date));
}

function migrateSnapshot(snapshot) {
  return {
    ...snapshot,
    entries: snapshot.entries.map(migrateEntry),
  };
}

function migrateEntry(entry) {
  const platform = platformById(entry.platformId) || platformByName(entry.platform);
  if (!platform) {
    return {
      ...entry,
      category: normalizeCategory(entry.category),
    };
  }
  return {
    ...entry,
    platformId: platform.id,
    platform: platform.name,
    category: normalizeCategory(platform.category),
  };
}

function platformById(id) {
  return buildDefaultPlatforms().find((platform) => platform.id === id);
}

function platformByName(name) {
  const id = PLATFORM_ALIASES[name];
  if (id) return platformById(id);
  return buildDefaultPlatforms().find((platform) => platform.name === name);
}

function normalizeCategory(category) {
  return category === "银行卡" ? "现金" : category;
}

function normalizePlatforms(platforms) {
  return platforms.map((platform) => {
    const normalized = {
      ...platform,
      category: normalizeCategory(platform.category),
    };
    if (Array.isArray(platform.currencies)) return normalized;
    return {
      ...normalized,
      currencies: [platform.currency || "CNY"],
    };
  });
}

function saveState() {
  persistState(state);
}

function persistState(nextState) {
  const serialized = JSON.stringify(nextState);
  const previous = localStorage.getItem(STORAGE_KEY);
  const backup = previous || serialized;
  localStorage.setItem(STORAGE_BACKUP_KEY, backup);
  localStorage.setItem(STORAGE_KEY, serialized);
  localStorage.setItem(STORAGE_MIRROR_KEY, serialized);
  localStorage.setItem(`${STORAGE_DATED_BACKUP_PREFIX}${today()}`, serialized);
  if (localStorage.getItem(STORAGE_KEY) !== serialized || localStorage.getItem(STORAGE_MIRROR_KEY) !== serialized) {
    throw new Error("本地存储写入校验失败");
  }
}

function verifySnapshotSaved(snapshot) {
  const stored = readStoredState(STORAGE_KEY);
  return Boolean(stored?.state?.snapshots?.some((item) => item.id === snapshot.id && item.date === snapshot.date));
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function money(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function number(value) {
  return new Intl.NumberFormat("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function rateOf(currency) {
  return Number(state.rates[currency] || 0);
}

function entryCny(entry) {
  return Number(entry.amount || 0) * rateOf(entry.currency);
}

function summarize(snapshot) {
  if (!snapshot) return { gross: 0, liabilities: 0, net: 0, byCategory: {} };
  const byCategory = {};
  let gross = 0;
  let liabilities = 0;

  for (const entry of snapshot.entries) {
    const value = entryCny(entry);
    byCategory[entry.category] = (byCategory[entry.category] || 0) + value;
    if (entry.category === "负债") liabilities += value;
    else gross += value;
  }

  return { gross, liabilities, net: gross - liabilities, byCategory };
}

function latestSnapshot() {
  return [...state.snapshots].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
}

function chartCategories(snapshot) {
  const seen = new Set(CATEGORIES);
  state.platforms.forEach((platform) => seen.add(platform.category));
  snapshot?.entries.forEach((entry) => seen.add(entry.category));
  return [...seen].filter(Boolean);
}

function categoryColor(category, index) {
  const fixedIndex = CATEGORIES.indexOf(category);
  if (fixedIndex >= 0) return COLORS[fixedIndex];
  return `hsl(${(index * 53 + 210) % 360} 68% 45%)`;
}

function fillOptions() {
  el.platformCategory.innerHTML = CATEGORIES.map((item) => `<option value="${item}">${item}</option>`).join("");
  el.platformCurrencies.innerHTML = CURRENCIES
    .map(
      (currency) => `
        <label class="currency-option">
          <input type="checkbox" value="${currency}" ${currency === "CNY" ? "checked" : ""}>
          <span>${currency}</span>
        </label>
      `,
    )
    .join("");
}

function renderPlatforms() {
  el.platformList.innerHTML = "";
  for (const platform of state.platforms) {
    const item = document.querySelector("#platformItemTemplate").content.firstElementChild.cloneNode(true);
    item.querySelector('[data-field="name"]').textContent = platform.name;
    item.querySelector('[data-field="meta"]').textContent = `${platform.category} · ${platform.currencies.join(" / ")}`;
    item.querySelector('[data-action="delete"]').addEventListener("click", () => {
      state.platforms = state.platforms.filter((target) => target.id !== platform.id);
      saveState();
      renderAll();
    });
    el.platformList.appendChild(item);
  }
}

function renderEntryRows() {
  el.entryRows.innerHTML = "";
  for (const platform of state.platforms) {
    const tr = document.createElement("tr");
    tr.dataset.platformId = platform.id;
    tr.dataset.platform = platform.name;
    tr.dataset.category = platform.category;
    tr.innerHTML = `
      <td>${platform.name}</td>
      <td>${platform.category}</td>
      <td><input class="amount-input" type="text" inputmode="decimal" placeholder="0.00"></td>
      <td>
        <select class="currency-select">
          ${platform.currencies.map((currency) => `<option value="${currency}">${currency}</option>`).join("")}
        </select>
      </td>
      <td class="money-cell converted">¥0.00</td>
    `;
    const amountInput = tr.querySelector(".amount-input");
    const currencySelect = tr.querySelector(".currency-select");
    amountInput.addEventListener("input", () => updateEntryRow(tr));
    currencySelect.addEventListener("change", () => updateEntryRow(tr));
    el.entryRows.appendChild(tr);
  }
  updateCurrentEntryTotal();
}

function renderSummary() {
  const latest = latestSnapshot();
  const summary = summarize(latest);
  el.grossAssets.textContent = money(summary.gross);
  el.liabilities.textContent = money(summary.liabilities);
  el.netAssets.textContent = money(summary.net);
  el.latestDate.textContent = latest ? latest.date : "暂无";
  el.pieSubtitle.textContent = latest ? `${latest.date} · ${money(summary.net)} 净资产` : "暂无快照";
}

function renderHistory() {
  el.historyRows.innerHTML = "";
  const snapshots = [...state.snapshots].sort((a, b) => b.date.localeCompare(a.date));
  if (!snapshots.length) {
    el.historyRows.innerHTML = `<tr><td class="empty-state" colspan="7">暂无历史快照</td></tr>`;
    return;
  }

  for (const snapshot of snapshots) {
    const summary = summarize(snapshot);
    const tr = document.createElement("tr");
    tr.className = "history-row";
    tr.tabIndex = 0;
    const note = snapshot.note || "";
    tr.innerHTML = `
      <td>${snapshot.date}</td>
      <td class="money-cell">${money(summary.gross)}</td>
      <td class="money-cell">${money(summary.liabilities)}</td>
      <td class="money-cell">${money(summary.net)}</td>
      <td class="history-note" title="${escapeHtml(note)}">${note ? escapeHtml(note) : "—"}</td>
      <td class="money-cell">${snapshot.entries.length}</td>
      <td>
        <div class="history-actions-cell">
          <button class="link-button" data-action="view" type="button">查看</button>
          <button class="ghost" data-action="delete" type="button">删除</button>
        </div>
      </td>
    `;
    const openDetail = () => showSnapshotDetails(snapshot);
    tr.addEventListener("click", openDetail);
    tr.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetail();
      }
    });
    tr.querySelector('[data-action="view"]').addEventListener("click", (event) => {
      event.stopPropagation();
      openDetail();
    });
    tr.querySelector('[data-action="delete"]').addEventListener("click", (event) => {
      event.stopPropagation();
      state.snapshots = state.snapshots.filter((item) => item.id !== snapshot.id);
      saveState();
      renderAll();
    });
    el.historyRows.appendChild(tr);
  }
}

function showSnapshotDetails(snapshot) {
  const summary = summarize(snapshot);
  el.snapshotDialogTitle.textContent = `${snapshot.date} 快照明细`;
  el.snapshotDialogSummary.textContent = `总资产 ${money(summary.gross)} · 总负债 ${money(summary.liabilities)} · 净资产 ${money(summary.net)} · ${snapshot.entries.length} 条明细`;
  el.snapshotDialogNote.textContent = snapshot.note ? `备注：${snapshot.note}` : "";
  el.snapshotDetailRows.innerHTML = [...snapshot.entries]
    .sort((a, b) => a.category.localeCompare(b.category, "zh-CN") || a.platform.localeCompare(b.platform, "zh-CN"))
    .map(
      (entry) => `
        <tr>
          <td>${escapeHtml(entry.platform)}</td>
          <td>${escapeHtml(entry.category)}</td>
          <td class="money-cell">${number(entry.amount)}</td>
          <td>${escapeHtml(entry.currency)}</td>
          <td class="money-cell">${money(entryCny(entry))}</td>
        </tr>
      `,
    )
    .join("");
  if (typeof el.snapshotDialog.showModal === "function") {
    el.snapshotDialog.showModal();
  } else {
    alert(el.snapshotDialogSummary.textContent);
  }
}

function drawPie() {
  const canvas = el.categoryPie;
  const ctx = canvas.getContext("2d");
  const latest = latestSnapshot();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!latest) {
    drawEmpty(ctx, canvas, "保存快照后显示分类占比");
    return;
  }

  const summary = summarize(latest);
  const entries = chartCategories(latest).map((category, index) => ({
    category,
    value: summary.byCategory[category] || 0,
    color: categoryColor(category, index),
  }));
  const slices = entries.filter((item) => item.value > 0);
  const total = slices.reduce((sum, item) => sum + item.value, 0);
  if (!total) {
    drawEmpty(ctx, canvas, "暂无可绘制金额");
    return;
  }

  const centerX = 150;
  const centerY = 170;
  const radius = 104;
  let start = -Math.PI / 2;
  slices.forEach((item) => {
    const end = start + (item.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    start = end;
  });

  ctx.fillStyle = "#1f2933";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
  entries.forEach((item, index) => {
    const y = 54 + index * 30;
    const isZero = item.value <= 0;
    ctx.fillStyle = isZero ? "#d0d5dd" : item.color;
    ctx.fillRect(308, y - 10, 12, 12);
    ctx.strokeStyle = "#1f2933";
    ctx.lineWidth = 0.75;
    ctx.strokeRect(308, y - 10, 12, 12);
    ctx.fillStyle = isZero ? "#98a2b3" : "#1f2933";
    ctx.fillText(`${item.category} ${((item.value / total) * 100).toFixed(1)}%`, 330, y);
    ctx.fillStyle = isZero ? "#98a2b3" : "#667085";
    ctx.fillText(money(item.value), 470, y);
  });
}

function drawTrend() {
  const canvas = el.trendBars;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const snapshots = [...state.snapshots].sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  if (!snapshots.length) {
    drawEmpty(ctx, canvas, "保存多次快照后显示趋势");
    return;
  }

  const values = snapshots.map((snapshot) => summarize(snapshot).net);
  const max = Math.max(...values, 1);
  const chart = { x: 50, y: 36, width: 520, height: 218 };
  ctx.strokeStyle = "#d9e0d5";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(chart.x, chart.y);
  ctx.lineTo(chart.x, chart.y + chart.height);
  ctx.lineTo(chart.x + chart.width, chart.y + chart.height);
  ctx.stroke();

  const gap = 10;
  const barWidth = Math.max(18, (chart.width - gap * (snapshots.length - 1)) / snapshots.length);
  snapshots.forEach((snapshot, index) => {
    const value = values[index];
    const height = Math.max(4, (value / max) * (chart.height - 10));
    const x = chart.x + index * (barWidth + gap);
    const y = chart.y + chart.height - height;
    ctx.fillStyle = value >= 0 ? "#176b5b" : "#b44235";
    ctx.fillRect(x, y, barWidth, height);
    ctx.save();
    ctx.translate(x + barWidth / 2, chart.y + chart.height + 12);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#667085";
    ctx.font = "10.5px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(snapshot.date, 0, 0);
    ctx.restore();
  });

  ctx.fillStyle = "#1f2933";
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`最高净资产 ${money(max)}`, chart.x, 22);
}

function drawEmpty(ctx, canvas, text) {
  ctx.fillStyle = "#667085";
  ctx.font = "15px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  ctx.textAlign = "left";
}

function renderAll() {
  fillOptions();
  renderPlatforms();
  renderEntryRows();
  renderSummary();
  renderHistory();
  drawPie();
  drawTrend();
}

function parseAmount(value) {
  return Number(String(value || "").replace(/,/g, "").trim()) || 0;
}

function updateEntryRow(row) {
  const amount = parseAmount(row.querySelector(".amount-input").value);
  const currency = row.querySelector(".currency-select").value;
  const value = amount * rateOf(currency);
  row.querySelector(".converted").textContent = money(value);
  updateCurrentEntryTotal();
}

function currentEntrySummary() {
  const entries = collectEntries();
  return summarize({ entries });
}

function updateCurrentEntryTotal() {
  el.currentEntryTotal.textContent = money(currentEntrySummary().net);
}

function collectEntries() {
  const entries = [];
  for (const row of el.entryRows.querySelectorAll("tr")) {
    const amount = parseAmount(row.querySelector(".amount-input").value);
    if (!amount) continue;
    const currency = row.querySelector(".currency-select").value;
    entries.push({
      platformId: row.dataset.platformId,
      platform: row.dataset.platform,
      category: row.dataset.category,
      amount,
      currency,
      rate: rateOf(currency),
      cny: amount * rateOf(currency),
    });
  }
  return entries;
}

function saveSnapshot() {
  const entries = collectEntries();
  if (!entries.length) {
    alert("请至少填写一个平台金额。");
    return;
  }
  const date = el.snapshotDate.value || today();
  const note = el.snapshotNote.value.trim();
  const summary = summarize({ entries });
  const message = [
    `本次录入日期：${date}`,
    `总资产：${money(summary.gross)}`,
    `总负债：${money(summary.liabilities)}`,
    `净资产：${money(summary.net)}`,
    note ? `备注：${note}` : "",
    "",
    "是否保存本次录入数据？",
  ].filter((line, index, lines) => line || lines[index - 1]).join("\n");
  if (!confirm(message)) return;
  const snapshot = {
    id: crypto.randomUUID(),
    date,
    createdAt: new Date().toISOString(),
    note,
    entries,
  };
  state.snapshots = state.snapshots.filter((item) => item.date !== date);
  state.snapshots.push(snapshot);
  try {
    saveState();
    if (!verifySnapshotSaved(snapshot)) throw new Error("保存后未能在本地数据中找到本次快照");
  } catch (error) {
    alert(`保存失败：${error.message || error}\n\n录入内容还保留在页面上，请先不要刷新页面。建议点击“导出备份”保存一份 JSON 后再继续。`);
    return;
  }
  clearEntry();
  renderAll();
}

function clearEntry() {
  el.entryRows.querySelectorAll(".amount-input").forEach((input) => {
    input.value = "";
  });
  el.entryRows.querySelectorAll(".converted").forEach((cell) => {
    cell.textContent = money(0);
  });
  el.snapshotNote.value = "";
  updateCurrentEntryTotal();
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportJson() {
  const stamp = today().replaceAll("-", "");
  download(`资产台账备份_${stamp}.json`, JSON.stringify(state, null, 2), "application/json;charset=utf-8");
}

function exportExcel() {
  const rows = [];
  const details = [];
  const sortedSnapshots = [...state.snapshots].sort((a, b) => a.date.localeCompare(b.date));
  for (const snapshot of sortedSnapshots) {
    const summary = summarize(snapshot);
    const note = snapshot.note || "";
    rows.push([snapshot.date, summary.gross, summary.liabilities, summary.net, note, snapshot.entries.length]);
    for (const entry of snapshot.entries) {
      details.push([snapshot.date, note, entry.platform, entry.category, entry.amount, entry.currency, entry.rate, entry.cny]);
    }
  }

  const html = `
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          table { border-collapse: collapse; }
          th, td { border: 1px solid #999; padding: 6px 8px; }
          th { background: #e6f1ed; }
        </style>
      </head>
      <body>
        ${sheetTable("快照汇总", ["日期", "总资产(CNY)", "总负债(CNY)", "净资产(CNY)", "备注", "明细条数"], rows)}
        ${sheetTable("资产明细", ["日期", "备注", "平台", "类别", "原币金额", "币种", "折算倍率", "折合人民币"], details)}
        ${sheetTable("平台配置", ["平台", "类别", "可录入币种"], state.platforms.map((item) => [item.name, item.category, item.currencies.join(" / ")]))}
      </body>
    </html>
  `;
  const stamp = today().replaceAll("-", "");
  download(`资产台账_${stamp}.xls`, `\ufeff${html}`, "application/vnd.ms-excel;charset=utf-8");
}

function sheetTable(title, headers, rows) {
  return `
    <h2>${escapeHtml(title)}</h2>
    <table>
      <thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
      <tbody>
        ${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}
      </tbody>
    </table>
    <br>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function importJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed.platforms || !parsed.rates || !Array.isArray(parsed.snapshots)) throw new Error("bad file");
      state = parsed;
      state.platforms = normalizePlatforms(state.platforms);
      saveState();
      renderAll();
      alert("备份已导入。");
    } catch {
      alert("导入失败，请选择本工具导出的 JSON 备份文件。");
    }
  };
  reader.readAsText(file);
}

el.platformForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = el.platformName.value.trim();
  if (!name) return;
  const currencies = [...el.platformCurrencies.querySelectorAll("input:checked")].map((input) => input.value);
  if (!currencies.length) {
    alert("请至少选择一个可录入币种。");
    return;
  }
  state.platforms.push({
    id: crypto.randomUUID(),
    name,
    category: el.platformCategory.value,
    currencies,
  });
  el.platformForm.reset();
  el.platformCurrencies.querySelector('input[value="CNY"]').checked = true;
  saveState();
  renderAll();
});

el.saveSnapshotBtn.addEventListener("click", saveSnapshot);
el.clearEntryBtn.addEventListener("click", clearEntry);
el.exportExcelBtn.addEventListener("click", exportExcel);
el.exportJsonBtn.addEventListener("click", exportJson);
el.closeSnapshotDialog.addEventListener("click", () => el.snapshotDialog.close());
el.snapshotDialog.addEventListener("click", (event) => {
  if (event.target === el.snapshotDialog) el.snapshotDialog.close();
});
el.importJsonInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) importJson(file);
  event.target.value = "";
});

el.snapshotDate.value = today();
renderAll();
