const DEMO_SNAPSHOTS = [
  ["2025-07-28", 140000, 100000, 190000, 240000, 280000, 40000, 50000, 180000, 50000, 30000],
  ["2025-09-22", 150000, 110000, 210000, 260000, 300000, 50000, 60000, 190000, 50000, 30000],
  ["2025-11-01", 160000, 120000, 230000, 300000, 350000, 70000, 60000, 200000, 60000, 30000],
  ["2026-01-10", 170000, 140000, 250000, 330000, 390000, 80000, 70000, 210000, 60000, 50000],
  ["2026-03-26", 180000, 140000, 270000, 360000, 430000, 110000, 70000, 220000, 60000, 60000],
  ["2026-05-23", 190000, 150000, 290000, 350000, 420000, 120000, 80000, 220000, 60000, 70000],
];

const DEMO_PLATFORM_META = [
  ["cmb-bank", "示例银行 A", "现金"],
  ["boc-bank", "示例银行 B", "现金"],
  ["alipay-fund", "成长基金（示例）", "基金"],
  ["eastmoney", "证券账户（示例）", "股票"],
  ["ibkr", "海外券商（示例）", "股票"],
  ["crypto-wallet", "数字钱包（示例）", "数字货币"],
  ["alipay-gold", "黄金账户（示例）", "黄金"],
  ["life-insurance", "保险账户（示例）", "保险"],
  ["rent-deposit", "押金/应收款（示例）", "债权"],
  ["demo-credit-card", "信用卡/借款（示例）", "负债"],
];

function demoEntry(index, amount, currency = "CNY", rate = 1) {
  const [platformId, platform, category] = DEMO_PLATFORM_META[index];
  return {
    platformId,
    platform,
    category,
    amount,
    currency,
    rate,
    cny: amount * rate,
  };
}

window.EXCEL_IMPORTED_SNAPSHOTS = DEMO_SNAPSHOTS.map((row) => {
  const [date, bankA, bankB, fund, stockA, stockB, crypto, gold, insurance, claim, liabilities] = row;
  const entries = [
    demoEntry(0, bankA),
    demoEntry(1, bankB),
    demoEntry(2, fund),
    demoEntry(3, stockA),
    demoEntry(4, stockB),
    demoEntry(5, crypto),
    demoEntry(6, gold),
    demoEntry(7, insurance),
    demoEntry(8, claim),
    demoEntry(9, liabilities),
  ];
  return {
    id: `demo-${date}`,
    date,
    createdAt: `${date}T10:00:00.000Z`,
    note: date === "2026-05-23" ? "演示数据：用于视频录制，金额均为模拟值。" : "",
    source: "演示数据",
    entries,
  };
});
