// Living sky: the real sky over the astrologer's place, drawn from east to west, with a slider for the time of day.
// It stands above the kundli and, on the website, on the sign-in page.
{
  const $ = id => document.getElementById(id), root = document.documentElement, RAD = Math.PI / 180, A = window.Astronomy, J = window.Jyotish;
  let seat = null, mins = null; // mins: the minute of the day chosen with the slider, or null for now
  const deg1 = d => (Math.floor(d * 10 + 1e-7) / 10).toFixed(1) + '°', at = ms => new Date(ms + J.zoneOffset(ms, seat.zone) * 60000).toISOString().slice(11, 16);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), city = () => esc(seat.name.split(',')[0]);
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');

  // Sun's altitude, then sky colors from the top to the horizon, and the ground
  const DAY = [[-18, '#040a1c', '#0a1938', '#1b325f', '#02050d'], [-7, '#101d4a', '#3f3f7d', '#c9705f', '#0c0a1a'], [0, '#28508f', '#b98591', '#ffb15e', '#1a1426'], [9, '#1d6ab8', '#6fb0e0', '#ffe2ae', '#0f2a44'], [30, '#0f5cb0', '#3e92dd', '#b5def6', '#0b2f52']];
  const shade = alt => { const i = Math.max(1, DAY.findIndex(s => s[0] >= alt)), b = alt >= 30 ? DAY[4] : DAY[i], a = alt >= 30 ? DAY[4] : DAY[i - 1], t = a === b ? 0 : Math.max(0, (alt - a[0]) / (b[0] - a[0])); return [1, 2, 3, 4].map(k => mix(a[k], b[k], t)); };
  // Tropical ecliptic place to [east, up, south]
  function finder(ms) {
    const t = A.MakeTime(new Date(ms)), e = A.e_tilt(t).tobl * RAD, lst = (A.SiderealTime(t) * 15 + seat.lon) * RAD, la = seat.lat * RAD;
    return (l, b) => {
      l *= RAD; b *= RAD;
      const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l) * Math.cos(e) - Math.sin(b) * Math.sin(e), z = Math.cos(b) * Math.sin(l) * Math.sin(e) + Math.sin(b) * Math.cos(e);
      const m = x * Math.cos(lst) + y * Math.sin(lst), east = y * Math.cos(lst) - x * Math.sin(lst);
      const a = Math.asin(Math.max(-1, Math.min(1, m * Math.cos(la) + z * Math.sin(la)))) / RAD, e90 = Math.asin(Math.max(-1, Math.min(1, east))) / RAD, room = Math.max(.01, 90 - a);
      // Higher places are spread out sideways, so that the sky fills the picture. The last value: whether it is in the southern half
      return [a > 0 ? 90 * e90 / room * (room / 90) ** .2 : e90, a, m * Math.sin(la) - z * Math.cos(la) > 0];
    };
  }
  // A line of hills with a temple tower and the ramp of a stone sundial
  const land = (w, y, h) => { const s = Math.min(1, w / 1000), px = w * .74, q = w * .2; let d = `M0 ${y}`; for (let x = 0; x <= w + 20; x += 20) d += `L${x} ${(y - 9 * s - 8 * s * Math.sin(x / 130) - 5 * s * Math.sin(x / 47 + 1)).toFixed(1)}`;
    const T = (x, k) => `M${x - 30 * k} ${y + 4}V${y - 26 * k}C${x - 26 * k} ${y - 70 * k} ${x - 12 * k} ${y - 96 * k} ${x - 5 * k} ${y - 106 * k}h${10 * k}C${x + 12 * k} ${y - 96 * k} ${x + 26 * k} ${y - 70 * k} ${x + 30 * k} ${y - 26 * k}V${y + 4}ZM${x - 1.2 * k} ${y - 100 * k}h${2.4 * k}v${-26 * k}h${-2.4 * k}Z`;
    return `${d}V${y + h}H0Z${T(px, s)}${T(px + 52 * s, .58 * s)}${T(px - 52 * s, .58 * s)}M${q - 80 * s} ${y + 4}L${q + 50 * s} ${y - 82 * s}h${9 * s}V${y + 4}Z`; };
  function panorama(box) {
    const w = box.clientWidth, h = box.clientHeight, tall = box.id === 'gatesky'; if (!w || !h) return;
    const ms = when(), sky = J.skyAt(ms, seat.lat, seat.lon, 'mean'), find = finder(ms), small = w < 620;
    // Sidereal to tropical: the shift is the same for everything at one moment
    const sunT = A.SunPosition(new Date(ms)).elon, add = sunT - sky.planets[0].lon;
    const base = h - (tall ? 26 : 40), top = tall ? 86 : small ? 64 : 84, X = e => w / 2 - e / 90 * (w / 2 - (small ? 26 : 60)), Y = a => base - a / 90 * (base - top);
    const alt = find(sunT, 0)[1], [c1, c2, c3, c4] = shade(alt), dark = Math.max(0, Math.min(1, (-alt - 3) / 9));
    let stars = '', figs = '';
    if (dark) {
      const g = [[10, 3.2], [20, 2.5], [30, 1.8], [40, 1.2], [51, .8]], d = g.map(() => '');
      for (const s of SKY.stars) { const [e, a, south] = find(s[0] / 10 + add, s[1] / 10); if (a > 0 && south) d[g.findIndex(k => s[2] < k[0])] += `M${X(e).toFixed(1)} ${Y(a).toFixed(1)}h0`; }
      stars = d.map((p, i) => `<path d="${p}" stroke-width="${g[i][1]}"/>`).join('');
      for (const l of SKY.lines) { let on = false; for (let i = 0; i < l.length; i += 2) { const [e, a, south] = find(l[i] / 10 + add, l[i + 1] / 10); if (a > 0 && south) { figs += (on ? 'L' : 'M') + X(e).toFixed(1) + ' ' + Y(a).toFixed(1); on = true; } else on = false; } }
    }
    let way = ''; for (let l = 0, on = false; l <= 360; l += 3) { const [e, a] = find(l, 0); if (a > -1) { way += (on ? 'L' : 'M') + X(e).toFixed(1) + ' ' + Y(a).toFixed(1); on = true; } else on = false; }
    const up = [], down = [];
    for (const p of sky.planets) { const [e, a] = find(p.lon + add, 0); (a > 0 ? up : down).push({ ...p, x: X(e), y: Y(a), r: { Sun: small ? 15 : 22, Moon: small ? 11 : 15 }[p.name] || (small ? 5 : 7) }); }
    const used = up.map(p => [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]), fs = small ? 13 : 16;
    const phase = ((sky.planets[1].lon - sky.planets[0].lon) % 360 + 360) % 360;
    const marks = up.map(p => {
      const text = `${p.name} ${deg1(p.deg)}`, lw = text.length * fs * .5, spots = [];
      for (const k of [0, 1, 2, 3]) spots.push([p.x + p.r + 8, p.y + 5 + k * 19, 0], [p.x - p.r - 8 - lw, p.y + 5 + k * 19, 0], [p.x + p.r + 8, p.y + 5 - k * 19, 0], [p.x - p.r - 8 - lw, p.y + 5 - k * 19, 0]);
      const free = spots.find(([x, y]) => x > 4 && x + lw < w - 4 && y < base - 22 && !used.some(u => x < u[2] + 3 && x + lw > u[0] - 3 && y - fs + 2 < u[3] && y + 4 > u[1])) || spots[0];
      used.push([free[0], free[1] - fs + 2, free[0] + lw, free[1] + 4]);
      const c = { Sun: '#fff2c4', Moon: '#f4f5f8', Mars: '#ff8a66', Mercury: '#b8efc6', Jupiter: '#ffd89a', Venus: '#fff', Saturn: '#e0c791', Rahu: 'none', Ketu: 'none' }[p.name], k = Math.cos(phase * RAD) * p.r, wax = phase < 180;
      const disc = p.name === 'Moon' ? `<g transform="translate(${p.x} ${p.y}) rotate(${wax ? 0 : 180})"><circle r="${p.r}" fill="${mix(c1, '#ffffff', .22)}"/><path fill="${c}" d="M0 ${-p.r}A${p.r} ${p.r} 0 0 1 0 ${p.r}A${Math.abs(k)} ${p.r} 0 0 ${k > 0 ? 0 : 1} 0 ${-p.r}Z"/></g>`
        : `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${c}"${c === 'none' ? ' stroke="#fff" stroke-width="2"' : ''}/>${p.name === 'Saturn' ? `<ellipse cx="${p.x}" cy="${p.y}" rx="${p.r * 1.9}" ry="${p.r * .55}" fill="none" stroke="${c}" stroke-width="2" transform="rotate(-18 ${p.x} ${p.y})"/>` : ''}`;
      return `${disc}<text x="${free[0]}" y="${free[1]}" font-size="${fs}">${text}</text>`;
    }).join('');
    const id = box.id;
    box.querySelector('svg')?.remove();
    box.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="The sky over ${city()} at ${at(ms)}. Above the horizon: ${up.map(p => p.name).join(', ')}."><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient><radialGradient id="${id}glow"><stop stop-color="#fff3cf" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98f" stop-opacity="0"/></radialGradient></defs>
      <rect width="${w}" height="${base + 4}" fill="url(#${id}g)"/><g opacity="${dark}" fill="none" stroke="#fff" stroke-linecap="round"><path d="${figs}" stroke-width="1" opacity=".22"/>${stars}</g><path d="${way}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="2 6"/>${up.filter(p => p.name === 'Sun').map(p => `<circle cx="${p.x}" cy="${p.y}" r="${p.r * 7}" fill="url(#${id}glow)"/>`).join('')}<path d="${land(w, base, h - base + 2)}" fill="${c4}"/><g class="lab" style="stroke:${mix(c1, c2, .6)}">${marks}</g><g class="dirs">${[['East', 26, 'start'], ['South', w / 2, 'middle'], ['West', w - 26, 'end']].map(([t, x, n]) => `<text x="${x}" y="${h - 9}" text-anchor="${n}">${t}</text>`).join('')}</g></svg>`);
    return { alt, ground: c4, down };
  }
  const when = () => { const now = Date.now(); if (mins == null) return now; const off = J.zoneOffset(now, seat.zone) * 60000, d = Math.floor((now + off) / 864e5) * 864e5; return d + mins * 60000 - off; };

  function draw() {
    if (!seat) return;
    for (const box of [$('gatesky'), $('hero')]) {
      const s = box && panorama(box); if (!s) continue;
      const under = box.nextElementSibling;
      root.style.setProperty('--ground', s.ground);
      // Light colors by day and dark ones by night follow the real time, not the slider
      if (mins == null) { root.dataset.phase = s.alt > 6 ? 'day' : s.alt > -8 ? 'dusk' : 'night'; window.themeBar?.(); }
      const now = when(), scrub = under.querySelector('input[type=range]');
      under.querySelector('.at').textContent = at(now); under.querySelector('.in').textContent = 'in ' + seat.name.split(',')[0];
      under.querySelector('.low').textContent = `Below the horizon: ${s.down.map(p => p.name).join(', ') || 'none'}`;
      if (mins == null) scrub.value = Math.floor((now / 60000 + J.zoneOffset(now, seat.zone)) % 1440);
      scrub.setAttribute('aria-valuetext', at(now));
      under.querySelector('.now').setAttribute('aria-pressed', mins == null);
    }
  }
  document.addEventListener('input', e => { if (e.target.closest('.scrub')) { mins = +e.target.value; draw(); } });
  document.addEventListener('click', e => { if (e.target.closest('.now')) { mins = null; draw(); } });
  // Also draws when a hidden section with a sky in it opens
  const sizes = new ResizeObserver(draw);
  for (const id of ['gatesky', 'hero']) if ($(id)) sizes.observe($(id));
  window.livingSky = {
    sit(s) { seat = s; draw(); },
    // Before sign-in the app is not running yet: use the place remembered in this browser, else the first city of the device's time zone
    async guess() {
      let s = null; try { s = JSON.parse(localStorage.getItem('janma-patrika-seat')); } catch {}
      if (!s) {
        const z = Intl.DateTimeFormat().resolvedOptions().timeZone.replace('Calcutta', 'Kolkata').replace('Katmandu', 'Kathmandu');
        const c = await fetch('cities.json').then(r => r.json()).then(l => l.find(c => c[5] === z)).catch(() => null);
        s = c ? { name: c[0], lat: c[3], lon: c[4], zone: c[5] } : { name: 'New Delhi', lat: 28.6358, lon: 77.2245, zone: 'Asia/Kolkata' };
      }
      if (!seat) this.sit(s);
      setInterval(() => { if ($('gatesky')) draw(); }, 60000);
    }
  };
}
