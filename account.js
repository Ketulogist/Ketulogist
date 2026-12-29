// Client accounts for the website: Google sign-in, and saved charts kept in the client's account (Supabase).
// The app itself (app.js) is loaded only after sign-in. The key below is the public one; the database's own rules keep each client's charts apart.
{
  const URL_ = 'https://nccxcsvtkoponqlhstoh.supabase.co', PUBLIC_KEY = 'sb_publishable__3RlTGELmIJs45g8IK4xzw_oRqFUcXi';
  const OLD = 'ketulogist-charts', OWNER = 'ketulogist-owner', LAST = 'janma-patrika-last', PARTS = ['who', 'date', 'time', 'place', 'lat', 'lon', 'zone', 'tz', 'node'];
  const $ = id => document.getElementById(id), charts = n => `${n} ${n === 1 ? 'chart' : 'charts'}`;
  const sb = supabase.createClient(URL_, PUBLIC_KEY, { auth: { flowType: 'pkce' } });
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, drop = k => { try { localStorage.removeItem(k); } catch {} };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const part = r => Object.fromEntries(PARTS.map(k => [k, r[k] ?? '']));
  const keyOf = r => JSON.stringify(part(r));
  const good = r => r && typeof r === 'object' && typeof r.who === 'string' && r.who.trim() && /^\d{4}-\d\d-\d\d$/.test(r.date) && /^\d\d:\d\d(:\d\d)?$/.test(r.time) && typeof r.place === 'string' && Number.isFinite(r.lat) && Math.abs(r.lat) <= 66 && Number.isFinite(r.lon) && Math.abs(r.lon) <= 180 && (typeof r.zone === 'string' || Number.isFinite(r.zone)) && ['mean', 'true'].includes(r.node);
  let user = null, rows = new Map(), loadedAt = 0, turn = 0;
  const watchers = [];

  // ---- Charts in the account ----
  const bad = e => Object.assign(new Error('not saved'), { code: /chart limit/.test(e.message) ? 'quota_exceeded' : !e.code ? 'unavailable' : e.code });
  const run = async q => { const { data, error } = await q; if (error) throw bad(error); return data; };
  const tell = () => watchers.forEach(w => w({ docs: [...rows].map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } }));
  async function load() {
    const mine = ++turn, all = new Map(), STEP = 500;
    for (let from = 0; ; from += STEP) {
      const page = await run(sb.from('charts').select('id,birth').order('id').range(from, from + STEP - 1));
      for (const r of page) all.set(r.id, r.birth);
      if (page.length < STEP) break;
    }
    // A save or a newer load that happened meanwhile wins
    if (mine === turn) { rows = all; loadedAt = Date.now(); tell(); }
  }
  async function add(list) {
    const have = new Set([...rows.values()].map(keyOf)), fresh = [];
    for (const r of list) { const k = keyOf(r); if (!have.has(k)) { have.add(k); fresh.push({ id: newId(), birth: part(r) }); } }
    for (let i = 0; i < fresh.length; i += 200) {
      const some = fresh.slice(i, i + 200);
      await run(sb.from('charts').insert(some));
      turn++; for (const r of some) rows.set(r.id, r.birth);
      tell();
    }
    return fresh.length;
  }
  window.chartStore = {
    onSnapshot(ok, fail) { watchers.push(ok); load().catch(() => load()).catch(fail); },
    doc: (id = newId()) => ({
      id,
      async set(d) { await run(sb.from('charts').upsert({ id, birth: d })); turn++; rows.set(id, d); tell(); },
      async delete() { await run(sb.from('charts').delete().eq('id', id)); turn++; rows.delete(id); tell(); }
    })
  };
  // Pick up changes made on the client's other devices when they come back to this page
  document.addEventListener('visibilitychange', () => { if (!document.hidden && loadedAt && Date.now() - loadedAt > 20000) load().catch(() => {}); });

  // ---- Backup file ----
  const say = t => { $('bsay').textContent = t; };
  $('backup').addEventListener('click', () => {
    if (!loadedAt) return say('Your saved charts have not loaded yet.');
    if (!rows.size) return say('There are no saved charts to back up yet.');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'Ketulogist', charts: [...rows.values()] }, null, 1)], { type: 'application/json' }));
    a.href = url; a.download = `ketulogist-charts-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    say(`Backup made with ${charts(rows.size)}. It holds birth details, so keep the file private.`);
  });
  $('restore').addEventListener('click', () => $('bfile').click());
  $('bfile').addEventListener('change', async () => {
    const f = $('bfile').files[0]; $('bfile').value = '';
    if (!f) return;
    let list; try { list = JSON.parse(await f.text()).charts; if (!Array.isArray(list)) throw 0; } catch { return say('That file is not a Ketulogist backup.'); }
    if (!loadedAt) return say('Your saved charts have not loaded yet. Try again in a moment.');
    const ok = list.filter(good), lost = list.length - ok.length;
    try { const n = await add(ok); say(`${charts(n)} added.${ok.length - n ? ` ${ok.length - n} already here.` : ''}${lost ? ` ${lost} could not be read.` : ''}`); }
    catch (e) { say(e.code === 'quota_exceeded' ? 'Your account is full, so not every chart was added.' : 'Not every chart could be added. Check your connection and add the file again.'); }
  });

  // ---- Charts saved in this browser before there were accounts. They may be someone else's, so ask first. ----
  const left = () => { try { return Object.values(JSON.parse(get(OLD) || '{}')).filter(good); } catch { return []; } };
  function offer() {
    const list = left();
    if (!list.length || get(OLD + '-no') === user.id) return;
    $('oldsay').textContent = `This browser has ${charts(list.length)} saved from before sign-in was added. Add ${list.length === 1 ? 'it' : 'them'} to your account?`;
    $('old').hidden = false;
  }
  $('oldyes').addEventListener('click', async () => {
    if (!loadedAt) return;
    const list = left(); $('oldyes').disabled = $('oldno').disabled = true;
    // Removed from the browser only once the account has them
    try { await add(list); drop(OLD); $('oldsay').textContent = `${charts(list.length)} moved to your account.`; $('oldyes').hidden = $('oldno').hidden = true; }
    catch (e) { $('oldsay').textContent = e.code === 'quota_exceeded' ? 'Your account is full, so the charts were left in this browser.' : 'The charts could not be added, so they are still in this browser. Check your connection and try again.'; }
    $('oldyes').disabled = $('oldno').disabled = false;
  });
  $('oldno').addEventListener('click', () => { try { localStorage.setItem(OLD + '-no', user.id); } catch {} $('old').hidden = true; });

  // ---- Signing in and out ----
  const gate = t => { if ($('gate').hidden && document.documentElement.dataset.look === 'sky') livingSky.guess(); $('gate').hidden = false; $('gsay').textContent = t || ''; $('google').disabled = false; };
  $('google').addEventListener('click', async () => {
    $('google').disabled = true; $('gsay').textContent = '';
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    if (error) gate('Sign-in could not start. Check your connection and try again.');
  });
  // Coming back with the browser's Back button can restore the page with the button still off
  addEventListener('pageshow', () => { if ($('google')) $('google').disabled = false; });
  $('out').addEventListener('click', async () => {
    $('out').disabled = true;
    // Only this device. The last chart goes too, so the next person here does not see it.
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    drop(LAST); drop(OWNER); location.reload();
  });

  (async () => {
    const q = new URLSearchParams(location.search), refused = q.get('error');
    const { data, error } = await sb.auth.getSession().catch(error => ({ data: {}, error }));
    if (location.search) history.replaceState(null, '', location.pathname);
    user = data?.session?.user;
    if (!user) return gate(refused === 'access_denied' ? 'Sign-in was cancelled.' : refused || q.has('code') ? 'Sign-in did not finish. Please try again.' : error ? 'Your sign-in could not be checked. Check your connection and reload the page.' : '');
    // Signed out, or signed in as someone else, in this or another tab
    sb.auth.onAuthStateChange((event, s) => { if (event === 'SIGNED_OUT' || (s && s.user.id !== user.id)) { drop(LAST); location.reload(); } });
    if (get(OWNER) !== user.id) { if (get(OWNER)) drop(LAST); try { localStorage.setItem(OWNER, user.id); } catch {} }
    $('me').textContent = user.email || 'your Google account';
    $('gate').remove(); $('app').hidden = false;
    offer();
    const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s);
  })();
}
