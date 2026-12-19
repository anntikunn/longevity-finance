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
    return 'Deferred monthly payment: ' + yen(raised) +
      '. Cash for the wait: ' + yen(wait * number('gap')) +
      '. Gross crossover: age ' + (65 + Math.floor(cross / 12)) + ' years ' + cross % 12 +
      ' months. Value at 65 of payments through the comparison date: ' +
      yen(standard) + ' for a start at 65 versus ' + yen(delayed) + ' for a deferred start.';
  }

  function survival() {
    const age = number('age');
    const target = number('target');
    const funded = number('funded');
    if (funded < age || funded > target) return 'Choose a funded age between the starting and target birthdays.';
    const rows = Array.from(document.querySelectorAll('#survivors tbody tr'));
    function count(x) {
      const row = rows.find(r => Number(r.cells[0].textContent) === x);
      return Number(row.cells[number('sex')].textContent.replace(/,/g, ''));
    }
    const chance = 100 * count(target) / count(age);
    return 'Chance of reaching ' + target + ': ' + chance.toFixed(2) +
      '%. Full cost of the extension: ' + yen((target - funded) * 12 * number('gap')) + '.';
  }

  function care() {
    const price = number('gross');
    const covered = field('limit').disabled ? price : Math.min(price, number('limit'));
    const share = Math.round(covered * number('share') / 100);
    const refund = Math.max(0, share - number('cap'));
    const excess = price - covered;
    const cash = share + excess + number('other');
    return 'Above-limit cost: ' + yen(excess) + '. Before reimbursement: ' +
      yen(cash) + '. Estimated refund: ' + yen(refund) + '. Net cost: ' + yen(cash - refund) + '.';
  }

  const model = panel.dataset.model;
  function update() {
    if (model === 'care') field('limit').disabled = field('mode').value === 'facility';
    const invalid = Array.from(panel.querySelectorAll('input')).find(el => !el.disabled && !el.validity.valid);
    result.textContent = invalid ? invalid.labels[0].textContent + ' — enter a value from ' +
      invalid.min + ' to ' + invalid.max + ' in steps of ' + invalid.step + '.' :
      ({pension, survival, care})[model]();
  }
  panel.addEventListener('input', update);
  panel.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
})();
