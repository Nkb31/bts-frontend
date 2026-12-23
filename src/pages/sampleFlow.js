export const openingBalance = 48500;
export const sampleFlow = {
  forecast: null,
  months: [
    ["2026-01", 42000, 14000, 9200],
    ["2026-02", 37000, 15200, 11300],
    ["2026-03", 51500, 16100, 7200],
    ["2026-04", 46500, 12500, 18600],
    ["2026-05", 54000, 13600, 11900],
    ["2026-06", 58000, 14000, 8500],
  ].map(([month, income, bills, shopping]) => ({
    month, incoming: income * 100, outgoing: (bills + shopping) * 100,
    categories: { Bills: bills * 100, Shopping: shopping * 100 },
    funding: 0, unusual: [],
  })),
};
