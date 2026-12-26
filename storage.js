// Saved charts for the website version. They are kept in this browser only and never sent anywhere.
{
  const KEY = 'ketulogist-charts', PARTS = ['who', 'date', 'time', 'place', 'lat', 'lon', 'zone', 'tz', 'node'], watchers = [];
  const all = () => JSON.parse(localStorage.getItem(KEY) || '{}');
  const snap = () => ({ docs: Object.entries(all()).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } });
  const tell = () => watchers.forEach(([ok, bad]) => { try { ok(snap()); } catch (e) { bad(e); } });
  const put = o => {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { throw Object.assign(new Error('not saved'), { code: e.name === 'QuotaExceededError' ? 'quota_exceeded' : 'blocked' }); }
    // Ask the browser not to clear this site's data when space runs low
    navigator.storage?.persist?.().catch(() => {});
    tell();
  };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  window.chartStore = {
    // Throws when the browser blocks storage or the saved data cannot be read, so that nothing is overwritten
    open() { all(); localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); return this; },
    onSnapshot(ok, bad) { watchers.push([ok, bad]); tell(); },
    doc: (id = newId()) => ({ id, set: async d => put({ ...all(), [id]: d }), delete: async () => { const o = all(); delete o[id]; put(o); } })
  };
  // Another tab of this site changed the charts
  addEventListener('storage', e => { if (e.key === KEY) tell(); });

  // ---- Backup file ----
  const $ = id => document.getElementById(id), say = t => { $('bsay').textContent = t; };
  const good = r => r && typeof r === 'object' && typeof r.who === 'string' && r.who.trim() && /^\d{4}-\d\d-\d\d$/.test(r.date) && /^\d\d:\d\d(:\d\d)?$/.test(r.time) && typeof r.place === 'string' && Number.isFinite(r.lat) && Math.abs(r.lat) <= 66 && Number.isFinite(r.lon) && Math.abs(r.lon) <= 180 && (typeof r.zone === 'string' || Number.isFinite(r.zone)) && ['mean', 'true'].includes(r.node);
  const part = r => Object.fromEntries(PARTS.map(k => [k, r[k] ?? '']));
  $('backup').addEventListener('click', () => {
    let charts; try { charts = Object.values(all()); } catch { return say('Your saved charts cannot be read.'); }
    if (!charts.length) return say('There are no saved charts to back up yet.');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'Ketulogist', charts }, null, 1)], { type: 'application/json' }));
    a.href = url; a.download = `ketulogist-charts-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    say(`Backup made with ${charts.length} ${charts.length === 1 ? 'chart' : 'charts'}. It holds birth details, so keep the file private.`);
  });
  $('restore').addEventListener('click', () => $('bfile').click());
  $('bfile').addEventListener('change', async () => {
    const f = $('bfile').files[0]; $('bfile').value = '';
    if (!f) return;
    let list; try { list = JSON.parse(await f.text()).charts; if (!Array.isArray(list)) throw 0; } catch { return say('That file is not a Ketulogist backup.'); }
    try {
      const o = all(), have = new Set(Object.values(o).map(r => JSON.stringify(part(r)))), ok = list.filter(good).map(part); let n = 0;
      for (const r of ok) { const k = JSON.stringify(r); if (!have.has(k)) { have.add(k); o[newId()] = r; n++; } }
      if (n) put(o);
      say(`${n} ${n === 1 ? 'chart' : 'charts'} added.${ok.length - n ? ` ${ok.length - n} already here.` : ''}${list.length - ok.length ? ` ${list.length - ok.length} could not be read.` : ''}`);
    } catch (e) { say(e?.code === 'quota_exceeded' ? 'There is not enough space in this browser for these charts.' : 'The charts could not be added.'); }
  });
}
