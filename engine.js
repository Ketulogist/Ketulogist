// Sidereal (Vedic) chart engine. No page code here: chart(input) returns plain data.
// Planet positions come from Astronomy Engine (astronomy.js, MIT licence).
(function (root) {
  const A = typeof module === 'object' && module.exports ? require('./astronomy.js') : root.Astronomy;
  const DAY = 86400000, RAD = Math.PI / 180;
  const mod = (x, n) => ((x % n) + n) % n;

  const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const RASHIS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const SIGN_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
  // Vimshottari order, starting from Ashwini's lord
  const DASHA = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
  const DASHA_YEAR = 365.25;
  const TITHIS = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
  const YOGAS = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
  const KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
  const VARAS = [['Ravivara', 'Sunday'], ['Somavara', 'Monday'], ['Mangalavara', 'Tuesday'], ['Budhavara', 'Wednesday'], ['Guruvara', 'Thursday'], ['Shukravara', 'Friday'], ['Shanivara', 'Saturday']];
  const EXALTED = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
  // Degrees from the Sun within which a planet is combust: [direct, retrograde]
  const COMBUST = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
  const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

  // ---- Sky positions ----
  const centuries = t => t.tt / 36525;
  // Lahiri (Chitrapaksha) ayanamsa, mean value, carried from J2000 by IAU 2006 precession
  const ayanamsa = t => { const T = centuries(t); return 23.857092 + (5028.796195 * T + 1.1054348 * T * T) / 3600; };
  const nutation = t => A.e_tilt(t).dpsi / 3600;
  const toEcl = (v, t) => A.RotateVector(A.Rotation_EQJ_ECT(t), v);

  function tropical(name, t, node) {
    if (name === 'Rahu' && node === 'true') {
      const s = A.GeoMoonState(t), R = A.Rotation_EQJ_ECT(t);
      const r = A.RotateVector(R, new A.Vector(s.x, s.y, s.z, t)), v = A.RotateVector(R, new A.Vector(s.vx, s.vy, s.vz, t));
      return mod(Math.atan2(r.y * v.z - r.z * v.y, -(r.z * v.x - r.x * v.z)) / RAD, 360);
    }
    if (name === 'Rahu') {
      const T = centuries(t);
      return mod(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441 + nutation(t), 360);
    }
    const v = toEcl(A.GeoVector(name, t, true), t);
    return mod(Math.atan2(v.y, v.x) / RAD, 360);
  }
  const sidereal = (name, t, node) => mod(tropical(name, t, node) - ayanamsa(t) - nutation(t), 360);

  function ascendant(t, lat, lon) {
    const ramc = mod(A.SiderealTime(t) * 15 + lon, 360) * RAD, e = A.e_tilt(t).tobl * RAD;
    const x = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(lat * RAD) * Math.sin(e))) / RAD;
    return mod(x - ayanamsa(t) - nutation(t), 360);
  }

  // ---- Chart pieces ----
  function describe(lon) {
    const n = Math.floor(lon / (40 / 3)), sign = Math.floor(lon / 30);
    return {
      lon, sign, deg: lon - sign * 30, nakshatra: n, pada: Math.floor(mod(lon, 40 / 3) / (10 / 3)) + 1,
      nakshatraLord: DASHA[n % 9][0], navamsa: Math.floor(lon / (10 / 3)) % 12
    };
  }

  function dignity(name, sign) {
    if (!(name in EXALTED)) return '';
    if (EXALTED[name] === sign) return 'Exalted';
    if (mod(EXALTED[name] + 6, 12) === sign) return 'Debilitated';
    return SIGN_LORD[sign] === name ? 'Own sign' : '';
  }

  // Nine periods inside [start, start + years], beginning from lord index i
  function periods(i, start, years, birth) {
    let at = start;
    return DASHA.map((_, k) => {
      const j = (i + k) % 9, y = years * DASHA[j][1] / 120, p = { lord: DASHA[j][0], index: j, years: y, start: at, end: at + y * DASHA_YEAR * DAY };
      at = p.end;
      return p;
    }).filter(p => p.end > birth);
  }

  function vimshottari(moon, birth) {
    const i = moon.nakshatra % 9, done = mod(moon.lon, 40 / 3) / (40 / 3);
    return periods(i, birth - done * DASHA[i][1] * DASHA_YEAR * DAY, 120, birth);
  }
  const subPeriods = (p, birth) => periods(p.index, p.start, p.years, birth);

  // Time at which a growing angle f(t) next crosses a multiple of step
  function nextCrossing(f, ms, step) {
    const a0 = f(ms), need = step - mod(a0, step), gone = t => mod(f(t) - a0, 360);
    let lo = ms, hi = ms + 3600000;
    while (gone(hi) < need) { lo = hi; hi += 3600000; }
    while (hi - lo > 500) { const m = (lo + hi) / 2; if (gone(m) < need) lo = m; else hi = m; }
    return hi;
  }

  function panchang(ms, lat, lon, offset) {
    const at = m => A.MakeTime(new Date(m));
    const elong = m => mod(tropical('Moon', at(m)) - tropical('Sun', at(m)), 360);
    const moon = m => sidereal('Moon', at(m));
    const sum = m => mod(sidereal('Moon', at(m)) + sidereal('Sun', at(m)), 360);
    const e = elong(ms), ti = Math.floor(e / 12), k = Math.floor(e / 6);
    const local = ms + offset * 60000, midnight = Math.floor(local / DAY) * DAY - offset * 60000;
    const obs = new A.Observer(lat, lon, 0);
    const rs = dir => { const r = A.SearchRiseSet('Sun', obs, dir, at(midnight), 1); return r ? r.date.getTime() : null; };
    const sunrise = rs(1), sunset = rs(-1);
    // The Vedic weekday runs from sunrise to sunrise
    const day = mod(new Date(local).getUTCDay() - (sunrise && ms < sunrise ? 1 : 0), 7);
    return {
      vara: VARAS[day], paksha: ti < 15 ? 'Shukla' : 'Krishna',
      tithi: ti === 14 ? 'Purnima' : ti === 29 ? 'Amavasya' : TITHIS[ti % 15], tithiEnd: nextCrossing(elong, ms, 12),
      nakshatra: NAKSHATRAS[Math.floor(moon(ms) / (40 / 3))], nakshatraEnd: nextCrossing(moon, ms, 40 / 3),
      yoga: YOGAS[Math.floor(sum(ms) / (40 / 3))], yogaEnd: nextCrossing(sum, ms, 40 / 3),
      karana: k === 0 ? 'Kimstughna' : k > 56 ? ['Shakuni', 'Chatushpada', 'Naga'][k - 57] : KARANAS[(k - 1) % 7], karanaEnd: nextCrossing(elong, ms, 6),
      sunrise, sunset
    };
  }

  // ---- Clock time to UTC ----
  function zoneOffset(ms, zone) { // minutes east of UTC at that instant
    const p = {};
    for (const x of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ms))) p[x.type] = +x.value;
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000;
  }
  // date 'YYYY-MM-DD', time 'HH:MM[:SS]'; zone is an IANA name, or minutes east of UTC
  function toUTC(date, time, zone) {
    const wall = Date.parse(date + 'T' + (time.length === 5 ? time + ':00' : time) + 'Z');
    if (typeof zone === 'number') return { ms: wall - zone * 60000, offset: zone };
    let ms = wall - zoneOffset(wall, zone) * 60000;
    ms = wall - zoneOffset(ms, zone) * 60000;
    return { ms, offset: zoneOffset(ms, zone) };
  }

  // ---- Hora: planetary hours, 12 equal parts of the day and 12 of the night, from local sunrise ----
  const HORA_ORDER = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'], DAY_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  function horas(ms, lat, lon, offset) {
    const obs = new A.Observer(lat, lon, 0);
    const find = (dir, from, days) => { const r = A.SearchRiseSet('Sun', obs, dir, A.MakeTime(new Date(from)), days); return r ? r.date.getTime() : null; };
    const rise = find(1, ms, -1.2), set = rise && find(-1, rise, 1.2), next = set && find(1, set, 1.2);
    if (!next) return null;
    const lord = DAY_LORD[new Date(rise + offset * 60000).getUTCDay()], first = HORA_ORDER.indexOf(lord);
    const list = Array.from({ length: 24 }, (_, i) => {
      const [a, len, k] = i < 12 ? [rise, (set - rise) / 12, i] : [set, (next - set) / 12, i - 12];
      return { lord: HORA_ORDER[(first + i) % 7], start: a + k * len, end: a + (k + 1) * len, night: i > 11 };
    });
    return { rise, set, next, lord, list };
  }

  // Next change of sign, which for a retrograde planet is into the previous sign
  function nextSign(name, ms, node = 'mean') {
    const ketu = name === 'Ketu', at = m => Math.floor(mod(sidereal(ketu ? 'Rahu' : name, A.MakeTime(new Date(m)), node) + (ketu ? 180 : 0), 360) / 30);
    const now = at(ms), step = (name === 'Moon' ? 0.25 : 1) * DAY;
    let hi = ms + step;
    while (at(hi) === now) { hi += step; if (hi - ms > 1500 * DAY) return null; }
    let lo = hi - step;
    while (hi - lo > 1000) { const m = (lo + hi) / 2; if (at(m) === now) lo = m; else hi = m; }
    return { at: hi, sign: at(hi) };
  }

  function chart({ date, time, lat, lon, zone, node }) {
    const { ms, offset } = toUTC(date, time, zone), sky = skyAt(ms, lat, lon, node);
    return { offset, ...sky, dasha: vimshottari(sky.planets[1], ms), panchang: panchang(ms, lat, lon, offset) };
  }

  // Lagna and planets for any instant and place
  function skyAt(ms, lat, lon, node = 'mean') {
    const t = A.MakeTime(new Date(ms));
    const lagna = { name: 'Lagna', ...describe(ascendant(t, lat, lon)) };
    const step = 0.05, t1 = t.AddDays(-step), t2 = t.AddDays(step), sun = sidereal('Sun', t);
    const planets = PLANETS.concat('Rahu').map(name => {
      const p = { name, ...describe(sidereal(name, t, node)) };
      p.speed = (mod(sidereal(name, t2, node) - sidereal(name, t1, node) + 180, 360) - 180) / (2 * step);
      p.retro = name === 'Rahu' || p.speed < 0;
      const gap = Math.abs(mod(p.lon - sun + 180, 360) - 180);
      p.combust = name in COMBUST && gap < COMBUST[name][p.retro ? 1 : 0];
      p.dignity = dignity(name, p.sign);
      return p;
    });
    const rahu = planets[7];
    planets.push({ ...rahu, name: 'Ketu', ...describe(mod(rahu.lon + 180, 360)) });
    for (const p of planets) p.house = mod(p.sign - lagna.sign, 12) + 1;
    // Ecliptic latitude of the zenith, which places the horizon on the sky wheel
    const e = A.e_tilt(t).tobl * RAD, lst = (A.SiderealTime(t) * 15 + lon) * RAD;
    const zenithLat = Math.asin(Math.sin(lat * RAD) * Math.cos(e) - Math.cos(lat * RAD) * Math.sin(e) * Math.sin(lst)) / RAD;
    return { ms, ayanamsa: ayanamsa(t), lagna, planets, zenithLat };
  }

  // ---- BNN progression ----
  // The app owner's 15 rules. Years a planet takes for one period, which is also one round of the zodiac. The nodes go backwards.
  const BNN = { Jupiter: 11.8613, Saturn: 29.4568, Rahu: -6793.5 / DASHA_YEAR, Ketu: -6793.5 / DASHA_YEAR };
  const TURNING = ['Jupiter', 'Saturn', 'Mars', 'Mercury', 'Venus'];
  const EVEN = ['Mercury', 'Venus']; // retrograde together, these two still show it

  // Rule 15: did a retrograde planet at 27 degrees or more come back into this sign from the next one?
  function cameBack(p, birth) {
    if (p.deg < 27) return false;
    const at = d => sidereal(p.name, A.MakeTime(new Date(birth - d * DAY)));
    for (let d = 1, last = p.lon; d < 200; d++) {
      const lon = at(d);
      if (Math.floor(lon / 30) !== p.sign) return true;
      if (mod(lon - last + 180, 360) < 180) return false; // still moving forward then, so it turned inside this sign
      last = lon;
    }
    return false;
  }

  // Does a planet retrograde at birth act as one? Rules 11 to 15. Returns why not, or '' when it does
  function cancelled(p, planets, birth) {
    for (const n of ['Rahu', 'Ketu']) {
      const gap = mod(p.sign - planets.find(q => q.name === n).sign, 12);
      if (gap === 0) return `it is with ${n}`;
      if (gap === 1) return `${n} is in the sign behind it`;
    }
    const other = planets.find(q => q !== p && q.retro && TURNING.includes(q.name) && [0, 1, 11].includes(mod(q.sign - p.sign, 12)) && !(EVEN.includes(p.name) && EVEN.includes(q.name)));
    if (other) return `${other.name}, also retrograde, is in ${other.sign === p.sign ? 'the same' : 'the next or previous'} sign`;
    return cameBack(p, birth) ? `it has just come back into ${SIGNS[p.sign]}` : '';
  }

  // Two planets in each other's signs exchange: both work from their own signs from Saturn's first change of period
  // until its second, then go back to their birth signs. This timing is the app owner's, since the 15 rules only mention it.
  const partner = (p, planets) => planets.find(q => q !== p && SIGN_LORD[p.sign] === q.name && SIGN_LORD[q.sign] === p.name);

  // Signs counted from the birth sign, period by period. The last one listed goes on: by one sign a period for
  // Jupiter and Saturn, and unchanged for the others, whose periods are Saturn's. own is the distance to a planet's
  // own sign when it is in exchange. Jupiter has shorter periods than Saturn, so progress() handles its exchange.
  function path(p, turns, withJupiter, own) {
    const kind = p.sign % 3, last = p.name !== 'Saturn' && kind === 2 ? 0 : 1; // 0 movable, 1 fixed, 2 common
    if (p.name === 'Jupiter') return turns ? [0, -1, 1] : [0]; // rules 2 and 8
    if (p.name === 'Sun' || p.name === 'Moon') return [0, own, 0]; // rule 6, apart from an exchange
    if (own) return [turns && !withJupiter ? -1 : 0, own, 0, ...(p.name === 'Saturn' ? [1] : [])];
    if (turns) return [...(withJupiter ? [0, -1] : [-1, 0]), last]; // rules 9 and 10
    return p.name === 'Saturn' ? [0] : [[0, 1], [0, 0, 1], [0]][kind]; // rules 3 and 7
  }

  // Where each planet works from at the time ms. The Sun and Moon stay at their birth position, so they are listed only during an exchange.
  // sign, from, to: the sign of its period and when that runs; to is null for a planet that has made its last move.
  // deg: how far a slow planet is through its period, as degrees of the sign. It starts at the birth degree, and the nodes count down.
  // round: only for the four slow planets, the even movement through all signs from the exact birth degree.
  function progress(planets, birth, ms) {
    const YEAR = DASHA_YEAR * DAY, by = n => planets.find(p => p.name === n), at = s => ({
      together: planets.filter(q => q.sign === s).map(q => q.name),
      trine: planets.filter(q => q.sign !== s && mod(q.sign - s, 4) === 0).map(q => q.name)
    });
    // The first period is cut short by the part of the sign already covered at birth (rules 4 and 5)
    const start = (name, k) => { const P = BNN[name], left = P > 0 ? 1 - by(name).deg / 30 : by(name).deg / 30; return k < 1 ? birth : birth + (left + k - 1) * Math.abs(P) * YEAR; };
    const swap = start('Saturn', 1), back = start('Saturn', 2); // when an exchange begins and ends
    return ['Jupiter', 'Saturn', 'Rahu', 'Ketu', 'Mars', 'Mercury', 'Venus', 'Sun', 'Moon'].map(name => {
      const me = by(name), slow = name in BNN, clock = slow ? name : 'Saturn', node = BNN[name] < 0, other = partner(me, planets);
      if ((name === 'Sun' || name === 'Moon') && !(other && ms >= swap && ms < back)) return null;
      const why = !node && me.retro ? cancelled(me, planets, birth) : '', turns = !node && me.retro && !why;
      const withJupiter = [0, 4, 6, 8].includes(mod(by('Jupiter').sign - me.sign, 12)), own = other ? other.sign - me.sign : 0;
      const steps = node ? [] : path(me, turns, withJupiter, own), end = steps.length - 1;
      const signAt = i => mod(me.sign + (node ? -i : i <= end ? steps[i] : steps[end] + (slow ? i - end : 0)), 12);
      // Every stay in a sign, from birth to two periods past ms. Stays in the same sign one after the other are one stay.
      let stays = [];
      for (let k = 0; slow ? k < 2 || start(clock, k - 2) <= Math.max(ms, back) : k <= end; k++) stays.push({ from: start(clock, k), sign: signAt(k) });
      if (name === 'Jupiter' && other) {
        // It starts again from its own sign when the exchange begins, still changing sign at its own dates.
        // When the exchange ends, it is where it would have been without one.
        const usual = t => stays.filter(s => s.from <= t).pop().sign;
        stays = [...stays.filter(s => s.from < swap), { from: swap, sign: other.sign }, ...stays.filter(s => s.from > swap && s.from < back).map((s, i) => ({ from: s.from, sign: mod(other.sign + i + 1, 12) })),
          { from: back, sign: usual(back) }, ...stays.filter(s => s.from > back)];
      }
      stays = stays.filter((s, i) => !i || s.sign !== stays[i - 1].sign);
      const i = stays.findLastIndex(s => s.from <= ms), p = { name, retro: me.retro, turns, why, withJupiter, sign: stays[i].sign, from: stays[i].from };
      p.to = stays[i + 1]?.from ?? null;
      p.next = stays[i + 1]?.sign ?? null;
      p.exchange = other ? { with: other.name, sign: other.sign, from: swap, until: back } : null;
      Object.assign(p, at(p.sign));
      if (slow) {
        p.deg = mod(me.deg + 30 * (ms - birth) / (BNN[name] * YEAR), 30);
        const rate = 360 / BNN[name], lon = mod(me.lon + rate * (ms - birth) / YEAR, 360), r = p.round = describe(lon);
        const until = to => ms + mod(rate > 0 ? to - lon : lon - to, 360) / Math.abs(rate) * YEAR;
        r.turn = { at: until(rate > 0 ? (r.sign + 1) * 30 : r.sign * 30), sign: mod(r.sign + Math.sign(rate), 12) };
        r.meets = planets.filter(q => q.name !== name).map(q => ({ name: q.name, at: until(q.lon) })).sort((x, y) => x.at - y.at)[0];
        Object.assign(r, at(r.sign));
      }
      return p;
    }).filter(Boolean);
  }

  const api = { chart, progress, skyAt, horas, nextSign, subPeriods, toUTC, zoneOffset, SIGNS, RASHIS, SIGN_LORD, NAKSHATRAS, NAKSHATRA_LORD: n => DASHA[n % 9][0] };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Jyotish = api;
})(typeof self !== 'undefined' ? self : this);
