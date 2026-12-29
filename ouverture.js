/* L'ouverture de Hopdurab, dans l'app et sur le site : le panier arrive en courant, écrit « hop, durab », se retourne et se remplit.
   L'animation est celle de la marque (img/ouverture.webp), posée sur son crème. Puis le rideau se lève sur la page.
   Au retour dans l'app, on ne rejoue que la fin (img/ouverture-retour.webp). Si l'image tarde trop, on entre sans attendre. */
window.Ouverture = (() => {
  const HOLD = 3050, BACK = 1, SHORT = 1150, OUT = 620, WAIT = 1800, BG = '#fff7ea';
  const base = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, ''), kept = {};
  const get = n => kept[n] || (kept[n] = fetch(base + 'img/' + n + '.webp').then(r => { if (!r.ok) throw 0; return r.blob(); }).catch(() => { kept[n] = null; return null; }));

  /* Joue l'ouverture dans box. from : autre que 0, c'est un retour dans l'app. */
  function play(box, kind, {from = 0, done = () => {}, leave = () => {}} = {}) {
    let over = false, left = false, url = '', t = 0;
    const wall = document.createElement('div'), im = new Image(); im.alt = '';
    wall.style.cssText = `position:absolute;inset:0;overflow:hidden;background:${BG};display:grid;place-items:center`;
    im.style.cssText = 'display:block;width:100%;height:auto;max-width:none;opacity:0';
    wall.append(im); box.replaceChildren(wall);
    const quit = () => { if (over) return; over = true; clearTimeout(t); clearTimeout(guard); if (url) URL.revokeObjectURL(url); done(); };
    const skip = () => {
      if (left || over) return; left = true; clearTimeout(t); leave();
      const ease = {duration:OUT, easing:'cubic-bezier(.7,0,.2,1)', fill:'forwards'};
      im.animate([{transform:'none'}, {transform:'translateY(18vh)'}], ease);
      const a = wall.animate([{transform:'none', borderRadius:'0 0 0 0'}, {borderRadius:'0 0 50% 50% / 0 0 16vh 16vh', offset:.45}, {transform:'translateY(-104%)', borderRadius:'0 0 50% 50% / 0 0 16vh 16vh'}], ease);
      a.onfinish = quit; setTimeout(quit, OUT + 250);
    };
    /* Si le téléphone fige la page, l'ouverture ne reste jamais bloquée */
    const guard = setTimeout(quit, 8000);
    t = setTimeout(skip, WAIT);
    get(from ? 'ouverture-retour' : 'ouverture').then(b => {
      if (left || over) return;
      if (!b) return skip();
      /* Une adresse neuve à chaque fois : l'animation repart toujours de sa première image */
      url = URL.createObjectURL(b); im.onerror = skip;
      im.onload = () => { if (left || over) return; im.style.opacity = 1; clearTimeout(t); t = setTimeout(skip, from ? SHORT : HOLD); };
      im.src = url;
    });
    return {quit, skip};
  }
  return {play, HOLD, BACK};
})();
