/* Dessins et listes communs avec l'app (repris de index.html) */
const TAGS = {vege:'Végétarien', vegan:'Vegan', halal:'Halal', sg:'Sans gluten'};
const ALLERG = {gluten:'Gluten', lait:'Lait', oeuf:'Œufs', coque:'Fruits à coque', arach:'Arachides', soja:'Soja', sesame:'Sésame', poisson:'Poisson', crust:'Crustacés', moll:'Mollusques', celeri:'Céleri', mout:'Moutarde', sulf:'Sulfites', lupin:'Lupin'};
const CATS = {
  boul: {l:'Boulangerie', c:'#f4a340'},
  patis: {l:'Pâtisserie', c:'#e889a8'},
  pizza: {l:'Pizzeria', c:'#e5533c'},
  trait: {l:'Traiteur', c:'#c9864f'},
  fruit: {l:'Primeur', c:'#7cbf4a'},
  bouch: {l:'Boucherie', c:'#d9584f'},
  epic: {l:'Épicerie', c:'#6fa8c9'},
  fleur: {l:'Fleuriste', c:'#e889a8'},
  autre: {l:'Autre', c:'#a58bd8'}
};
/* Illustrations v1.8 : même style partout (aplats, ombre douce, reflets) */
const SH = '<ellipse cx="40" cy="66" rx="25" ry="4" fill="#000" opacity=".08"/>';
const ART = {
  boul: SH + '<rect x="12" y="20" width="58" height="15" rx="7.5" transform="rotate(-18 41 27)" fill="#d9913c"/><path d="M22 30l5-6M33 26l5-6M44 22l5-6M55 19l4-5" transform="rotate(-2 41 27)" stroke="#a9651f" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M14 58c3-14 14-22 26-22s23 8 26 22c-6-4-11-5-15-4-3-5-7-7-11-7s-8 2-11 7c-4-1-9 0-15 4z" fill="#eaa54a"/><path d="M29 54c2-6 6-9 11-9s9 3 11 9" fill="none" stroke="#b8701f" stroke-width="2.4" stroke-linecap="round"/><path d="M24 47q4-5 9-6M47 41q5 1 9 6" stroke="#fff" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
  pizza: SH + '<circle cx="40" cy="42" r="25" fill="#d68a3a"/><circle cx="40" cy="42" r="20.5" fill="#f2c25a"/><path d="M40 42V21.5A20.5 20.5 0 0 1 59.6 36z" fill="#f7d77e"/><circle cx="33" cy="33" r="4.2" fill="#c8372d"/><circle cx="48" cy="47" r="4.2" fill="#c8372d"/><circle cx="31" cy="50" r="3.8" fill="#c8372d"/><circle cx="49" cy="31" r="3.4" fill="#c8372d"/>'
    + '<path d="M38 40q3-4 6-2-2 4-6 2zM41 52q3-4 6-2-2 4-6 2zM24 40q3-4 6-2-2 4-6 2z" fill="#4f9a3a"/><circle cx="40" cy="42" r="25" fill="none" stroke="#b86e2a" stroke-width="1.5" opacity=".5"/>',
  fruit: SH + '<path d="M12 44h56l-6 20a4 4 0 0 1-4 3H22a4 4 0 0 1-4-3z" fill="#b97a44"/><path d="M15 52h50M17 59h46" stroke="#8f5a2c" stroke-width="2"/>'
    + '<circle cx="27" cy="39" r="10" fill="#e34b3a"/><circle cx="52" cy="38" r="10" fill="#f39c2b"/><circle cx="40" cy="34" r="10" fill="#7cbf4a"/><path d="M40 24q1-5 5-6" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M43 21q6-4 10 1-6 3-10-1z" fill="#4f9a3a"/>'
    + '<path d="M23 35q2-3 5-3M36 30q2-3 5-3M48 34q2-3 5-3" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round" fill="none"/>',
  trait: SH + '<rect x="14" y="30" width="52" height="32" rx="6" fill="#e9e1d6"/><rect x="18" y="34" width="44" height="24" rx="4" fill="#c9864f"/><path d="M18 40q11-5 22 0t22 0v6q-11 5-22 0t-22 0z" fill="#f2c06b"/><path d="M18 49q11-5 22 0t22 0v5q-11 5-22 0t-22 0z" fill="#e5533c" opacity=".85"/>'
    + '<path d="M22 22q2-5 0-9M32 22q2-5 0-9M42 22q2-5 0-9" stroke="#9aa0a6" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".6"/><circle cx="30" cy="38" r="2.4" fill="#4f9a3a"/><circle cx="50" cy="37" r="2.4" fill="#4f9a3a"/>',
  patis: SH + '<path d="M18 46h20l-3 18H21z" fill="#e889a8"/><path d="M22 47v16M26 47v17M30 47v17M34 47v15" stroke="#c4607f" stroke-width="1.6"/><path d="M16 46q0-12 12-13 12 1 12 13z" fill="#fff4f7"/><circle cx="28" cy="31" r="4" fill="#d93a26"/>'
    + '<rect x="40" y="44" width="26" height="12" rx="6" fill="#d9913c"/><rect x="40" y="41" width="26" height="7" rx="3.5" fill="#6b3d22"/><path d="M45 44h16" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>'
    + '<circle cx="56" cy="62" r="6" fill="#f2c06b"/><circle cx="56" cy="62" r="3" fill="#e5533c"/>',
  bouch: SH + '<path d="M16 50c-4-14 8-29 25-28 16 1 26 11 23 23-2 8-9 9-14 13-6 5-11 9-19 7-8-1-13-7-15-15z" fill="#d9584f"/><path d="M21 49c-3-10 6-21 20-21 12 0 20 8 18 16-2 6-8 7-13 11-5 4-9 6-14 5-6-1-9-5-11-11z" fill="#ef8f86"/><path d="M32 38q8-5 16-2M29 47q9-5 19-2M34 54q6-3 10-2" stroke="#fbe3dd" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="54" cy="36" r="4.5" fill="#fbe3dd"/><circle cx="54" cy="36" r="2" fill="#d9584f"/>',
  fleur: SH + '<path d="M40 40L31 62M40 40v24M40 40l9 22" stroke="#4f9a3a" stroke-width="3.5" stroke-linecap="round"/><path d="M22 41h36L46 68H34z" fill="#fff3dc"/><path d="M22 41h36l-3 7H25z" fill="#f0dcb4"/><path d="M33 56h14l-2 5H35z" fill="#e56736"/><path d="M15 38q6-9 13-4-3 9-13 4zM65 38q-6-9-13-4 3 9 13 4z" fill="#4f9a3a"/><g fill="#e2496b"><circle cx="28" cy="28" r="5"/><circle cx="35" cy="28" r="5"/><circle cx="25" cy="34" r="5"/><circle cx="38" cy="34" r="5"/><circle cx="31.5" cy="38" r="5"/></g><circle cx="31.5" cy="32.5" r="4" fill="#ffd45c"/><g fill="#f4a340"><circle cx="46" cy="29" r="5"/><circle cx="53" cy="29" r="5"/><circle cx="43.5" cy="35" r="5"/><circle cx="55.5" cy="35" r="5"/><circle cx="49.5" cy="39" r="5"/></g><circle cx="49.5" cy="33.5" r="4" fill="#fff3dc"/><g fill="#8f7bd0"><circle cx="37" cy="16" r="4.5"/><circle cx="44" cy="16" r="4.5"/><circle cx="35" cy="22" r="4.5"/><circle cx="46" cy="22" r="4.5"/><circle cx="40.5" cy="25" r="4.5"/></g><circle cx="40.5" cy="20" r="3.6" fill="#ffd45c"/>',
  autre: SH + '<path d="M28 30v-6a12 12 0 0 1 24 0v6" fill="none" stroke="#7a62b0" stroke-width="4" stroke-linecap="round"/><path d="M18 29h44l4 33a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#a58bd8"/><path d="M18 29h44l1 8H17z" fill="#8d72c4"/><path d="M40 58c-8-5-12-9-12-13.500a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4.500-4 8.500-12 13.500z" fill="#fdf4df"/>',
  epic: SH + '<rect x="14" y="30" width="22" height="34" rx="4" fill="#6fa8c9"/><path d="M14 38h22v16H14z" fill="#fdf4df"/><circle cx="25" cy="46" r="5" fill="#e34b3a"/><rect x="13" y="28" width="24" height="5" rx="2.500" fill="#4d7f9c"/><path d="M44 24h14v7l5 6v23a4 4 0 0 1-4 4H43a4 4 0 0 1-4-4V37l5-6z" fill="#f6f1e4"/><path d="M39 44h24v11H39z" fill="#7cbf4a"/><rect x="43" y="19" width="16" height="6" rx="2" fill="#4f9a3a"/><path d="M45 49.500h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
};
const art = (cat, t) => `<svg viewBox="0 0 80 80" aria-hidden="true">${t && SUIVI.dess(cat, t) || ART[cat] || ART.trait}</svg>`;
