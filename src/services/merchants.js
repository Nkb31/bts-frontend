const aliases = {
  Amazon: /\b(?:amazon|amzn)\b/i,
  Flipkart: /\bflipkart\b/i,
  Swiggy: /\bswiggy\b/i,
  Zomato: /\bzomato\b/i,
  Uber: /\buber\b/i,
  Ola: /\bola\b/i,
  Netflix: /\bnetflix\b/i,
  Airtel: /\bairtel\b/i,
  Myntra: /\bmyntra\b/i,
  "Indian Railways": /\birctc\b/i,
  "BigBasket": /\bbig\s?basket\b/i,
};

export function merchants(text) {
  return Object.keys(aliases).filter(name => aliases[name].test(text));
}

export function summarizeText(text) {
  const number = /-?\d[\d,]*\.\d{2}\b/g;
  const rows = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const totals = {};
  const labels = ["Opening", "Credits", "Debits", "Closing"];
  const header = rows.findIndex(row => /opening.*credits.*debits.*closing/i.test(row));
  const parse = token => Math.round(Number(token.replaceAll(",", "")) * 100);
  if (header >= 0) {
    const values = rows.slice(header, header+2).join(" ").match(number) || [];
    if (values.length === 4) labels.forEach((label, i) => { totals[label] = parse(values[i]); });
  }
  for (const row of rows) {
    const match = row.match(/^(?:total\s+)?(opening|credits?|debits?|closing)(?:\s+balance)?\s*[:-]?\s*(?:INR|Rs\.?|₹)?\s*(-?\d[\d,]*\.\d{2})$/i);
    if (match) {
      const label = labels.find(name => name.toLowerCase().startsWith(match[1].toLowerCase()));
      totals[label] = parse(match[2]);
    }
  }
  const balanced = labels.every(key => Number.isSafeInteger(totals[key]))
    ? totals.Opening + totals.Credits - totals.Debits === totals.Closing : null;
  return { totals, balanced, merchants: merchants(text), lines: rows.length };
}
