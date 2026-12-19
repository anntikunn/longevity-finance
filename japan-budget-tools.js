(() => {
  'use strict';
  const panel = document.querySelector('[data-model]');
  const result = panel.querySelector('.result');
  const field = name => panel.querySelector('[name="' + name + '"]');
  const num = name => Number(field(name).value);
  const yen = amount => (amount < 0 ? '−' : '') + '¥' + Math.abs(amount).toLocaleString('en-US', {maximumFractionDigits: 2});

  // NTA No. 2260. Use integer percentages after rounding the base to thousands.
  function national(amount) {
    const taxable = Math.floor(Math.max(0, amount) / 1000) * 1000;
    const [, rate, offset] = [
      [40000000, 45, 4796000], [18000000, 40, 2796000],
      [9000000, 33, 1536000], [6950000, 23, 636000],
      [3300000, 20, 427500], [1950000, 10, 97500], [0, 5, 0]
    ].find(([lower]) => taxable >= lower);
    const base = taxable * rate / 100 - offset;
    return {taxable, tax: base + Math.floor(base * 21 / 1000)};
  }

  function estimate() {
    if (num('held') > num('gross')) return 'Withholding exceeds the payment. Check the period and deductions.';
    const net = num('gross') - num('held');
    return 'Gross difference: ' + yen(num('gross') - num('monthly') * num('months')) +
      '. Expected deposit: ' + yen(net) + '. Monthly net: ' + yen(net / num('months')) + '.' +
      (field('bank').value === '' ? '' : ' Bank difference: ' + yen(num('bank') - net) + '.');
  }

  function retirement() {
    const years = num('years') + Number(num('months') > 0);
    if (years <= 5) return 'Five credited years or fewer: check the short-service and officer rules in No. 1420.';
    const deduction = 400000 * Math.min(20, years) + 700000 * Math.max(0, years - 20);
    const {taxable, tax} = national((num('payment') - deduction) / 2);
    return 'Credited years: ' + years + '. Deduction: ' + yen(deduction) +
      '. Taxable retirement income: ' + yen(taxable) + '. National withholding: ' + yen(tax) + '.';
  }

  function nisa() {
    const total = num('total'), growth = num('growth'), sale = num('sold');
    if (growth > total || sale > growth || num('used') > growth)
      return 'Check costs. Growth cannot exceed combined holdings. Growth purchases and cost sold must each fit within growth holdings before the sale.';
    if (sale === 0 && num('cash') > 0) return 'Enter the purchase cost of the units sold.';
    const space = Math.min(18000000 - total, 12000000 - growth);
    return 'Gain or loss: ' + yen(num('cash') - sale) + '. Room restored next year: ' + yen(sale) +
      '. Maximum growth purchase now: ' + yen(Math.min(space, 2400000 - num('used'))) +
      '. Next year with no further trades: ' + yen(Math.min(space + sale, 2400000)) + '.';
  }

  function medical() {
    if (num('taxable') > num('income')) return 'Check the income figures. This model assumes ordinary income only.';
    const threshold = Math.min(100000, num('income') / 20);
    const deduction = Math.min(2000000, Math.max(0, num('net') - threshold));
    const before = national(num('taxable')).tax;
    const after = national(num('taxable') - deduction).tax;
    const refund = tax => yen(Math.max(0, num('paid') - tax));
    return 'Threshold: ' + yen(threshold) + '. Deduction: ' + yen(deduction) +
      '. National tax: ' + yen(before) + ' → ' + yen(after) + '. Tax saved: ' + yen(before - after) +
      '. Refund without claim: ' + refund(before) + '. Refund with claim: ' + refund(after) + '.';
  }

  function calendar() {
    const initial = num('opening');
    let balance = initial, low = initial, when = 'January opening';
    function record(label) {
      if (balance < low) { low = balance; when = label; }
    }
    for (let m = 1; m <= 12; m++) {
      const month = field('month').options[m - 1].textContent;
      balance -= num('early') + (m === num('month') ? num('extra') : 0);
      record(month + ' after early bills');
      if (m % 2 === 0) balance += num('deposit');
      balance -= num('late');
      record(month + ' closing');
    }
    return 'Lowest balance: ' + yen(low) + ' (' + when + '). Minimum opening cash: ' +
      yen(initial - low) + '. December close: ' + yen(balance) + '. Annual change: ' + yen(balance - initial) + '.';
  }

  const calculate = {estimate, retirement, nisa, medical, calendar}[panel.dataset.model];
  function update() {
    const bad = Array.from(panel.querySelectorAll('input')).find(el => !el.validity.valid);
    result.textContent = bad ? bad.labels[0].textContent + ' — enter a whole number from ' +
      bad.min + ' to ' + bad.max + '.' : calculate();
  }
  panel.addEventListener('input', update);
  panel.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
})();
