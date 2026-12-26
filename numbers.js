// Lo Shu grid and Vedic grid from a date of birth
{
  const $ = id => document.getElementById(id);
  const PLANET = ['', 'Sun', 'Moon', 'Jupiter', 'Rahu', 'Mercury', 'Venus', 'Ketu', 'Saturn', 'Mars'];
  const root = n => n ? (n - 1) % 9 + 1 : 0, sum = s => [...s].reduce((t, c) => t + +c, 0), digits = s => [...s].filter(c => c !== '0').map(Number);
  const LOSHU = [4, 9, 2, 3, 5, 7, 8, 1, 6], VEDIC = [3, 1, 9, 6, 7, 5, 2, 8, 4];
  const LINES = [['Mind', 4, 9, 2], ['Emotional', 3, 5, 7], ['Practical', 8, 1, 6], ['Thought', 4, 3, 8], ['Will', 9, 5, 1], ['Action', 2, 7, 6]];

  // Each entry is [number, where it comes from]: d the date, m mulank, b bhagyank
  function work(date) {
    const [y, m, d] = date.split('-'), mulank = root(+d), bhagyank = root(sum(d + m + y)), from = s => digits(s).map(n => [n, 'd']), M = [mulank, 'm'], B = [bhagyank, 'b'];
    return {
      mulank, bhagyank,
      // Lo Shu: every digit of the full date except 0, then mulank and bhagyank
      loshu: [...from(d + m + y), M, B],
      // Vedic: the century is left out, and mulank is added only when the day has two digits other than 0, since otherwise it is already there
      vedic: [...from(d + m + y.slice(2)), ...(digits(d).length > 1 ? [M] : []), B]
    };
  }
  const card = (title, order, list, how, extra) => {
    const has = n => list.filter(e => e[0] === n), names = l => l.map(n => `${n} (${PLANET[n]})`).join(', ') || 'None', nine = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    return `<section><h3>${title}</h3><div class="ngrid">${order.map(n => `<div class="${has(n).length ? '' : 'no'}"><b>${has(n).map(e => `<i class="${e[1]}">${n}</i>`).join('') || n}</b><span>${PLANET[n]}${has(n).length ? '' : ', missing'}</span></div>`).join('')}</div>
      <dl><div><dt>Missing</dt><dd>${names(nine.filter(n => !has(n).length))}</dd></div><div><dt>Repeated</dt><dd>${nine.filter(n => has(n).length > 1).map(n => `${n}, ${has(n).length} times`).join('; ') || 'None'}</dd></div>${extra || ''}</dl><p class="cap">${how}</p></section>`;
  };
  function draw() {
    const v = $('ndate').value;
    if (!/^\d{4}-\d\d-\d\d$/.test(v)) { $('nums').innerHTML = '<p>Enter a date of birth to see its grids.</p>'; return; }
    const w = work(v), full = LINES.filter(l => l.slice(1).every(n => w.loshu.some(e => e[0] === n)));
    $('nums').innerHTML = `<div class="roots"><div><span>Mulank (day)</span><b><i class="m">${w.mulank}</i></b><span>${PLANET[w.mulank]}</span></div><div><span>Bhagyank (full date)</span><b><i class="b">${w.bhagyank}</i></b><span>${PLANET[w.bhagyank]}</span></div></div>
      <div class="ngrids">${card('Lo Shu grid', LOSHU, w.loshu, 'Every digit of the full date except 0, plus mulank and bhagyank.', `<div><dt>Full lines</dt><dd>${full.map(l => `${l[0]} (${l.slice(1).join(', ')})`).join('; ') || 'None'}</dd></div>`)}
      ${card('Vedic grid', VEDIC, w.vedic, 'The day, the month and the last two digits of the year, without 0, plus bhagyank. Mulank is added for days 11 to 31, except 20 and 30.')}</div>`;
  }
  $('ndate').addEventListener('input', draw);
  window.numbers = { work, of: date => { $('ndate').value = date; draw(); } };
}
