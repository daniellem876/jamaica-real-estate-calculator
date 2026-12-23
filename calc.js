const $ = id => document.getElementById(id);
const num = id => parseFloat(($(id) || {}).value) || 0;
const fmt = n => "J$" + Math.round(n).toLocaleString("en-JM");
const pct = n => (isFinite(n) ? n.toFixed(2) : "0.00") + "%";

function payment(principal, annualRate, years) {
  const r = annualRate / 100 / 12, n = years * 12;
  if (principal <= 0) return 0;
  if (r === 0) return principal / n;
  return principal * r / (1 - Math.pow(1 + r, -n));
}
function nhtRate(weekly) {
  if (weekly <= 30000.99) return 0;
  if (weekly <= 42000.99) return 2;
  if (weekly <= 100000.99) return 4;
  return 5;
}
function rows(el, list) {
  if (!el) return;
  el.innerHTML = list.map(([k, v, total]) =>
    `<div class="row${total ? " total" : ""}"><span>${k}</span><span>${v}</span></div>`).join("");
}

function calcMortgage() {
  if (!$("m-results")) return;
  const price = num("m-price"), deposit = price * num("m-deposit") / 100;
  const term = Math.max(num("m-term"), 1), fx = Math.max(num("m-fx"), 1);
  const loan = Math.max(price - deposit, 0);
  const nht = Math.min(num("m-nht"), loan), bank = loan - nht;
  const nRate = nhtRate(num("m-weekly"));
  const bankPay = payment(bank, num("m-rate"), term);
  const nhtPay = payment(nht, nRate, term);
  const total = bankPay + nhtPay;
  rows($("m-results"), [
    ["Deposit", fmt(deposit)],
    ["Bank loan", fmt(bank)],
    [`NHT loan at ${nRate}%`, fmt(nht)],
    ["Monthly bank payment", fmt(bankPay)],
    ["Monthly NHT payment", fmt(nhtPay)],
    ["Total monthly payment", fmt(total), true],
    ["Total monthly payment (USD)", "US$" + Math.round(total / fx).toLocaleString()],
    ["Total interest over term", fmt(total * term * 12 - loan)],
  ]);
}

function calcClosing() {
  if (!$("c-results")) return;
  const price = num("c-price"), side = $("c-side").value;
  const attorney = price * num("c-attorney") / 100 * 1.15;
  const deposit = price * num("c-deposit") / 100;
  const stamp = price >= 500000 ? 2500 : 50;
  const registration = price * 0.0025;
  if (side === "buyer") {
    const total = stamp + registration + attorney;
    rows($("c-results"), [
      ["Stamp duty (your half)", fmt(stamp)],
      ["Registration fee (your half)", fmt(registration)],
      ["Attorney fee incl. GCT", fmt(attorney)],
      ["Total closing costs", fmt(total), true],
      ["Deposit", fmt(deposit)],
      ["Cash needed (deposit + closing)", fmt(deposit + total), true],
    ]);
  } else {
    const transfer = price * 0.02;
    const total = transfer + stamp + registration + attorney;
    rows($("c-results"), [
      ["Transfer tax (2%)", fmt(transfer)],
      ["Stamp duty (your half)", fmt(stamp)],
      ["Registration fee (your half)", fmt(registration)],
      ["Attorney fee incl. GCT", fmt(attorney)],
      ["Total closing costs", fmt(total), true],
      ["Net proceeds before mortgage payoff", fmt(price - total), true],
    ]);
  }
}

function calcAfford() {
  if (!$("a-results")) return;
  const income = num("a-income"), debts = num("a-debts");
  const maxPay = Math.max(income * num("a-share") / 100 - debts, 0);
  const r = num("a-rate") / 100 / 12, n = Math.max(num("a-term"), 1) * 12;
  const maxLoan = r === 0 ? maxPay * n : maxPay * (1 - Math.pow(1 + r, -n)) / r;
  rows($("a-results"), [
    ["Max monthly mortgage payment", fmt(maxPay)],
    ["Max loan at this rate and term", fmt(maxLoan)],
    ["Plus your deposit", fmt(num("a-deposit"))],
    ["Max property price", fmt(maxLoan + num("a-deposit")), true],
  ]);
}

function calcRental() {
  if (!$("r-results")) return;
  const price = num("r-price"), rent = num("r-rent");
  const annualRent = rent * 12 * (1 - num("r-vacancy") / 100);
  const annualExpenses = num("r-expenses") * 12;
  const net = annualRent - annualExpenses;
  const cashflow = net / 12 - num("r-mortgage");
  rows($("r-results"), [
    ["Gross rental yield", pct(price ? rent * 12 / price * 100 : 0)],
    ["Net rental yield (after expenses + vacancy)", pct(price ? net / price * 100 : 0)],
    ["Net monthly income before mortgage", fmt(net / 12)],
    ["Monthly cash flow after mortgage", fmt(cashflow), true],
  ]);
}

const calcs = [calcMortgage, calcClosing, calcAfford, calcRental];
document.querySelectorAll("input, select").forEach(el =>
  el.addEventListener("input", () => calcs.forEach(fn => fn())));
calcs.forEach(fn => fn());
