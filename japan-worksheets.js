(() => {
  'use strict';
  const panel = document.querySelector('[data-model]');
  const result = panel.querySelector('.result');
  const field = name => panel.querySelector('[name="' + name + '"]');
  const number = name => Number(field(name).value);
  const yen = value => '¥' + Math.round(value).toLocaleString('en-US');

  function pension() {
    const base = number('base');
    const wait = (number('start') - 65) * 12;
    const months = (number('end') - 65) * 12;
    const factor = (1 + number('rate') / 100) ** (1 / 12);
    const raised = base * (1000 + 7 * wait) / 1000;
    let standard = 0;
    let delayed = 0;
    for (let t = 1; t <= months; t++) {
      standard += base / factor ** t;
      if (t > wait) delayed += raised / factor ** t;
    }
    const cross = wait + Math.ceil(1000 / 7);
    return [
      ['Monthly pension', yen(raised)],
      ['Increase', (wait * 7 / 10).toFixed(1) + '%'],
      ['Gross break-even', (65 + Math.floor(cross / 12)) + ' years ' + (cross % 12) + ' months'],
      ['Cash for the wait', yen(wait * number('gap'))],
      ['Value at 65 · standard start', yen(standard)],
      ['Value at 65 · deferred start', yen(delayed)]
    ];
  }

  // Use the published article tables as the only source of numeric inputs.
  function readRows(selector) {
    return Array.from(document.querySelectorAll(selector + ' tbody tr'), row =>
      Array.from(row.cells, cell => Number(cell.textContent.replace(/,/g, ''))));
  }

  function survival() {
    const age = number('age');
    const target = number('target');
    const funded = number('funded');
    const years = Math.max(0, target - Math.max(funded, age));
    const values = [90, 95, 100].map(y => [
      'Reach ' + y,
      y <= age ? 'Already reached' : (Math.round(10000 * counts.get(y)[number('sex')] /
        counts.get(age)[number('sex')]) / 100).toFixed(2) + '%'
    ]);
    values.push(['Remaining extension to ' + target, yen(years * 12 * number('gap'))]);
    return values;
  }

  function setCareInputs() {
    const level = number('level');
    const mode = field('mode').value;
    const home = mode === 'home';
    field('limit').disabled = !home;
    field('limit').value = homeLimits[level][2];
    const column = mode === 'private' ? 2 : 1;
    // Hold the article's Care 3 quote fixed. Only the difference in daily units varies.
    const delta = home || level < 2 ? 0 : daily[level - 2][column] - daily[2][column];
    field('gross').value = home ? 300000 : 288000 + delta * 30 * 10;
    field('other').value = home ? 66000 : (mode === 'private' ? 108330 : 73800);
  }

  function care() {
    const price = number('gross');
    const covered = field('mode').value === 'home' ? Math.min(price, number('limit')) : price;
    const share = Math.round(covered * number('share') / 100);
    const refund = Math.max(0, share - number('cap'));
    const excess = price - covered;
    const cash = share + excess + number('other');
    const values = [
      ['Net monthly outlay', yen(cash - refund)],
      ['Care share after refund', yen(share - refund)],
      ['Above-limit cost', yen(excess)],
      ['Other costs', yen(number('other'))],
      ['Before reimbursement', yen(cash)],
      ['Estimated refund', yen(refund)]
    ];
    if (field('mode').value !== 'home' && number('level') < 4)
      values.push(['Admission', 'Care 1–2 requires an exception. Check with the municipality.']);
    return values;
  }

  const model = panel.dataset.model;
  const counts = new Map([...readRows('#survivors'), ...readRows('#additional-counts')].map(row => [row[0], row]));
  const homeLimits = readRows('#unit-limits');
  const daily = readRows('#facility-rates');
  const fields = Array.from(panel.querySelectorAll('input, select'));
  const calculate = {pension, survival, care}[model];

  function update(event) {
    if (model === 'care' && event && ['mode', 'level'].includes(event.target.name)) setCareInputs();
    const problems = [];
    for (const el of fields) {
      let message = '';
      if (!el.disabled && !el.validity.valid) {
        message = el.labels[0].firstChild.textContent.trim() + ': enter ' +
          (el.step === '1' ? 'a whole number' : 'a number with up to two decimal places') +
          ' from ' + el.min + ' to ' + el.max + '.';
      }
      if (el.name === 'level' && number('level') < 2 && field('mode').value !== 'home')
        message = 'Support 1 and 2 are ineligible for this facility. Select Home or check your certified care level.';
      el.setAttribute('aria-invalid', String(Boolean(message)));
      if (message) {
        el.setAttribute('aria-describedby', 'tool-error');
        problems.push(message);
      } else el.removeAttribute('aria-describedby');
    }
    const error = panel.querySelector('#tool-error');
    error.textContent = problems.join(' ');
    result.replaceChildren();
    if (problems.length) return;
    const list = document.createElement('dl');
    for (const [label, value] of calculate()) {
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      item.append(term, detail);
      list.append(item);
    }
    result.append(list);
  }

  panel.addEventListener('input', update);
  panel.addEventListener('change', update);
  window.addEventListener('pageshow', () => {
    if (model === 'care') field('limit').disabled = field('mode').value !== 'home';
    update();
  });
  update();
})();
