// The sky wheel: the ecliptic as seen facing the point where it stands highest. The ascendant is at the left and signs run
// anticlockwise. Distance from the centre is ecliptic latitude, so the stars and figures sit where they are in the sky.
{
  const RAD = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
  const COLORS = { Sun: '#ffc93c', Moon: '#eef0f4', Mars: '#e2603f', Mercury: '#9fc7a0', Jupiter: '#e8b77a', Venus: '#fff3d6', Saturn: '#b9a27a', Rahu: '#8a93a8', Ketu: '#a58a78' };
  const ABBR = ['Ash', 'Bha', 'Kri', 'Roh', 'Mri', 'Ard', 'Pun', 'Pus', 'Asl', 'Mag', 'PPh', 'UPh', 'Has', 'Chi', 'Swa', 'Vis', 'Anu', 'Jye', 'Mul', 'PAs', 'UAs', 'Shr', 'Dha', 'Sha', 'PBh', 'UBh', 'Rev'];
  const TOP = 28; // degrees of latitude shown beyond the ecliptic
  const f = n => n.toFixed(1);

  // sky: from Jyotish.skyAt. by: 'rashi' or 'nakshatra'. sel: a planet name or a segment number. small: phone-sized text.
  window.skyWheel = function (svg, { sky, by, sel, small, names, short }) {
    const nak = by === 'nakshatra', count = nak ? 27 : 12, wide = 360 / count, asc = sky.lagna.lon, bz = sky.zenithLat;
    const R = 318, R1 = small ? 266 : nak ? 230 : 262, E = R1 * 90 / (90 + TOP);
    const at = (lon, r) => { const a = (180 + lon - asc) * RAD; return [r * Math.cos(a), -r * Math.sin(a)]; };
    const pt = (lon, r) => at(lon, r).map(f).join(' '), rad = lat => E * (90 + lat) / 90;

    // Stars and figures in one group, turned so that the ascendant is at the left
    const flat = (l, b) => { const a = (180 + l / 10) * RAD, r = rad(b / 10); return `${f(r * Math.cos(a))} ${f(-r * Math.sin(a))}`; };
    const mags = [[10, 5.2], [20, 4], [30, 2.9], [40, 1.9], [51, 1.2]];
    const stars = mags.map(([m, w], i) => `<path d="${SKY.stars.filter(s => s[2] < m && s[2] >= (i ? mags[i - 1][0] : -99)).map(s => `M${flat(s[0], s[1])}h0`).join('')}" stroke-width="${w * (small ? 1.5 : 1)}" opacity="${[1, .95, .85, .65, .45][i]}"/>`).join('');
    const figures = SKY.lines.map(l => { let d = ''; for (let i = 0; i < l.length; i += 2) d += (i ? 'L' : 'M') + flat(l[i], l[i + 1]); return d; }).join('');

    // The true horizon: every point 90° from the zenith, which stands over the longitude 90° behind the ascendant
    let edge = ''; for (let l = 0; l < 360; l += 1) edge += (l ? 'L' : 'M') + pt(asc + l, rad(Math.atan(-Math.cos((l + 90) * RAD) / Math.tan(bz * RAD)) / RAD));
    const disc = `M${-R1} 0A${R1} ${R1} 0 1 0 ${R1} 0A${R1} ${R1} 0 1 0 ${-R1} 0Z`, ground = edge + 'Z' + (bz < 0 ? disc : '');

    const ring = Array.from({ length: count }, (_, i) => {
      const a = i * wide, b = a + wide, mid = a + wide / 2, turn = mod(180 + mid - asc, 360);
      const shape = `M${pt(a, R1)}L${pt(a, R)}A${R} ${R} 0 0 0 ${pt(b, R)}L${pt(b, R1)}A${R1} ${R1} 0 0 1 ${pt(a, R1)}Z`, inside = sky.planets.filter(p => Math.floor(p.lon / wide) === i).map(p => p.name);
      let text;
      if (nak && !small) {
        const flip = turn > 90 && turn < 270, [x, y] = at(mid, (R + R1) / 2);
        text = `<text transform="translate(${f(x)} ${f(y)}) rotate(${f(-turn + (flip ? 180 : 0))})" dy=".35em">${names[i].replace('Purva ', 'P. ').replace('Uttara ', 'U. ')}</text>`;
      } else {
        // Along the ring, and turned over in the lower half so that it never reads upside down
        const low = turn > 180, [x, y] = at(mid, (R + R1) / 2);
        text = `<text class="big" transform="translate(${f(x)} ${f(y)}) rotate(${f(low ? 270 - turn : 90 - turn)})" dy=".35em">${nak ? ABBR[i] : names[i]}</text>`;
      }
      return `<g class="seg-g${sel === i ? ' on' : ''}" role="button" tabindex="0" data-k="${i}" aria-pressed="${sel === i}" aria-label="${names[i]}${inside.length ? ': ' + inside.join(', ') : ', no planets'}"><path d="${shape}"/>${text}</g>`;
    }).join('');
    // Degree marks: every 5° for rashis, every pada for nakshatras
    const step = nak ? 10 / 3 : 5, per = nak ? 4 : 6;
    const ticks = Array.from({ length: Math.round(360 / step) }, (_, i) => `M${pt(i * step, R1)}L${pt(i * step, R1 - (i % per ? 5 : 11))}`).join('');

    // Labels sit just outside the ecliptic. Close ones are pushed apart evenly, keeping their order.
    const all = [{ ...sky.lagna, asc: true }, ...sky.planets].map(p => ({ ...p, pos: p.lon })).sort((a, b) => a.lon - b.lon), room = (E + R1) / 2 + 1, need = (small ? 57 : 44) / room / RAD;
    for (let n = 0; n < 300; n++) for (let i = 0; i < all.length; i++) {
      const a = all[i], b = all[(i + 1) % all.length], gap = mod(b.pos - a.pos + 180, 360) - 180;
      if (gap < need) { a.pos -= (need - gap) / 2; b.pos += (need - gap) / 2; }
    }
    const k = small ? 1.45 : 1, phase = mod(sky.planets[1].lon - sky.planets[0].lon, 360);
    const body = p => {
      const [x, y] = at(p.lon, E), r = ({ Sun: 10, Moon: 9.5 }[p.name] || 6) * k, c = COLORS[p.name];
      if (p.name === 'Moon') {
        // Lit side towards the Sun, along the ecliptic. The inner edge is half an ellipse.
        const w = Math.cos(phase * RAD) * r, wax = phase < 180, turn = 90 - (180 + p.lon - asc);
        return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn + (wax ? 0 : 180))})"><circle r="${r}" fill="#3a3f4d"/><path fill="${c}" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${f(Math.abs(w))} ${r} 0 0 ${w > 0 ? 0 : 1} 0 ${-r}Z"/></g>`;
      }
      const node = p.name === 'Rahu' || p.name === 'Ketu';
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${node ? `fill="#05070f" stroke="${c}" stroke-width="${2.4 * k}"` : `fill="${c}"`}/>${p.name === 'Saturn' ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${11 * k}" ry="${3.2 * k}" fill="none" stroke="${c}" stroke-width="${1.6 * k}" transform="rotate(-20 ${f(x)} ${f(y)})"/>` : ''}`;
    };
    const marks = all.map(p => {
      const [x, y] = at(p.pos, room), on = sel === p.name, star = p.retro && p.name !== 'Rahu' && p.name !== 'Ketu' ? '*' : '', h = small ? 23 : 18;
      const label = `<rect x="${f(x - (small ? 27 : 21))}" y="${f(y - h)}" width="${small ? 54 : 42}" height="${2 * h}" rx="4"/><text x="${f(x)}" y="${f(y - 2)}"><tspan class="nm">${short[p.name]}${star}</tspan><tspan x="${f(x)}" dy="${small ? 18 : 14}">${(Math.floor(p.deg * 10 + 1e-7) / 10).toFixed(1)}°</tspan></text>`;
      const lead = `<path class="lead" d="M${pt(p.lon, E)}L${pt(p.pos, room - h * .9)}"/>`;
      if (p.asc) return `<g class="asc">${label}</g>`;
      return `<g class="body${on ? ' on' : ''}" role="button" tabindex="0" data-k="${p.name}" aria-pressed="${on}" aria-label="${p.name}">${lead}${label}${body(p)}</g>`;
    }).join('');

    svg.innerHTML = `<defs><clipPath id="skyclip"><circle r="${R1}"/></clipPath><radialGradient id="skyfill"><stop offset="0" stop-color="#0a1024"/><stop offset="1" stop-color="#101a3a"/></radialGradient></defs>
      <circle r="${R1}" fill="url(#skyfill)"/>
      <g clip-path="url(#skyclip)"><g class="stars" transform="rotate(${f(asc)})"><path class="fig" d="${figures}"/>${stars}</g>
        <path class="ground" fill-rule="evenodd" d="${ground}"/><path class="hor" d="${edge}Z"/></g>
      <circle class="ecl" r="${f(E)}"/>${ring}<path class="tick" d="${ticks}"/><circle class="rim" r="${R1}"/><circle class="rim" r="${R}"/>
      <path class="ax" d="M${-R1} 0l12 -7v14Z"/><circle class="ax" cx="${f(-E)}" r="${3.5 * k}"/><text class="side" x="${f(-E + 14)}" y="${small ? 26 : 20}">Rising</text><text class="side" style="text-anchor:end" x="${f(E - 14)}" y="${small ? 26 : 20}">Setting</text>${marks}`;
  };
}
