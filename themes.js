// Color themes. Loaded in the head, so that the page is drawn in the chosen theme from the start.
// The choice is remembered in this browser.
{
  const KEY = 'ketulogist-theme', THEMES = ['black-gold', 'black-silver', 'maroon', 'patrika', 'violet', 'white'], root = document.documentElement;
  const set = t => {
    root.dataset.look = THEMES.includes(t) ? t : THEMES[0];
    for (const b of document.querySelectorAll('[data-theme-name]')) b.setAttribute('aria-pressed', b.dataset.themeName === root.dataset.look);
    // The browser's own bars take the page's background
    const bar = document.querySelector('meta[name="theme-color"]'), bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (bar && bg) bar.content = bg;
  };
  let saved = ''; try { saved = localStorage.getItem(KEY); } catch {}
  set(saved);
  addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id), open = on => { $('themes').hidden = !on; $('themer').setAttribute('aria-expanded', on); };
    set(root.dataset.look);
    $('themer').addEventListener('click', () => open($('themes').hidden));
    $('themeshut').addEventListener('click', () => { open(false); $('themer').focus(); });
    $('themes').addEventListener('click', e => { const b = e.target.closest('[data-theme-name]'); if (!b) return; set(b.dataset.themeName); try { localStorage.setItem(KEY, b.dataset.themeName); } catch {} });
  });
}
