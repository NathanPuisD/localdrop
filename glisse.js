/* Glisser d'un onglet à l'autre, et parler à la page qui nous contient. Commun au site et à l'admin.
   L'espace commerçant et l'admin s'ouvrent à l'intérieur de l'app : ils préviennent l'app quand le doigt glisse ou qu'un lien sort de chez eux. */
window.GLISSE = (() => {
  const EMB = /[?&]embed\b/.test(location.search) && window.parent !== window, tell = m => { try { window.parent.postMessage({vd:1, ...m}, location.origin); } catch (e) {} };
  if (EMB) document.documentElement.classList.add('emb');
  /* Ce qui glisse déjà tout seul (menus, tableaux, carte, réglettes) garde son geste */
  const busy = e => { for (let n = e; n && n !== document.body && n.matches; n = n.parentElement) { if (n.matches('input,textarea,select,dialog,canvas,video,.leaflet-container,#chart,.jdn,.jsc')) return true; if (n.scrollWidth > n.clientWidth + 6 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; } return false; };
  /* go(1) : onglet suivant, go(-1) : onglet d'avant. Sans go, c'est la page qui nous contient qui décide */
  function start(go) {
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, mode = 'none', quiet = false; const rtl = () => document.documentElement.dir === 'rtl' ? -1 : 1;
    addEventListener('touchstart', e => { const t = e.touches[0]; mode = e.touches.length > 1 || busy(e.target) || document.querySelector('dialog[open]') || matchMedia('(min-width:1000px)').matches ? 'none' : ''; x0 = t.screenX; y0 = t.screenY; t0 = Date.now(); dx = 0; }, {passive:true});
    addEventListener('touchmove', e => {
      const t = e.touches[0], X = t.screenX - x0, Y = t.screenY - y0; if (mode === 'none') return;
      if (!mode) { if (Math.abs(X) > 14 && Math.abs(X) > Math.abs(Y) * 1.5) mode = 'x'; else if (Math.abs(Y) > 12) mode = 'none'; }
      if (mode === 'x') { dx = X; if (!go) tell({do:'drag', dx}); }
    }, {passive:true});
    const end = ok => { if (mode === 'x') { const far = ok && (Math.abs(dx) > 80 || Math.abs(dx) > 36 && Date.now() - t0 < 260); quiet = true; setTimeout(() => { quiet = false; }, 350); if (go) { if (far) go(dx * rtl() < 0 ? 1 : -1); } else tell({do:'end', dx, far}); } mode = 'none'; };
    addEventListener('touchend', () => end(true)); addEventListener('touchcancel', () => end(false));
    addEventListener('click', e => { if (quiet) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  return {EMB, tell, start};
})();
