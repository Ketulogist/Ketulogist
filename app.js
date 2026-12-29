{
  const J = window.Jyotish, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const KEY = 'janma-patrika-last', DAY = 86400000;
  // Opens on a public, well-known chart: the moment of Indian independence
  const SAMPLE = { who: 'Independent India', date: '1947-08-15', time: '00:00', place: 'New Delhi, Delhi', lat: 28.6358, lon: 77.2245, zone: 'Asia/Kolkata', node: 'mean', sample: true };
  const SHORT = { Lagna: 'As', Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
  const HINDI = { Sun: 'Surya', Moon: 'Chandra', Mars: 'Mangal', Mercury: 'Budh', Jupiter: 'Guru', Venus: 'Shukra', Saturn: 'Shani', Rahu: 'Rahu', Ketu: 'Ketu' };
  const HOUSES = [['Tanu', 'self, body and temperament'], ['Dhana', 'wealth, speech and family'], ['Sahaja', 'courage, effort and siblings'], ['Sukha', 'home, mother and comfort'], ['Putra', 'children, learning and creativity'], ['Ripu', 'illness, debts and rivals'], ['Kalatra', 'marriage and partnerships'], ['Ayu', 'longevity, inheritance and sudden change'], ['Dharma', 'fortune, father and faith'], ['Karma', 'career and public standing'], ['Labha', 'gains, income and friends'], ['Vyaya', 'expenses, foreign lands and release']];
  const KINDS = { lagna: 'Lagna', moon: 'Moon', d9: 'Navamsa' }, STYLES = { north: 'North', south: 'South' }, FROMS = { lagna: 'Birth lagna', moon: 'Birth Moon', now: 'Rising now' }, PACE = { period: 'Periods', round: 'Yearly' }, SECOND = { transit: 'Transits', progression: 'Progression' }, SPOT = { beside: 'Beside', below: 'Below' }, WHEEL = { rashi: 'Rashis', nakshatra: 'Nakshatras' }, SKIES = { now: 'Now', birth: 'At birth' };
  // Traditional uses of each planet's hora
  const HORA_USE = { Sun: 'authority, government work and health', Moon: 'travel, home and dealing with the public', Mars: 'land, courage and physical work', Mercury: 'trade, study, writing and accounts', Jupiter: 'worship, teaching, finance and advice', Venus: 'love, art, clothes and comfort', Saturn: 'labour and routine work, and usually avoided for new starts' };
  const SEAT = 'janma-patrika-seat', LOOK = 'itihora-look', CHARTS = ['kundli', 'gochar', 'yatra', 'prashna'];

  let birth = SAMPLE, data = null, zone = SAMPLE.zone, view = { kind: 'lagna', style: 'north', from: 'lagna', second: 'transit', pace: 'period', spot: 'beside', house: 1, wheel: 'rashi', sky: 'now' }, cities = [];
  // seat: where the astrologer is now. live: the sky there, refreshed every minute
  // sel: the selected planet, as { id: which chart, name, prog: whether it is a progressed one }
  let sel = null, pdate = '', seat = null, live = null, horas = null, moves = null, wsel = null, asked = null; // asked: the sign marked in the prashna chart

  // ---- Formatting ----
  const two = n => String(n).padStart(2, '0');
  const dms = d => { const s = Math.floor(d * 3600 + 0.5); return `${Math.floor(s / 3600)}°\u00a0${two(Math.floor(s / 60) % 60)}′\u00a0${two(s % 60)}″`; };
  const shift = (ms, off = data.offset) => new Date(ms + off * 60000);
  const day = (ms, off) => shift(ms, off).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const clock = (ms, off, second) => ms ? shift(ms, off).toLocaleTimeString('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second }) : 'None that day';
  const utc = m => { const a = Math.round(Math.abs(m)); return `UTC${m < 0 ? '−' : '+'}${Math.floor(a / 60)}:${two(a % 60)}`; };

  // ---- Chart drawing ----
  // North Indian: fixed houses, anticlockwise from the top diamond. [polygon, planet centre, sign number, shape]
  const NORTH = [
    ['200,0 300,100 200,200 100,100', 200, 92, 200, 184, 'd'], ['0,0 200,0 100,100', 100, 32, 100, 86, 't'], ['0,0 100,100 0,200', 31, 100, 84, 105, 's'],
    ['0,200 100,100 200,200 100,300', 92, 200, 180, 205, 'd'], ['0,200 100,300 0,400', 31, 300, 84, 305, 's'], ['0,400 100,300 200,400', 100, 368, 100, 324, 'b'],
    ['200,400 100,300 200,200 300,300', 200, 308, 200, 226, 'd'], ['200,400 300,300 400,400', 300, 368, 300, 324, 'b'], ['400,400 300,300 400,200', 369, 300, 316, 305, 's'],
    ['400,200 300,300 200,200 300,100', 308, 200, 220, 205, 'd'], ['400,200 300,100 400,0', 369, 100, 316, 105, 's'], ['400,0 300,100 200,0', 300, 32, 300, 86, 't']];
  // South Indian: fixed signs, clockwise from Aries. [column, row]
  const SOUTH = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
  // Label sizes, largest first: full, compact, then two without degrees for a very full house. Each has its rows of labels by shape,
  // [label width, extra for *, height, line gap, column width by shape]. The first size with room for every planet is used.
  const SIZES = [
    { rows: { d: [2, 2, 2], dv: [1, 1, 1, 1, 1], t: [2, 1, 1], b: [1, 1, 2], s: [1, 1, 1], q: [1, 1, 1], qh: [1] }, w: 57, star: 8, ht: 18, gap: 20, col: 64, cls: '' },
    { rows: { d: [2, 3, 3, 3, 2], t: [3, 2, 1, 1], b: [1, 1, 2, 3], s: [1, 1, 1, 1, 1, 1, 1], q: [2, 2, 2, 2] }, w: 45, star: 5, ht: 15, gap: 16, col: 48, cls: ' small' },
    { rows: { d: [3, 3, 3, 1], t: [5, 3, 2], b: [2, 3, 5], s: [2, 2, 2, 2], q: [3, 3, 3] }, w: 25, star: 5, ht: 18, gap: 20, col: 30, cls: '', brief: true },
    { rows: { d: [3, 4, 4, 4], t: [6, 5, 3, 1], b: [1, 3, 5, 6], s: [1, 2, 3, 3, 3, 2, 1], q: [4, 4, 4, 4] }, w: 21, star: 3, ht: 15, gap: 16, col: 22, cls: ' tiny', brief: true }];
  // Which way each house leads to the next one: first the main direction, then the side to prefer between labels level with each other.
  // North Indian houses run anticlockwise from house 1; South Indian signs run clockwise.
  const NORTH_WAY = ['LU', 'LD', 'DR', 'DL', 'DR', 'RU', 'RD', 'RU', 'UL', 'UR', 'UL', 'LD'], STEP = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
  const southWay = sign => { const [a, b] = SOUTH[sign], [c, d] = SOUTH[(sign + 1) % 12]; return c > a ? 'RU' : c < a ? 'LU' : d > b ? 'DL' : 'UL'; };
  // One decimal, cut rather than rounded, so that 29.97° never reads as the next sign
  const deg1 = d => (Math.floor(d * 10 + 1e-7) / 10).toFixed(1) + '°';

  function labels(id, sign, list, x, y, shape, way, on = '') {
    // Houses that lead up or down stack their labels, and those that lead sideways set them side by side
    const sum = r => r.reduce((a, b) => a + b), own = shape + (way[0] === 'U' || way[0] === 'D' ? 'v' : 'h'), rowsOf = z => z.rows[own] || z.rows[shape];
    const Z = SIZES.find(z => list.length <= sum(rowsOf(z))) || SIZES[3], rows = rowsOf(Z), last = Z === SIZES[3];
    const starred = p => p.retro && p.name !== 'Rahu' && p.name !== 'Ketu', text = p => SHORT[p.name] + (starred(p) ? '*' : '') + (Z.brief || p.whole ? '' : ' ' + deg1(p.shown));
    const rest = [...list], out = [];
    // A bottom triangle is widest at its last row, so it uses only as many of its lower rows as it needs
    let use = rows; if (shape === 'b') { let n = 1; while (n < rows.length && sum(rows.slice(-n)) < rest.length) n++; use = rows.slice(-n); }
    // Fewer planets than places: the narrow first row of a bottom triangle takes what the wider rows below it leave
    use.forEach((n, i) => { if (rest.length) out.push(rest.splice(0, i === use.length - 1 ? rest.length : shape === 'b' && i === 0 ? Math.max(1, rest.length - sum(use.slice(1))) : n)); });
    const top = shape === 't' ? 20 : shape === 'b' ? 390 - (out.length - 1) * Z.gap : y - (out.length - 1) * Z.gap / 2 + 5, col = Z.brief && shape === 's' && !last ? 25 : Z.col;
    // In a side triangle the small labels move towards the wide edge
    const nudge = shape !== 's' ? 0 : (x < 200 ? 1 : -1) * (last ? 4 : Z === SIZES[1] ? -3 : Z.brief ? 0 : 2);
    const along = ([dx, dy], c) => dx * STEP[c][0] + dy * STEP[c][1];
    // The highest degree takes the place nearest the next house, and the lowest the place nearest the house before
    const spots = out.flatMap((r, i) => r.map((_, k) => [(k - (r.length - 1) / 2) * col, i * Z.gap])).sort((p, q) => along(q, way[0]) - along(p, way[0]) || along(q, way[1]) - along(p, way[1]));
    return [...list].sort((p, q) => q.shown - p.shown).map((p, i) => {
      const cx = x + nudge + spots[i][0], cy = top + spots[i][1], w = Z.w + (starred(p) ? Z.star : 0), ht = Z.ht;
      const t = `<text class="${p.progressed ? (SLOW.includes(p.name) ? 'p' : 'p fast') : 'l' + on}${p.name === 'Lagna' ? ' a' : ''}${Z.cls}" x="${cx}" y="${cy}">${text(p)}</text>`;
      if (p.name === 'Lagna') return t;
      const mine = isSel(id, p);
      return `<g class="pl${mine ? ' sel' : ''}" role="button" tabindex="0" data-p="${p.name}" data-g="${p.progressed ? 1 : 0}" data-z="${sign}" aria-pressed="${mine}" aria-label="${p.progressed ? 'Progressed ' : ''}${p.name}, show connections"><rect class="${p.progressed ? (SLOW.includes(p.name) ? 'chip' : 'chip fast') : 'hit'}" x="${cx - w / 2}" y="${cy - ht + 4}" width="${w}" height="${ht}" rx="3"/>${t}</g>`;
    }).join('');
  }

  const isSel = (id, p) => !!sel && sel.id === id && sel.name === p.name && sel.prog === !!p.progressed;
  // What a planet connects to, in signs counted from its own: the trine at 75%, and 3, 7, 11 at 50% unless it is retrograde.
  // Rahu and Ketu always move backwards, so they count as retrograde.
  // The 12th always connects, and the 2nd only when it is not retrograde.
  const TRINE = [5, 9], HALF = [3, 7, 11], linksOf = p => p.retro ? [12, ...TRINE] : [2, 12, ...TRINE, ...HALF], kindOf = n => TRINE.includes(n) ? 'c75' : HALF.includes(n) ? 'c50' : 'c' + n;

  // The planet a birth planet is heading towards: the next one along its path by exact degree. Retrograde planets,
  // and Rahu and Ketu always, look back to the planet behind them. Navamsa places are not degrees along the zodiac, so that chart has no arrow.
  function nextOf(id, p) {
    if (id !== 'kundli' || view.kind === 'd9') return null;
    const lon = q => q.sign * 30 + q.deg, me = data.planets.find(q => q.name === p.name), back = me.retro;
    const next = data.planets.filter(q => q !== me).map(q => ({ name: q.name, sign: q.sign, deg: q.deg, back, gap: ((back ? lon(me) - lon(q) : lon(q) - lon(me)) + 360) % 360 })).sort((a, b) => a.gap - b.gap)[0];
    // Planets in its trine whose degree lies on the way, in the order they are reached. If the way leaves the sign,
    // that is every degree left in the sign. The next planet is the first one met in its own sign, so any other planet there
    // lies beyond it and is never on the way.
    next.via = data.planets.filter(q => q.name !== next.name && (q.sign !== next.sign || next.sign === me.sign) && [4, 8].includes((q.sign - me.sign + 12) % 12)).map(q => ({ name: q.name, sign: q.sign, deg: q.deg, gap: back ? me.deg - q.deg : q.deg - me.deg })).filter(q => q.gap > 0 && q.gap < next.gap).sort((a, b) => a.gap - b.gap);
    return next;
  }

  function drawLinks(id, hs) {
    const h = hs.find(h => h.list.some(p => isSel(id, p))), box = $(id + '-links');
    $(id).classList.toggle('has', !!h);
    if (!h) { box.innerHTML = ''; return; }
    const me = h.list.find(p => isSel(id, p)), kind = { kundli: '', gochar: 'transiting ', yatra: '', prashna: '' }[id];
    // Transits are read against the birth planets as well as each other
    const at = n => { const s = (h.sign + n - 1) % 12, l = hs.find(x => x.sign === s).list.filter(p => p !== me && p.name !== 'Lagna').map(p => id === 'yatra' ? `${p.progressed ? 'progressed' : 'birth'} ${p.name}` : kind + p.name);
      return { s, l: id === 'gochar' ? l.concat(data.planets.filter(p => p.sign === s).map(p => 'birth ' + p.name)) : l }; };
    const say = n => { const { s, l } = at(n); return `<dd>${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}, ${J.SIGNS[s]}: ${l.join(', ') || 'none'}</dd>`; }, same = at(1).l, next = nextOf(id, me);
    box.innerHTML = `<h3>${me.progressed ? 'Progressed ' : ''}${me.name} in ${J.SIGNS[h.sign]}</h3><dl>${next ? `<div><dt><i class="sw to"></i><b>Heading towards ${next.name}</b></dt><dd>${dms(next.gap)} ${next.back ? 'behind, moving backwards' : 'ahead'}, in ${J.SIGNS[next.sign]}</dd>${next.via.length ? `<dd class="via"><span>${me.name}<small>${deg1(me.deg)}</small></span>${next.via.map((q, i) => `<span class="in"><i>${i + 1}</i>${q.name}<small>${deg1(q.deg)} ${J.SIGNS[q.sign]}</small></span>`).join('')}<span>${next.name}<small>${deg1(next.deg)}</small></span></dd><dd class="say">Through the influence of ${next.via.map((q, i) => (i ? 'then ' : next.via.length > 1 ? 'first ' : '') + q.name).join(', ')}, in trine.</dd>` : '<dd class="say">No trine planet influences it on the way.</dd>'}</div>` : ''}${same.length ? `<div><dt>Same sign</dt><dd>${same.join(', ')}</dd></div>` : ''}
      <div><dt><i class="sw c75"></i><b>Trine, 75%</b></dt>${TRINE.map(say).join('')}</div>${me.retro ? '' : `<div><dt><i class="sw c50"></i><b>3rd, 7th and 11th, 50%</b></dt>${HALF.map(say).join('')}</div>`}
      <div><dt>${me.retro ? '' : '<i class="sw c2"></i>'}<i class="sw c12"></i><b>${me.retro ? '12th' : '2nd and 12th'}</b></dt>${(me.retro ? [12] : [2, 12]).map(say).join('')}</div></dl>${me.retro ? `<p>${me.name} is retrograde, so only its trine and 12th connect.</p>` : ''}`;
  }

  function houses() {
    const at = p => view.kind === 'd9' ? p.navamsa : p.sign;
    const shown = p => ({ ...p, shown: view.kind === 'd9' ? (p.lon * 9) % 30 : p.deg });
    const first = view.kind === 'moon' ? data.planets[1].sign : at(data.lagna), all = [data.lagna, ...data.planets].map(shown);
    return Array.from({ length: 12 }, (_, i) => { const sign = (first + i) % 12; return { no: i + 1, sign, list: all.filter(p => at(p) === sign) }; });
  }

  function transitHouses() {
    const first = view.from === 'now' ? live.lagna.sign : view.from === 'moon' ? data.planets[1].sign : data.lagna.sign, all = [live.lagna, ...live.planets].map(p => ({ ...p, shown: p.deg }));
    return Array.from({ length: 12 }, (_, i) => { const sign = (first + i) % 12; return { no: i + 1, sign, list: all.filter(p => p.sign === sign) }; });
  }

  function drawChart() {
    const hs = houses(), h = hs[view.house - 1];
    paint('kundli', hs, h.sign, KINDS[view.kind] + ' chart');
    if (live) paint('gochar', transitHouses(), h.sign, 'Transits');
    if (live) drawPrashna();
    drawProgress(h.sign);
    drawHouse(h);
  }

  const horaNow = () => { const now = Date.now(); return horas?.list?.find(h => h.start <= now && now < h.end); };

  // ---- Prashna: the chart of this moment at the astrologer's place ----
  function drawPrashna() {
    const all = [live.lagna, ...live.planets].map(p => ({ ...p, shown: p.deg }));
    paint('prashna', Array.from({ length: 12 }, (_, i) => { const sign = (live.lagna.sign + i) % 12; return { no: i + 1, sign, list: all.filter(p => p.sign === sign) }; }), asked ?? live.lagna.sign, 'Prashna');
    // The planet that rules the running hora is filled gold, and its row is marked in the table
    const lord = horaNow()?.lord, where = live.planets.find(p => p.name === lord);
    $('prashna').querySelector(`.pl[data-p="${lord}"]`)?.classList.add('ruler');
    $('hplace').textContent = where ? `${lord} is now in ${J.SIGNS[where.sign]} ${deg1(where.deg)}, house ${where.house} of the prashna chart.` : '';
    $('hkey').innerHTML = where ? `<i class="chipkey">${SHORT[lord]}</i> ${lord}, planet of the running hora` : '';
    $('qcap').textContent = `${day(live.ms, live.off)} in ${seat.name} (${utc(live.off)}). Rising: ${J.SIGNS[live.lagna.sign]} ${deg1(live.lagna.deg)}`;
    const iso = shift(live.ms, live.off).toISOString(), p = J.chart({ date: iso.slice(0, 10), time: iso.slice(11, 19), lat: seat.lat, lon: seat.lon, zone: seat.zone, node: birth.node }).panchang;
    $('qpan').innerHTML = [['Weekday', p.vara.join(', ')], ['Tithi', `${p.paksha} ${p.tithi}`], ['Nakshatra', p.nakshatra], ['Yoga', p.yoga]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('qplanets').innerHTML = all.map(q => `<tr${q.name === lord ? ' class="ruler"' : ''}><td>${q.name}${q.retro && q.name !== 'Rahu' && q.name !== 'Ketu' ? '*' : ''}</td><td>${J.SIGNS[q.sign]} ${deg1(q.deg)}</td><td>${q.house || 1}</td><td>${J.NAKSHATRAS[q.nakshatra]}</td></tr>`).join('');
  }

  // ---- BNN progression ----
  const YEAR = 365.25 * DAY, SLOW = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'], SWAPS = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  // Date buttons: [id, label, spoken label, years, months, days]
  const JUMPS = [['y-', '−1y', 'Back 1 year', -1, 0, 0], ['m-', '−1m', 'Back 1 month', 0, -1, 0], ['d-', '−1d', 'Back 1 day', 0, 0, -1], ['now', 'Today', 'Today', 0, 0, 0], ['d+', '+1d', 'Forward 1 day', 0, 0, 1], ['m+', '+1m', 'Forward 1 month', 0, 1, 0], ['y+', '+1y', 'Forward 1 year', 1, 0, 0]];
  $('jump').innerHTML = JUMPS.map(([id, text, say], i) => `<button type="button" id="jump-${id}" data-i="${i}" aria-label="${say}">${text}</button>`).join('');
  // The chosen date is read at the birth time of day. No date means this moment.
  const readAt = () => pdate ? J.toUTC(pdate, birth.time, birth.zone).ms : Date.now();
  const isoDay = ms => shift(ms).toISOString().slice(0, 10);
  function drawProgress(chosen) {
    const ms = Math.max(readAt(), data.ms), moved = J.progress(data.planets, data.ms, ms), age = (ms - data.ms) / YEAR, long = view.pace === 'period';
    // Mars, Mercury and Venus move by whole signs, so they carry no degree. They keep their birth degree only for their order in the house.
    const placed = moved.map(p => !p.round ? { ...p, shown: data.planets.find(q => q.name === p.name).deg, whole: true } : long ? { ...p, shown: p.deg } : { ...p, ...p.round, shown: p.round.deg });
    const all = [data.lagna, ...data.planets].map(p => ({ ...p, shown: p.deg })).concat(placed.map(p => ({ ...p, progressed: true })));
    paint('yatra', Array.from({ length: 12 }, (_, i) => { const sign = (data.lagna.sign + i) % 12; return { no: i + 1, sign, list: all.filter(p => p.sign === sign) }; }), chosen, 'Progression');
    const y = Math.floor(age + 1e-6), names = l => l.join(', ') || 'None';
    $('page').textContent = `Age ${y} years, ${Math.min(11, Math.floor((age - y + 1e-6) * 12))} months on ${day(ms)}, ${clock(ms)}${pdate ? ' (birth time of day)' : ''}.`;
    $('bnnh').textContent = `BNN progression on ${day(ms)}`;
    $('pdate').min = isoDay(data.ms); if (document.activeElement !== $('pdate')) $('pdate').value = isoDay(ms);
    $('age').value = Math.round(age * 12); $('age').setAttribute('aria-valuetext', `${y} years`); $('jump-now').setAttribute('aria-pressed', !pdate);
    const star = p => p.name + (p.retro && p.name !== 'Rahu' && p.name !== 'Ketu' ? '*' : '');
    const rows = l => l.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    // Whether a planet retrograde at birth works from the sign behind it, and the reason
    const turn = p => !p.retro || p.name === 'Rahu' || p.name === 'Ketu' ? '' : p.why ? `No effect, because ${p.why}` : p.exchange && p.name !== 'Jupiter' ? (p.withJupiter ? 'The exchange takes the place of the move to the sign behind it' : 'Works from the sign behind it until the exchange') : p.name === 'Jupiter' ? 'Works from the sign behind it in its second period' : `Works from the sign behind it ${p.withJupiter ? 'second, because it is in 1, 5, 7 or 9 with Jupiter' : 'first, because it is not in 1, 5, 7 or 9 with Jupiter'}`;
    // Each pair in exchange is described once: when it holds, whom each planet had beside it at birth, and what activates it
    const natal = n => data.planets.find(q => q.name === n), pairs = moved.filter(p => p.exchange && (!SWAPS.includes(p.exchange.with) || SWAPS.indexOf(p.name) < SWAPS.indexOf(p.exchange.with)) && p.name !== 'Sun' && p.name !== 'Moon');
    $('swap').innerHTML = pairs.map(p => {
      const x = p.exchange, two = [natal(p.name), natal(x.with)], [m, o] = two, on = ms >= x.from && ms < x.until;
      const beside = two.map((q, i) => [q, two[1 - i], data.planets.filter(r => r !== q && r.sign === q.sign).map(r => r.name)]).filter(b => b[2].length);
      const near = placed.filter(q => q.name === 'Jupiter' || q.name === 'Saturn').flatMap(q => two.filter(t => [0, 4, 6, 8].includes((q.sign - t.sign + 12) % 12)).map(t => `${q.name} in ${J.SIGNS[q.sign]} is ${q.sign === t.sign ? 'in one of the two signs' : `in ${(q.sign - t.sign + 12) % 12 + 1}th from ${J.SIGNS[t.sign]}`}`));
      return `<b>${m.name} and ${o.name} ${on ? 'are in exchange now' : ms < x.from ? 'will exchange signs' : 'have been in exchange'}.</b> From ${day(x.from)} to ${day(x.until)}, ${m.name} works from ${J.SIGNS[o.sign]} and ${o.name} from ${J.SIGNS[m.sign]}, their own signs. Before and after, they count from their birth signs.`
        + (beside.length ? `<br>${beside.map(([q, r, l]) => `${new Intl.ListFormat('en-GB').format(l)} ${l.length > 1 ? 'were' : 'was'} with ${q.name} at birth: ${q.name} brings that influence along, and ${r.name} joins ${l.length > 1 ? 'them' : 'it'} in ${J.SIGNS[q.sign]}.`).join(' ')}` : '')
        + `<br>${near.length ? `Activated on this date: ${near.join(', and ')}.` : 'Not activated on this date: neither Jupiter nor Saturn is in 1, 5, 7 or 9 from the two signs.'}`;
    }).join('<br><br>');
    $('moves').innerHTML = moved.filter(p => p.round).map(p => {
      const r = p.round, span = `${day(p.from)} to ${day(p.to)}`, back = turn(p) && ['Retrograde', turn(p)];
      return `<section><h3>${star(p)} in ${J.SIGNS[long ? p.sign : r.sign]}</h3><dl>${rows(long
        ? [['Degree', dms(p.deg)], ['Period', span], ['With birth', names(p.together)], ['Trine to birth', names(p.trine)], ['Next period', J.SIGNS[p.next]], ['Yearly now', `${J.SIGNS[r.sign]} ${deg1(r.deg)}`], back]
        : [['Degree', dms(r.deg)], ['With birth', names(r.together)], ['Trine to birth', names(r.trine)], ['Next meets', `${r.meets.name}, ${day(r.meets.at)}`], ['Enters', `${J.SIGNS[r.turn.sign]}, ${day(r.turn.at)}`], ['Period', `${J.SIGNS[p.sign]} ${deg1(p.deg)}, ${span}`], back])}</dl></section>`;
    }).join('');
    const heads = ['', 'Sign', 'With birth', 'Trine to birth', 'Moves to', 'Retrograde'];
    $('fast').innerHTML = moved.filter(p => !p.round).map(p => [star(p), J.SIGNS[p.sign], names(p.together), names(p.trine), p.to ? `${J.SIGNS[p.next]}, ${day(p.to)}` : 'Stays here', turn(p) || (p.retro ? '' : 'No')])
      .map(r => `<tr>${r.map((c, i) => `<td data-l="${heads[i]}">${c}</td>`).join('')}</tr>`).join('');
  }
  const goTo = d => { pdate = d; drawProgress(houses()[view.house - 1].sign); keep(); };

  // Fine lines from the selected planet's own label to each connected house. Every line tries several bends
  // and keeps the one that runs along other lines, or over planet names, the least.
  function curves(a, ends, names, taken = []) {
    return ends.map(({ n, to: b }) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / len, ny = (b[0] - a[0]) / len;
      let best = null;
      for (const bend of [0.05, -0.05, 0.12, -0.12, 0.2, -0.2, 0.3, -0.3, 0.42, -0.42]) {
        const c = [(a[0] + b[0]) / 2 + nx * bend * 2 * len, (a[1] + b[1]) / 2 + ny * bend * 2 * len], pts = [];
        for (let t = 0; t <= 1.001; t += 0.025) pts.push([0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k]));
        const away = pts.filter(p => Math.hypot(p[0] - a[0], p[1] - a[1]) > 34);
        const close = away.filter(p => taken.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 11)).length;
        const over = away.filter(p => Math.hypot(p[0] - b[0], p[1] - b[1]) > 30 && names.some(r => p[0] > r[0] - 3 && p[0] < r[2] + 3 && p[1] > r[1] - 3 && p[1] < r[3] + 3)).length;
        const outside = pts.filter(p => Math.min(...p) < 6 || Math.max(...p) > 394).length, cost = close * 2 + over * 0.6 + outside * 5 + Math.abs(bend) * 22;
        if (!best || cost < best.cost) best = { cost, c, pts };
      }
      // Later lines also keep clear of the dot at this line's end
      taken.push(...best.pts, ...[[-8, 0], [8, 0], [0, -8], [0, 8]].map(o => [b[0] + o[0], b[1] + o[1]]));
      return { n, d: `M${a.map(Math.round)}Q${best.c.map(Math.round)} ${b}`, end: b, c: best.c };
    });
  }

  // The arrow from the selected planet's label (box m) to the label of the planet it is heading towards (box t)
  function arrow(m, t, near, names, taken) {
    const mid = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], within = (p, r, by) => p[0] > r[0] - by && p[0] < r[2] + by && p[1] > r[1] - by && p[1] < r[3] + by;
    let a = mid(m), b = mid(t), c;
    if (near) {
      // Labels in one house sit side by side or stacked, so the arrow loops around whichever side is clearer
      const row = Math.abs(a[1] - b[1]) < 4, tries = [-1, 1].map(s => {
        const p = r => row ? [mid(r)[0], s < 0 ? r[1] - 1 : r[3] + 1] : [s < 0 ? r[0] - 1 : r[2] + 1, mid(r)[1]], [u, v] = [p(m), p(t)];
        const w = row ? [(u[0] + v[0]) / 2, u[1] + s * 26] : [(s < 0 ? Math.min(u[0], v[0]) : Math.max(u[0], v[0])) + s * 30, (u[1] + v[1]) / 2], top = [0, 1].map(k => (u[k] + 2 * w[k] + v[k]) / 4);
        return { u, v, w, cost: names.filter(r => within(top, r, 4)).length + (Math.min(...top) < 5 || Math.max(...top) > 395 ? 9 : 0) };
      }).sort((x, y) => x.cost - y.cost)[0];
      a = tries.u; b = tries.v; c = tries.w;
    } else c = curves(a, [{ n: 0, to: b }], names, taken)[0].c;
    const on = s => [0, 1].map(k => (1 - s) ** 2 * a[k] + 2 * s * (1 - s) * c[k] + s * s * b[k]);
    // Stop just short of the label, so that the tip stays visible
    let s = 1; while (s > 0.3 && within(on(s), t, 3)) s -= 0.005;
    const tip = on(s), k = [0, 1].map(i => a[i] + (c[i] - a[i]) * s), l = Math.hypot(tip[0] - k[0], tip[1] - k[1]) || 1, d = [(tip[0] - k[0]) / l, (tip[1] - k[1]) / l];
    const base = [tip[0] - d[0] * 8, tip[1] - d[1] * 8], f = q => q.map(v => v.toFixed(1)).join(' ');
    return `<path class="to" d="M${f(a)}Q${f(k)} ${f(base)}"/><polygon class="to" points="${f(tip)} ${f([base[0] - d[1] * 4.5, base[1] + d[0] * 4.5])} ${f([base[0] + d[1] * 4.5, base[1] - d[0] * 4.5])}"/>`;
  }

  // Three layers: selectable houses, then connections, then text
  function paint(id, hs, chosen, title) {
    const north = view.style === 'north', at = h => north ? NORTH[h.no - 1] : SOUTH[h.sign].map(n => n * 100);
    const from = hs.find(h => h.list.some(p => isSel(id, p))), linked = from ? linksOf(from.list.find(p => isSel(id, p))) : [];
    const cells = hs.map(h => {
      const a = at(h), cls = h.sign === chosen ? 'h on' : 'h';
      const shape = north ? `<polygon class="${cls}" points="${a[0]}"/>` : `<rect class="${cls}" x="${a[0]}" y="${a[1]}" width="100" height="100"/>`;
      return `<g role="button" tabindex="0" data-s="${h.sign}" data-z="${h.sign}" aria-pressed="${h.sign === chosen}" aria-label="House ${h.no}, ${J.SIGNS[h.sign]}${h.list.length ? ': ' + h.list.map(p => (p.progressed ? 'progressed ' : '') + p.name).join(', ') : ', empty'}">${shape}</g>`;
    }).join('');
    const mid = h => { const a = at(h); if (!north) return [a[0] + 50, a[1] + 50]; const c = a[0].split(' ').map(q => q.split(',').map(Number)); return [0, 1].map(k => Math.round(c.reduce((t, q) => t + q[k], 0) / c.length)); };
    // Sign number mod 4 is the element, which houses in trine share. CSS shows a trine only while data-e names it
    const trines = [0, 1, 2, 3].map(e => `<polygon class="t t${e}" points="${hs.filter(h => h.sign % 4 === e).map(mid).join(' ')}"/>`).join('');
    const text = hs.map(h => {
      const a = at(h), on = h.sign === chosen ? ' on' : '';
      if (north) return `<text class="n l${on}" x="${a[3]}" y="${a[4]}">${h.sign + 1}</text>${labels(id, h.sign, h.list, a[1], a[2], a[5], NORTH_WAY[h.no - 1], on)}`;
      return `${h.no === 1 ? `<path class="f" style="stroke-width:2" d="M${a[0]} ${a[1] + 24}L${a[0] + 24} ${a[1]}"/>` : ''}<text class="n l${on}" x="${a[0] + 50}" y="${a[1] + 21}" style="font-size:14px">${J.SIGNS[h.sign]}</text>${labels(id, h.sign, h.list, a[0] + 50, a[1] + 60, 'q', southWay(h.sign), on)}`;
    }).join('');
    $(id).innerHTML = (north ? '' : '<rect class="mid" x="100" y="100" width="200" height="200"/>') + cells + trines + '<g class="links-g"></g>' + text + '<rect class="f" width="400" height="400"/>' + (north ? '' : `<text class="l" x="200" y="196" style="font-size:20px">${title}</text><text class="l" x="200" y="222">House 1 has the corner line</text>`);
    if (from) {
      const box = r => { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(k => +r.getAttribute(k)); return [x, y, x + w, y + h]; };
      const mine = box($(id).querySelector('.pl.sel rect')), names = [...$(id).querySelectorAll('.pl:not(.sel) rect')].map(box);
      const ends = linked.map(n => ({ n, to: mid(hs.find(h => h.sign === (from.sign + n - 1) % 12)) }));
      const taken = [], next = nextOf(id, from.list.find(p => isSel(id, p)));
      $(id).querySelector('.links-g').innerHTML = curves([(mine[0] + mine[2]) / 2, (mine[1] + mine[3]) / 2], ends, names, taken).map(c => {
        const empty = !hs.find(h => String(mid(h)) === String(c.end)).list.length;
        return `<path class="${kindOf(c.n)}" d="${c.d}"/>${empty ? `<circle class="${kindOf(c.n)}" cx="${c.end[0]}" cy="${c.end[1]}" r="3"/>` : ''}`;
      }).join('');
      if (next) {
        const goal = $(id).querySelector(`.pl[data-p="${next.name}"]`), t = box(goal.querySelector('rect'));
        goal.classList.add('goal');
        // Number the trine planets that influence it on the way, in the order they are reached. The number goes beside the label,
        // on whichever side is free, or above or below it when neither is.
        const every = [...$(id).querySelectorAll('.pl rect')].map(box);
        next.via.forEach((q, i) => {
          const g = $(id).querySelector(`.pl[data-p="${q.name}"]`), r = box(g.querySelector('rect'));
          g.classList.add('via');
          const y = (r[1] + r[3]) / 2, free = x => x > 6 && x < 394 && !every.some(b => x > b[0] - 5 && x < b[2] + 5 && y > b[1] && y < b[3]);
          const x = [r[0] - 8, r[2] + 8].find(free), [cx, cy] = x == null ? [(r[0] + r[2]) / 2, every.some(b => b !== r && b[0] < r[2] - 9 && b[2] > r[0] + 9 && b[3] > r[1] - 8 && b[3] <= r[1] + 2) ? r[3] + 5 : r[1] - 5] : [x, y];
          $(id).insertAdjacentHTML('beforeend', `<g data-n="${q.name}"><circle class="nb" cx="${cx}" cy="${cy}" r="6.5"/><text class="nb" x="${cx}" y="${cy + 3.8}">${i + 1}</text></g>`);
        });
        $(id).querySelector('.links-g').innerHTML += arrow(mine, t, next.sign === from.sign || Math.hypot(mine[0] - t[0], mine[1] - t[1]) < 30, names.filter(r => String(r) !== String(t)), taken);
      }
    }
    drawLinks(id, hs);
  }

  function drawHouse(h) {
    const lord = J.SIGN_LORD[h.sign], home = houses().find(x => x.list.some(p => p.name === lord)), who = h.list.filter(p => p.name !== 'Lagna');
    const [name, about] = HOUSES[h.no - 1];
    $('house').innerHTML = `<h2>House ${h.no}, ${name}</h2><p>Stands for ${about}.</p><dl>
      <div><dt>Sign</dt><dd>${J.SIGNS[h.sign]} (${J.RASHIS[h.sign]})</dd></div>
      <div><dt>Lord</dt><dd>${lord}, placed in house ${home.no}</dd></div>
      <div><dt>Planets</dt><dd>${who.length ? who.map(p => p.name + (p.dignity && view.kind !== 'd9' ? ` (${p.dignity.toLowerCase()})` : '')).join(', ') : 'None'}</dd></div>
      ${live ? `<div><dt>Transiting</dt><dd>${live.planets.filter(p => p.sign === h.sign).map(p => p.name).join(', ') || 'None'}</dd></div>` : ''}</dl>
      <p style="margin-top:12px">Select any house in the chart to read it here.</p>`;
  }

  function buttons() {
    if (!SECOND[view.second]) view.second = 'transit';
    if (!PACE[view.pace]) view.pace = 'period';
    for (const [id, set] of [['pace', PACE], ['kind', KINDS], ['style', STYLES], ['from', FROMS], ['second', SECOND], ['spot', SPOT], ['wheel', WHEEL], ['sky', SKIES]])
      $(id).innerHTML = Object.entries(set).map(([k, v]) => `<button type="button" id="${id}-${k}" data-v="${k}" aria-pressed="${view[id] === k}">${v}</button>`).join('');
    const t = view.second === 'transit';
    $('tpanel').hidden = $('tband').hidden = $('clock').hidden = !t; $('ppanel').hidden = $('pband').hidden = t;
    layout.mode(view.second, SECOND);
    $('pair').classList.toggle('below', view.spot === 'below');
  }

  // ---- Dasha ----
  const isNow = p => { const n = Date.now(); return p.start <= n && n < p.end; };
  const span = p => `${day(Math.max(p.start, data.ms))} to ${day(p.end)}`;
  function level(list, path, from, to) {
    return list.map((p, i) => {
      const s = Math.max(p.start, data.ms), id = path + i;
      return `<details data-p="${id}"${isNow(p) ? ' class="cur"' : ''}><summary><b>${p.lord}</b><span class="track"><i style="left:${(s - from) / (to - from) * 100}%;width:${(p.end - s) / (to - from) * 100}%"></i></span><span>${span(p)}</span></summary><div></div></details>`;
    }).join('');
  }
  function fill(d) {
    const box = d.lastElementChild;
    if (box.childElementCount) return;
    const ix = d.dataset.p.split('-').map(Number), top = data.dasha[ix[0]], subs = J.subPeriods(top, data.ms);
    if (ix.length === 1) box.innerHTML = level(subs, ix[0] + '-', Math.max(top.start, data.ms), top.end);
    else box.innerHTML = `<ul class="leaf">${J.subPeriods(subs[ix[1]], data.ms).map(p => `<li${isNow(p) ? ' class="cur"' : ''}><span>${p.lord}</span><span>until ${day(p.end)}</span></li>`).join('')}</ul>`;
  }
  function drawDasha() {
    const all = data.dasha, m = all.find(isNow);
    $('dasha').innerHTML = level(all, '', data.ms, all[all.length - 1].end);
    if (!m) { $('now').textContent = 'Today falls outside this 120-year cycle.'; return; }
    const a = J.subPeriods(m, data.ms).find(isNow), p = J.subPeriods(a, data.ms).find(isNow);
    $('now').innerHTML = `Running now: <b>${m.lord}</b> mahadasha, <b>${a.lord}</b> antardasha until ${day(a.end)}, <b>${p.lord}</b> pratyantardasha until ${day(p.end)}.`;
    const d = document.querySelector('#dasha .cur'); d.open = true; fill(d);
  }

  // ---- Everything on the page ----
  function draw() {
    const { lagna, planets, panchang: p } = data, moon = planets[1], sun = planets[0];
    $('name').textContent = birth.who || 'Birth chart';
    $('cap').innerHTML = `${birth.sample ? 'Sample chart: ' : ''}${birth.who ? `<span class="capname">${esc(birth.who)}, </span>` : ''}${day(data.ms)}, ${esc(birth.time)}, ${esc(birth.place || `${birth.lat}, ${birth.lon}`)} (${utc(data.offset)})`;
    numbers.of(birth.date);
    $('facts').innerHTML = [['Lagna', J.SIGNS[lagna.sign], `${J.RASHIS[lagna.sign]}, ${dms(lagna.deg)}`], ['Moon sign', J.SIGNS[moon.sign], J.RASHIS[moon.sign]],
      ['Birth star', J.NAKSHATRAS[moon.nakshatra], `Pada ${moon.pada}, lord ${moon.nakshatraLord}`], ['Sun sign', J.SIGNS[sun.sign], J.RASHIS[sun.sign]]]
      .map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><span>${c}</span></div>`).join('');
    const until = ms => `<small>until ${day(ms)}, ${clock(ms)}</small>`;
    $('panchang').innerHTML = [['Weekday', `${p.vara[0]} (${p.vara[1]})`], ['Tithi', `${p.paksha} ${p.tithi}${until(p.tithiEnd)}`], ['Nakshatra', p.nakshatra + until(p.nakshatraEnd)], ['Yoga', p.yoga + until(p.yogaEnd)],
      ['Karana', p.karana + until(p.karanaEnd)], ['Sunrise', clock(p.sunrise)], ['Sunset', clock(p.sunset)], ['Ayanamsa', `Lahiri ${dms(data.ayanamsa)}`]]
      .map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    const heads = ['', 'Sign', 'Degree', 'House', 'Nakshatra', 'Nakshatra lord', 'Condition'];
    $('planets').innerHTML = [lagna, ...planets].map(q => [HINDI[q.name] && HINDI[q.name] !== q.name ? `${q.name} (${HINDI[q.name]})` : q.name, J.SIGNS[q.sign], dms(q.deg), q.house || 1, `${J.NAKSHATRAS[q.nakshatra]}, pada ${q.pada}`, q.nakshatraLord,
      [q.dignity, q.retro && 'Retrograde', q.combust && 'Combust'].filter(Boolean).join(', ')])
      .map(r => `<tr>${r.map((c, i) => `<td data-l="${heads[i]}">${c}</td>`).join('')}</tr>`).join('');
    buttons(); drawChart(); drawDasha(); moves = null; refresh();
  }

  // ---- Sky wheel ----
  // wsel: a planet's name, or the number of a rashi or nakshatra on the wheel
  const phone = matchMedia('(max-width:600px)');
  function drawWheel() {
    const born = view.sky === 'birth', sky = born ? data : live, nak = view.wheel === 'nakshatra';
    if (!sky) return;
    skyWheel($('wheelsvg'), { sky, by: view.wheel, sel: wsel, small: phone.matches, names: nak ? J.NAKSHATRAS : J.SIGNS, short: SHORT });
    $('wcap').textContent = `${born ? 'Birth sky' : 'The sky now'} over ${born ? birth.place || `${birth.lat}, ${birth.lon}` : seat.name}, ${day(sky.ms, sky.off)}, ${clock(sky.ms, sky.off)}. The brighter part is above the horizon.`;
    const up = p => Math.sin((p.lon - sky.lagna.lon) * Math.PI / 180) < 0, star = p => p.name + (p.retro && p.name !== 'Rahu' && p.name !== 'Ketu' ? '*' : '');
    const line = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`, p = sky.planets.find(p => p.name === wsel);
    let info = `<h3>${nak ? 'Nakshatras' : 'Rashis'}</h3><p>Select a planet or ${nak ? 'nakshatra' : 'rashi'} on the wheel to read about it.</p>`;
    if (p) info = `<h3>${p.name}</h3><dl>${line('Rashi', `${J.SIGNS[p.sign]} (${J.RASHIS[p.sign]}), ${dms(p.deg)}`)}${line('Nakshatra', `${J.NAKSHATRAS[p.nakshatra]}, pada ${p.pada}, lord ${p.nakshatraLord}`)}${line('In the sky', up(p) ? 'Above the horizon' : 'Below the horizon')}${line('Motion', p.retro ? 'Retrograde' : 'Direct')}</dl>`;
    else if (wsel != null) {
      const w = nak ? 40 / 3 : 30, i = wsel, who = sky.planets.filter(q => Math.floor(q.lon / w) === i), lord = nak ? J.NAKSHATRA_LORD(i) : J.SIGN_LORD[i];
      const edge = (d, end) => { const s = Math.floor((d - (end ? 1e-6 : 0)) / 30), r = d - s * 30; return `${J.SIGNS[s]} ${Math.floor(r + 1e-6)}°\u00a0${two(Math.round((r + 1e-6 - Math.floor(r + 1e-6)) * 60))}′`; };
      info = `<h3>${nak ? J.NAKSHATRAS[i] : `${J.SIGNS[i]} (${J.RASHIS[i]})`}</h3><dl>${line('Lord', lord)}${nak ? line('Spans', `${edge(i * w)} to ${edge(i * w + w, true)}`) : line('Nakshatras', J.NAKSHATRAS.filter((_, n) => n * 40 / 3 < i * 30 + 30 - 1e-6 && (n + 1) * 40 / 3 > i * 30 + 1e-6).join(', '))}${line('Planets', who.map(q => star(q) + (nak ? `, pada ${q.pada}` : ` ${deg1(q.deg)}`)).join('<br>') || 'None')}</dl>`;
    }
    $('winfo').innerHTML = info;
    $('wlist').innerHTML = `<thead><tr><th>Planet</th><th>${nak ? 'Nakshatra' : 'Rashi'}</th><th>Horizon</th></tr></thead><tbody>${[sky.lagna, ...sky.planets].map(q => `<tr><td>${star(q)}</td><td>${nak ? `${J.NAKSHATRAS[q.nakshatra]}, pada ${q.pada}` : `${J.SIGNS[q.sign]} ${deg1(q.deg)}`}</td><td>${q.name === 'Lagna' ? 'Rising' : up(q) ? 'Above' : 'Below'}</td></tr>`).join('')}</tbody>`;
  }
  phone.addEventListener('change', drawWheel);
  const turnTo = e => {
    const g = e.target.closest('[data-k]'); if (!g) return;
    const k = isNaN(g.dataset.k) ? g.dataset.k : +g.dataset.k; wsel = wsel === k ? null : k;
    drawWheel(); $('wheelsvg').querySelector(`[data-k="${g.dataset.k}"]`).focus({ preventScroll: true });
  };
  $('wheelsvg').addEventListener('click', turnTo);
  $('wheelsvg').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turnTo(e); } });

  // ---- Live transits and hora at the astrologer's place ----
  function refresh() {
    if (!seat) return;
    const now = Date.now(), off = J.zoneOffset(now, seat.zone);
    live = { off, ...J.skyAt(now, seat.lat, seat.lon, birth.node) };
    if (!horas || horas.key !== seat.name || now >= horas.next) horas = { key: seat.name, ...J.horas(now, seat.lat, seat.lon, off) };
    if (!moves || moves.some(m => m && m.at <= now)) moves = live.planets.map(p => J.nextSign(p.name, now, birth.node));
    const back = holdFocus();
    drawChart(); drawWheel(); drawTransits(); drawHora(); tick(); back(); livingSky.sit(seat);
  }
  // Redrawing a chart replaces its parts, so put keyboard focus back on the same house or planet
  function holdFocus() {
    const f = document.activeElement?.closest?.('svg [data-z], svg [data-k]'), svg = f?.closest('svg');
    if (!f) return () => {};
    const q = f.dataset.k ? `[data-k="${f.dataset.k}"]` : f.dataset.p ? `[data-p="${f.dataset.p}"][data-g="${f.dataset.g}"]` : `[data-s="${f.dataset.s}"]`;
    return () => svg.querySelector(q)?.focus({ preventScroll: true });
  }
  function drawTransits() {
    $('tcap').textContent = `${day(live.ms, live.off)} in ${seat.name} (${utc(live.off)}). Rising: ${J.SIGNS[live.lagna.sign]} ${deg1(live.lagna.deg)}`;
    const from = (p, base) => (p.sign - base + 12) % 12 + 1, heads = ['', 'At birth', 'Now', 'House from lagna', 'House from Moon', 'Changes sign', 'Condition now'];
    const pos = p => `${J.SIGNS[p.sign]} ${Math.floor(p.deg)}°\u00a0${two(Math.floor(p.deg * 60) % 60)}′`;
    $('transits').innerHTML = live.planets.map((p, i) => [p.name, pos(data.planets[i]), pos(p), from(p, data.lagna.sign), from(p, data.planets[1].sign), moves[i] ? `${J.SIGNS[moves[i].sign]}, ${day(moves[i].at, J.zoneOffset(moves[i].at, seat.zone))}` : '',
      [p.dignity, p.retro && 'Retrograde', p.combust && 'Combust'].filter(Boolean).join(', ')])
      .map(r => `<tr>${r.map((c, k) => `<td data-l="${heads[k]}">${c}</td>`).join('')}</tr>`).join('');
  }
  function drawHora() {
    if (!horas.list) { $('hh').textContent = 'No hora today'; $('hnow').textContent = 'The Sun does not rise and set at this place today.'; $('horas').innerHTML = ''; return; }
    const now = Date.now(), t = ms => clock(ms, J.zoneOffset(ms, seat.zone));
    const block = (title, night) => `<h3>${title}</h3><ol>${horas.list.filter(h => h.night === night).map(h => `<li${h.start <= now && now < h.end ? ' class="now" aria-current="time"' : ''}>${h.lord}<span>${t(h.start)}</span></li>`).join('')}</ol>`;
    $('horas').innerHTML = block(`Day, from sunrise at ${t(horas.rise)}`, false) + block(`Night, from sunset at ${t(horas.set)} to sunrise at ${t(horas.next)}`, true);
  }
  let shownHora = '';
  function tick() {
    if (!live) return;
    const now = Date.now();
    $('clock').textContent = $('qclock').textContent = clock(now, live.off, '2-digit');
    const h = horas.list?.find(h => h.start <= now && now < h.end);
    if (!h) return horas.list ? refresh() : undefined;
    const left = Math.ceil((h.end - now) / 60000), key = seat.name + h.start;
    $('hh').textContent = `${h.lord} hora`;
    $('hnow').textContent = `Until ${clock(h.end, J.zoneOffset(h.end, seat.zone))}, ${left} min left. Used for ${HORA_USE[h.lord]}.`;
    if (key !== shownHora) { shownHora = key; drawHora(); drawPrashna(); }
  }
  function sit(s, guessed) {
    seat = s; $('seat').value = s.name;
    $('hnote').textContent = guessed ? 'Guessed from your device\u2019s time zone. Change it to your city for exact hora times.' : 'Live transits and hora use this place.';
    refresh();
  }
  setInterval(tick, 1000); setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

  // ---- Form ----
  function put(b) {
    $('who').value = b.sample ? '' : b.who; $('date').value = b.date; $('time').value = b.time; $('place').value = b.place;
    $('lat').value = b.lat; $('lon').value = b.lon; $('node').value = b.node; $('tz').value = b.tz || ''; zone = b.zone;
  }
  function fail(msg, id) { $('err').textContent = msg; $('err').hidden = false; if (['lat', 'lon', 'tz'].includes(id)) $('more').open = true; $(id).focus(); return null; }
  function read() {
    $('err').hidden = true;
    const b = { who: $('who').value.trim(), date: $('date').value, time: $('time').value, place: $('place').value.trim(), lat: parseFloat($('lat').value), lon: parseFloat($('lon').value), zone, tz: $('tz').value.trim(), node: $('node').value };
    const y = +b.date.slice(0, 4);
    if (!b.date || y < 1800 || y > 2199) return fail('Enter a birth date between 1800 and 2199.', 'date');
    if (!b.time) return fail('Enter the birth time. The lagna changes about every two hours.', 'time');
    if (b.place && !zone && !b.tz) return fail('Pick the birth place from the list, or enter its coordinates and time zone.', 'place');
    if (!(Math.abs(b.lat) <= 66)) return fail('Enter a latitude between -66 and 66.', 'lat');
    if (!(Math.abs(b.lon) <= 180)) return fail('Enter a longitude between -180 and 180.', 'lon');
    if (b.tz) {
      const m = /^([+\-−]?)(\d{1,2})(?::([0-5]\d)|(\.\d+))?$/.exec(b.tz), mins = m && (+m[2] * 60 + (m[3] ? +m[3] : m[4] ? m[4] * 60 : 0));
      if (!m || mins > 840) return fail('Write the time zone like +5:30 or -4.', 'tz');
      b.zone = m[1] && m[1] !== '+' ? -mins : mins;
    }
    if (b.zone == null) return fail('Pick a birth place, or enter the hours from UTC.', 'place');
    return b;
  }
  const cast = b => { data = J.chart(b); birth = b; pdate = ''; sel = null; view.house = 1; draw(); };

  $('form').noValidate = true;
  $('form').addEventListener('submit', e => {
    e.preventDefault();
    if ($('place').value.trim() && !zone && !$('tz').value.trim()) settle();
    const b = read();
    if (b) { show(b); openId = editId || findSaved(b)?.id || ''; drawSaved(); }
  });
  function show(b, still) {
    cast(b);
    try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {}
    keep();
    if (still) return;
    layout.opened();
  }

  // ---- Saved charts: one private document per chart, holding birth details only. Everything else is calculated on opening. ----
  let store = null, saved = null, openId = '', editId = '', undone = null;
  const PARTS = ['who', 'date', 'time', 'place', 'lat', 'lon', 'zone', 'tz', 'node'];
  const record = b => Object.fromEntries(PARTS.map(k => [k, b[k]]));
  const low = s => String(s || '').trim().toLowerCase();
  const sameBirth = (a, b) => ['date', 'time', 'place', 'lat', 'lon'].every(k => a[k] === b[k]);
  const findSaved = b => saved?.find(r => low(r.who) === low(b.who) && sameBirth(r, b));
  function note(text, undo) { $('note').firstElementChild.textContent = text; $('undo').hidden = !undo; undone = undo || null; }
  const niceDate = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

  function drawSaved() {
    if (!saved) return;
    const q = plain($('find').value.trim()), at = document.activeElement?.dataset, f = at?.id || at?.edit, part = at?.edit ? 'edit' : 'id', cur = saved.find(r => r.id === openId);
    $('find').hidden = saved.length < 7 && !q;
    $('list').innerHTML = saved.filter(r => plain(r.who).includes(q)).map(r => `<div class="card${r.id === openId ? ' on' : ''}"><button type="button" data-id="${esc(r.id)}" aria-pressed="${r.id === openId}">${esc(r.who)}<small>${esc(niceDate(r.date))}, ${esc(r.time.slice(0, 5))}, ${esc(r.place.split(',')[0] || 'coordinates')}</small></button><button type="button" class="ed" data-edit="${esc(r.id)}" aria-label="Edit ${esc(r.who)}">Edit</button></div>`).join('');
    if (f) [...$('list').querySelectorAll('button')].find(b => b.dataset[part] === f)?.focus({ preventScroll: true });
    $('del').hidden = !cur; if (cur) $('del').textContent = `Delete ${cur.who}`;
  }
  // While a saved chart is being edited, Save always updates that chart, whatever is changed in it
  function editing(id) {
    const r = saved?.find(r => r.id === id);
    editId = id; $('editing').hidden = !id; $('form').classList.toggle('edit', !!id);
    if (r) $('editwho').textContent = r.who;
    $('save').textContent = id ? 'Save changes' : 'Save';
  }
  function stopEdit() {
    const r = saved?.find(r => r.id === editId);
    editing(''); $('err').hidden = true;
    if (r) { openId = r.id; put(record(r)); show(record(r), true); note(`${r.who} was not changed.`); drawSaved(); }
  }
  const once = async job => { try { return await job(); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); return job(); } };

  async function connect() {
    store = window.chartStore;
    const slow = setTimeout(() => note('Your saved charts are taking longer than usual to load.'), 10000);
    let first = true;
    store.onSnapshot(snap => {
      saved = snap.docs.map(d => ({ ...d.data(), id: d.id })).filter(r => r.who && /^\d{4}-\d\d-\d\d$/.test(r.date) && typeof r.time === 'string' && typeof r.place === 'string').sort((a, b) => a.who.localeCompare(b.who));
      if (!openId) openId = findSaved(birth)?.id || '';
      if (!snap.metadata.fromCache) { clearTimeout(slow); if (first) { first = false; if (editId) { openId = editId; editing(saved.some(r => r.id === editId) ? editId : ''); } note(saved.length ? 'Choose a name to open that chart.' : 'No charts saved yet. Enter the birth details and a name, then press Save.'); } }
      drawSaved();
    }, () => { clearTimeout(slow); store = null; note('Your saved charts cannot be read. Reload the page to try again.'); });
  }

  $('save').addEventListener('click', async () => {
    if ($('place').value.trim() && !zone && !$('tz').value.trim()) settle();
    const b = read();
    if (!b) return;
    if (!b.who) return fail('Enter a name to save this chart.', 'who');
    if (!store || !saved) return fail('Saved charts have not loaded, so this chart was not saved. Try again in a moment.', 'who');
    // Correct or rename the open chart, else reuse an identical one, else add a new one
    const cur = saved.find(r => r.id === openId), old = editId ? saved.find(r => r.id === editId) : cur && (low(cur.who) === low(b.who) || sameBirth(cur, b)) ? cur : findSaved(b), ref = editId ? store.doc(editId) : old ? store.doc(old.id) : store.doc();
    $('save').disabled = true;
    try { await once(() => ref.set(record(b))); openId = ref.id; editing(''); show(b); layout.say(old ? `Updated ${b.who}.` : `Saved ${b.who}.`); note(old ? `Updated ${b.who}.` : `Saved ${b.who}.`, old && JSON.stringify(record(old)) !== JSON.stringify(record(b)) ? old : null); drawSaved(); }
    catch (e) { fail(e?.code === 'quota_exceeded' ? 'Your account is full. Delete a saved chart, then save again.' : 'This chart could not be saved. Check your connection and try again.', 'save'); }
    $('save').disabled = false;
  });
  $('list').addEventListener('click', e => {
    const hit = e.target.closest('button')?.dataset, r = saved.find(r => r.id === (hit?.id || hit?.edit));
    if (!r) return;
    const b = record(r);
    $('err').hidden = true;
    try { show(b, hit.edit); } catch { return note(`${r.who} has birth details that cannot be read.`); }
    openId = r.id; put(b); editing(hit.edit ? r.id : ''); keep(); drawSaved();
    if (!hit.edit) return note(`Showing ${r.who}.`);
    note(`Change the details of ${r.who} above, then press Save changes.`);
    layout.panel(true); $('who').focus({ preventScroll: true });
  });
  $('del').addEventListener('click', async () => {
    const r = saved?.find(r => r.id === openId);
    if (!r || !store) return;
    $('del').disabled = true;
    try { await once(() => store.doc(r.id).delete()); openId = ''; if (editId === r.id) editing(''); note(`Deleted ${r.who}.`, r); drawSaved(); $('undo').focus(); } catch { note(`${r.who} could not be deleted. Try again.`); }
    $('del').disabled = false;
  });
  $('undo').addEventListener('click', async () => {
    const r = undone;
    if (!r || !store) return;
    try { await once(() => store.doc(r.id).set(record(r))); if (openId === r.id) { put(record(r)); show(record(r), true); } if (findSaved(birth)?.id === r.id || (low(birth.who) === low(r.who) && sameBirth(birth, r))) openId = r.id; note(`${r.who} is back.`); drawSaved(); } catch { note(`${r.who} could not be restored. Try again.`, r); }
  });
  $('find').addEventListener('input', drawSaved);
  $('cancel').addEventListener('click', () => { stopEdit(); keep(); });

  // ---- Place search ----
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ALIAS = { bombay: 'mumbai', bangalore: 'bengaluru', calcutta: 'kolkata', madras: 'chennai', poona: 'pune', banaras: 'varanasi', benares: 'varanasi', baroda: 'vadodara', gurgaon: 'gurugram', allahabad: 'prayagraj', trivandrum: 'thiruvananthapuram', cochin: 'kochi', mysore: 'mysuru', mangalore: 'mangaluru', pondicherry: 'puducherry', vizag: 'visakhapatnam' };
  const region = new Intl.DisplayNames(['en'], { type: 'region' });
  const label = c => c[2] === 'IN' ? [c[0], c[1]].filter(Boolean).join(', ') : [c[0], c[1], region.of(c[2])].filter(Boolean).join(', ');
  const loaded = fetch('cities.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(l => { cities = l.map(c => ({ c, k: plain(c[0]) })); })
    .catch(() => { $('place').placeholder = 'City list unavailable, use coordinates'; $('more').open = true; });

  // Turns a text field and a list into a city picker
  function picker(input, box, onType, onPick) {
    const I = $(input), B = $(box);
    let hits = [], active = -1;
    function search() {
      const q = plain(I.value.split(',')[0].trim());
      hits = [];
      if (q.length > 1) {
        const qs = [q, ...Object.keys(ALIAS).filter(a => q.length > 2 && a.startsWith(q)).map(a => ALIAS[a])];
        // Old names can map either way, depending on which one the list uses
        for (const [a, b] of Object.entries(ALIAS)) if (q.length > 2 && b.startsWith(q)) qs.push(a);
        const rank = x => (x.c[2] === 'IN' ? 0 : 1);
        hits = cities.filter(x => qs.some(s => x.k.startsWith(s))).sort((a, b) => rank(a) - rank(b) || (b.k === q) - (a.k === q)).slice(0, 8).map(x => x.c);
      }
      active = hits.length ? 0 : -1; list();
    }
    function list() {
      const none = !hits.length && I.value.trim().length > 1 && cities.length;
      B.innerHTML = none ? '<li aria-disabled="true">No match. Try a larger city nearby.</li>' : hits.map((c, i) => `<li role="option" id="${box}-${i}" data-i="${i}" aria-selected="${i === active}">${esc(label(c))} <small>${c[3].toFixed(2)}, ${c[4].toFixed(2)}</small></li>`).join('');
      const open = hits.length > 0 || !!none;
      B.hidden = !open; I.setAttribute('aria-expanded', open);
      if (active >= 0) { I.setAttribute('aria-activedescendant', `${box}-${active}`); $(`${box}-${active}`).scrollIntoView({ block: 'nearest' }); } else I.removeAttribute('aria-activedescendant');
    }
    const close = () => { hits = []; active = -1; B.hidden = true; I.setAttribute('aria-expanded', false); I.removeAttribute('aria-activedescendant'); };
    let picked = '';
    const choose = i => { const c = hits[i]; I.value = picked = label(c); close(); onPick(c); };
    // The keyboard can send one more input event after a pick, with the text unchanged
    I.addEventListener('input', () => { if (picked && I.value === picked) return; picked = ''; onType(); loaded.then(search); });
    I.addEventListener('keydown', e => {
      if (!hits.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; list(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') close();
    });
    // An iPhone takes focus off the field before the tap reaches the list, so losing focus must not close it.
    // It closes after a click outside, or once another field has focus. Waiting keeps a button below from moving mid-tap.
    const outside = el => !I.parentElement.contains(el);
    document.addEventListener('click', e => { if (e.target.isConnected && outside(e.target)) close(); });
    document.addEventListener('focusin', () => setTimeout(() => { if (outside(document.activeElement) && document.activeElement !== document.body) close(); }, 300));
    B.addEventListener('mousedown', e => e.preventDefault());
    B.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
    // For text typed but not picked: take the city if exactly one has that name, else show the list again
    return () => {
      search();
      const q = plain(I.value.trim()), same = hits.filter(c => plain(c[0]) === q || plain(label(c)) === q);
      if (same.length === 1) choose(hits.indexOf(same[0]));
      return same.length === 1;
    };
  }
  const settle = picker('place', 'places', () => { zone = null; $('lat').value = $('lon').value = ''; }, c => { $('lat').value = c[3]; $('lon').value = c[4]; $('tz').value = ''; zone = c[5]; $('err').hidden = true; keep(); });
  picker('seat', 'seats', () => {}, c => { sit({ name: label(c), lat: c[3], lon: c[4], zone: c[5] }); try { localStorage.setItem(SEAT, JSON.stringify(seat)); } catch {} keep(); });
  $('seat').addEventListener('focus', () => $('seat').select());
  // Put the current place back if the list is left without a pick
  for (const type of ['focusin', 'click']) document.addEventListener(type, e => { if (seat && e.target.isConnected && !$('seat').parentElement.contains(e.target)) $('seat').value = seat.name; });
  // Hand-typed coordinates no longer belong to the chosen city
  for (const id of ['lat', 'lon']) $(id).addEventListener('input', () => { $('place').value = ''; });

  // ---- Chart controls ----
  for (const id of ['kind', 'style', 'from', 'second', 'pace', 'spot', 'wheel', 'sky']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; view[id] = b.dataset.v; if (id === 'kind') view.house = 1; if (id === 'wheel' && typeof wsel === 'number') wsel = null; buttons(); drawWheel(); drawChart(); $(`${id}-${view[id]}`).focus(); keep(); try { localStorage.setItem(LOOK, JSON.stringify({ style: view.style, second: view.second, pace: view.pace, spot: view.spot })); } catch {} });
  // Selecting a planet shows its connections, and selecting it again hides them. Selecting a house does the same and marks the sign.
  const pick = e => {
    const g = e.target.closest('[data-z]'); if (!g) return;
    const id = g.closest('svg').id, back = e.type === 'keydown' ? holdFocus() : () => {};
    if (g.dataset.p) { const p = { name: g.dataset.p, progressed: g.dataset.g === '1' }; sel = isSel(id, p) ? null : { id, name: p.name, prog: p.progressed }; }
    else if (id === 'prashna') { sel = null; asked = +g.dataset.s; }
    else { sel = null; view.house = houses().find(h => h.sign === +g.dataset.s).no; }
    drawChart(); back(); keep();
  };
  $('pdate').addEventListener('change', () => { const v = $('pdate').value; if (v) goTo(v < isoDay(data.ms) ? isoDay(data.ms) : v); });
  $('age').addEventListener('input', () => goTo(isoDay(data.ms + $('age').value / 12 * YEAR)));
  $('jump').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const [id, , , y, m, dd] = JUMPS[b.dataset.i], d = new Date(isoDay(Math.max(readAt(), data.ms)) + 'T00:00Z');
    if (id === 'now') return goTo('');
    // 31 January plus a month is the last day of February
    const dom = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + y * 12 + m);
    d.setUTCDate(Math.min(dom, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()) + dd);
    const to = d.toISOString().slice(0, 10), min = isoDay(data.ms); goTo(to < min ? min : to);
  });
  // A house's trine shows only for the house under the pointer, or the one reached by keyboard. On touch, for the house tapped.
  for (const id of CHARTS) {
    let over = false;
    const svg = $(id), show = g => { if (g) svg.dataset.e = g.dataset.z % 4; else delete svg.dataset.e; };
    svg.addEventListener('pointerover', e => { over = true; show(e.target.closest('[data-z]')); });
    svg.addEventListener('pointerleave', e => {
      // Redrawing a chart also fires this, with the pointer still over it
      if (e.pointerType !== 'touch' && !svg.contains(document.elementFromPoint(e.clientX, e.clientY))) { over = false; show(); }
    });
    svg.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(e.target.closest('[data-z]')); });
    svg.addEventListener('focusout', () => { if (!over) show(); });
    document.addEventListener('pointerdown', e => { if (!svg.contains(e.target)) { over = false; show(); } });
  }
  for (const id of CHARTS) $(id).addEventListener('click', pick);
  for (const id of CHARTS) $(id).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
  $('dasha').addEventListener('toggle', e => { if (e.target.open) fill(e.target); }, true);

  // ---- Start, and carry state over when a new version loads ----
  const hot = null, FIELDS = ['who', 'date', 'time', 'place', 'lat', 'lon', 'tz', 'node'];
  const keep = () => hot?.snapshot?.(() => ({ birth, view, zone, seat, pdate, editId, form: Object.fromEntries(FIELDS.map(i => [i, $(i).value])) }));
  $('form').addEventListener('input', keep);
  function start(s) {
    let b = s?.birth;
    if (!b) try { b = JSON.parse(localStorage.getItem(KEY)); } catch {}
    try { view = { ...view, ...JSON.parse(localStorage.getItem(LOOK)) }; } catch {}
    try { cast(b || SAMPLE); } catch { cast(SAMPLE); }
    put(birth);
    if (s?.pdate) pdate = s.pdate;
    if (s?.view) { view = { ...view, ...s.view }; buttons(); drawChart(); }
    if (s?.form) { for (const i of FIELDS) if (s.form[i] != null) $(i).value = s.form[i]; zone = s.zone; editId = s.editId || ''; }
    let at = s?.seat;
    if (!at) try { at = JSON.parse(localStorage.getItem(SEAT)); } catch {}
    if (at) sit(at);
    else loaded.then(() => {
      if (seat) return;
      const z = Intl.DateTimeFormat().resolvedOptions().timeZone.replace('Calcutta', 'Kolkata').replace('Katmandu', 'Kathmandu'), c = cities.find(x => x.c[5] === z)?.c;
      sit(c ? { name: label(c), lat: c[3], lon: c[4], zone: c[5] } : { name: 'New Delhi, Delhi', lat: 28.6358, lon: 77.2245, zone: 'Asia/Kolkata' }, true);
    });
    keep(); connect();
  }
  if (hot?.ready) hot.ready(start); else start(hot?.data);
}
