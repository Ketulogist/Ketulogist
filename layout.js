// The four sections, the details beside the chart, and the panel with birth details and saved charts
{
  const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q), PAGES = ['kundli', 'sky', 'numbers', 'prashna'];
  let page = 'kundli', sub = 'planets', last = '';
  // The address ends in #page-sky and so on. A plain #sky would make the browser jump to the element with that id
  const at = () => location.hash.replace('#page-', ''), open = p => { if (at() === p) go(p); else location.hash = 'page-' + p; };
  function go(p, top = true) {
    page = PAGES.includes(p) ? p : 'kundli';
    for (const s of all('[data-page]')) s.hidden = s.dataset.page !== page;
    for (const b of all('[data-go]')) b.toggleAttribute('aria-current', b.dataset.go === page);
    if (top) scrollTo(0, 0);
  }
  function part(s) {
    sub = s;
    for (const d of all('[data-part]')) d.hidden = d.dataset.part !== s;
    for (const b of all('[data-sub]')) b.setAttribute('aria-pressed', b.dataset.sub === s);
  }
  function panel(open, focus) {
    if (!open && $('panel').hidden) return;
    document.querySelector('main[data-main]').inert = open;
    $('panel').hidden = !open; document.body.classList.toggle('open', open);
    if (open) { $('panel').scrollTop = 0; $(focus || 'shut').focus({ preventScroll: true }); }
  }
  $('nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; panel(false); open(b.dataset.go); });
  addEventListener('hashchange', () => { panel(false); go(at()); });
  $('subs').addEventListener('click', e => { const b = e.target.closest('[data-sub]'); if (b) part(b.dataset.sub); });
  $('opennew').addEventListener('click', () => panel(true, 'who'));
  $('opencharts').addEventListener('click', () => { panel(true); $('sh').scrollIntoView({ block: 'start' }); });
  $('shut').addEventListener('click', () => { panel(false); $('opennew').focus(); });
  // Escape closes an open list of cities first, then the panel
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('panel').hidden && e.target.getAttribute('aria-expanded') !== 'true') { panel(false); $('opennew').focus(); } }, true);
  // The dimmed page behind the panel belongs to the body
  document.addEventListener('click', e => { if (e.target === document.body) panel(false); });
  let timer;
  window.layout = {
    panel,
    // A short confirmation, since the panel with its own message has closed
    say(text) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(timer); timer = setTimeout(() => { $('toast').hidden = true; }, 4000); },
    // A chart was made or opened
    opened() { panel(false); if (page === 'sky' || page === 'prashna') open('kundli'); scrollTo(0, 0); },
    // The chart switch: the matching table opens in the details
    mode(m, names) {
      if (m === last) return;
      $('sub-move').textContent = names[m];
      if (last) part('move');
      last = m;
    }
  };
  part(sub); go(at(), false);
}
