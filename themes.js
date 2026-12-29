// Color themes. Loaded in the head, so that the page is drawn in the chosen theme from the start.
// The choice is remembered in this browser.
{
  const KEY = 'ketulogist-theme', THEMES = ['black-gold', 'black-silver', 'maroon', 'patrika', 'violet', 'white', 'sky'], root = document.documentElement;
  // Living sky has day, dusk and night colors. This is a first guess by the clock; living.js corrects it from the Sun's height.
  const hour = new Date().getHours(); root.dataset.phase = hour > 7 && hour < 17 ? 'day' : hour > 5 && hour < 19 ? 'dusk' : 'night';
  // The browser's own bars take the page's background
  const bar = window.themeBar = () => { const m = document.querySelector('meta[name="theme-color"]'), bg = getComputedStyle(root).getPropertyValue('--bg').trim(); if (m && bg) m.content = bg; };
  const set = t => {
    root.dataset.look = THEMES.includes(t) ? t : THEMES[0];
    for (const b of document.querySelectorAll('[data-theme-name]')) b.setAttribute('aria-pressed', b.dataset.themeName === root.dataset.look);
    bar();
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
