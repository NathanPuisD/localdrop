/* Hopdurab : lien avec la base commune, partagé par l'app (index.html) et l'admin (admin.html).
   L'app continue de travailler sur ses données locales ; ce fichier envoie ce qui a changé et rapporte ce que les autres ont fait.
   C'est la base qui décide : si elle refuse une action, sa version remplace celle du téléphone. */
/* L'app garde sur l'appareil sa dernière version synchronisée (voisidrop.base) pour repérer ses propres changements.
   Le site et l'admin (window.VD_PAGE) n'y touchent pas : ils envoient des actions directes. Sinon l'app croirait avoir changé ce qu'elle n'a pas encore reçu. */
window.VDNET = (() => {
  const C = window.VD_CONFIG || {}, AK = 'voisidrop.auth', SOLO = !!window.VD_PAGE, BK = 'voisidrop.base', MK = 'voisidrop.mode';
  /* Ancien nom de l'app, encore présent dans des messages déjà envoyés ou gardés */
  const parse = s => JSON.parse(s && s.replace(/VoisiDrop|Yadurab/g, 'Hopdurab'));
  const get = k => { try { return parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const configured = /^https?:\/\/[^/]+$/.test(String(C.url || '').replace(/\/+$/, '')) && !!C.key && !/^sb_secret_/.test(C.key);
  const URL0 = String(C.url || '').replace(/\/+$/, '');
  const on = configured && get(MK) !== 'demo';
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);

  /* ---------- Connexion ---------- */
  class Err extends Error { constructor(msg, code) { super(msg); this.code = code; } }
  const MSG = {
    invalid_credentials: 'E-mail ou mot de passe incorrect.', email_not_confirmed: 'Confirme d\'abord ton e-mail.',
    user_already_exists: 'Un compte existe déjà avec cet e-mail.', email_exists: 'Un compte existe déjà avec cet e-mail.',
    captcha_failed: 'Le contrôle anti-robot n\'est pas passé. Réessaie.', weak_password: 'Choisis un mot de passe plus solide.', otp_expired: 'Code incorrect ou expiré.', over_email_send_rate_limit: 'Trop d\'e-mails envoyés. Réessaie plus tard.',
    over_request_rate_limit: 'Trop d\'essais. Réessaie dans quelques minutes.', email_address_not_authorized: 'L\'envoi d\'e-mails n\'est pas encore activé.',
    signup_disabled: 'Les inscriptions sont fermées pour le moment.', same_password: 'Choisis un mot de passe différent de l\'ancien.', email_address_invalid: 'Entre une adresse e-mail valide.'
  };
  async function http(path, body, {method = 'POST', token} = {}) {
    let r; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      r = await fetch(URL0 + path, {method, signal:ctl.signal, cache:'no-store', headers:{apikey:C.key, 'Content-Type':'application/json', ...(token ? {Authorization:'Bearer ' + token} : {})}, body: body === undefined ? undefined : JSON.stringify(body)});
    } catch (e) { throw new Err('Pas de connexion internet. Réessaie dans un instant.', 'net'); } finally { clearTimeout(t); }
    let j = null; try { j = parse(await r.text()); } catch (e) {}
    if (r.ok) return j;
    const c = (j && (j.error_code || j.code)) || '';
    if (c === 'PT401') throw new Err(j.message, 'closed');
    if (r.status >= 500) throw new Err('Le serveur ne répond pas. Réessaie dans un instant.', 'net');
    throw new Err(MSG[c] || (c === 'P0001' && j.message) || (r.status === 429 ? MSG.over_request_rate_limit : 'Action impossible. Réessaie. (' + (c || r.status) + ')'), r.status === 401 ? 'auth' : c || r.status);
  }
  let auth = on ? get(AK) : null;
  function keep(j) {
    if (!j || !j.access_token) return null; const was = auth || {};
    auth = {at:j.access_token, rt:j.refresh_token, exp:Date.now() + (j.expires_in || 3600) * 1000, id:(j.user || {}).id || (auth || {}).id, email:(j.user || {}).email || (auth || {}).email};
    /* Compte ouvert avec Google, sans mot de passe Hopdurab */
    const pv = ((j.user || {}).app_metadata || {}).providers; auth.nopw = pv ? !pv.includes('email') && !((j.user.user_metadata || {}).haspw) : !!was.nopw && was.id === auth.id;
    put(AK, auth); return auth;
  }
  const lock = (n, f) => navigator.locks ? navigator.locks.request(n, f) : f();
  async function token() {
    if (!auth) throw new Err('Connecte-toi pour continuer.', 'auth');
    if (auth.exp - Date.now() > 60000) return auth.at;
    return lock('vd-auth', async () => {
      const s = get(AK); if (s && s.exp > auth.exp) auth = s; /* un autre onglet l'a déjà renouvelée */
      if (auth.exp - Date.now() > 60000) return auth.at;
      try { return keep(await http('/auth/v1/token?grant_type=refresh_token', {refresh_token:auth.rt})).at; }
      catch (e) { if (e.code === 'net') throw e; signedOut(); throw new Err('Ta session a expiré : reconnecte-toi.', 'auth'); }
    });
  }
  function signedOut() { auth = null; put(AK, null); put(BK, null); base = null; }
  /* Contrôle « pas un robot » (Cloudflare Turnstile), seulement si une clé publique est dans config.js. Une petite fenêtre dit qu'il est en cours. */
  const VERIF = {fr:['Vérification anti-robot en cours…', 'C\'est vérifié.'], en:['Checking you\'re not a robot…', 'All checked.'], es:['Comprobando que no eres un robot…', 'Comprobado.'], it:['Verifica anti-robot in corso…', 'Verificato.'], de:['Roboterprüfung läuft…', 'Geprüft.'], pt:['A verificar que não és um robô…', 'Verificado.'], nl:['Robotcontrole bezig…', 'Gecontroleerd.'], pl:['Sprawdzamy, czy nie jesteś robotem…', 'Sprawdzone.'], tr:['Robot kontrolü yapılıyor…', 'Doğrulandı.'], ar:['جارٍ التحقق من أنك لست روبوتًا…', 'تم التحقق.']};
  let tsLoad = null;
  async function human() {
    if (!C.robot) return {};
    const lost = () => new Err('Le contrôle anti-robot n\'a pas pu se charger. Vérifie ta connexion, puis réessaie.', 'robot');
    tsLoad = tsLoad || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = ok; s.onerror = () => { tsLoad = null; s.remove(); no(lost()); }; document.head.append(s); });
    tsLoad.catch(() => {});
    const l = VERIF[(document.documentElement.lang || 'fr').slice(0, 2)] || VERIF.fr, top = document.querySelector('dialog[open]') || document.body, w = document.createElement('div'), t0 = Date.now();
    w.className = 'vrf'; w.innerHTML = '<style>.vrf{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:rgb(22 60 49/.55);font:600 18px/1.3 Urbanist,system-ui,sans-serif;color:#163c31;color-scheme:light}.vrf>div{background:#ffffff;border-radius:24px;padding:26px 28px;width:100%;max-width:360px;box-sizing:border-box;text-align:center}.vrf i{display:block;width:44px;height:44px;margin:0 auto 14px;box-sizing:border-box;border:5px solid #cfe3bb;border-top-color:#e56736;border-radius:50%;animation:vrf .8s linear infinite}.vrf.ok i{animation:none;border:0;background:#1f7a47 url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 44 44\'%3E%3Cpath d=\'M13 23l6 6 12-13\' fill=\'none\' stroke=\'%23fff\' stroke-width=\'5\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")}.vrf p{margin:0;color:inherit}.vrf small{display:block;margin-top:6px;font-size:14px;color:#4f665b}.vrf .bx:not(:empty){margin-top:14px}@keyframes vrf{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){.vrf i{animation-duration:3s}}</style><div><i></i><p role="status"></p><small>Cloudflare</small><div class="bx"></div></div>';
    const p = w.querySelector('p'), box = w.querySelector('.bx'); top.append(w); p.textContent = l[0];
    try {
      await tsLoad; const jeton = await new Promise((ok, no) => { const t = setTimeout(() => no(lost()), 60000), end = f => v => { clearTimeout(t); f(v); }; window.turnstile.render(box, {sitekey:C.robot, appearance:'interaction-only', callback:end(ok), 'error-callback':() => end(no)(lost())}); });
      /* Assez longtemps pour être lu, jamais plus */
      const z = ms => new Promise(r => setTimeout(r, ms)); await z(Math.max(0, 900 - (Date.now() - t0))); w.classList.add('ok'); p.textContent = l[1]; await z(450);
      return {gotrue_meta_security:{captcha_token:jeton}};
    } finally { w.remove(); }
  }
  const signIn = async (email, password) => keep(await http('/auth/v1/token?grant_type=password', {email, password, ...await human()}));
  /* Mot de passe redonné pour l'administration : une session toute neuve remplace l'ancienne */
  async function relog(password) { const old = auth && auth.at; await signIn(auth.email, password); if (old) try { await http('/auth/v1/logout?scope=local', {}, {token:old}); } catch (e) {} }
  /* Renvoie la session, ou null si un code doit être confirmé par e-mail */
  const signUp = async (email, password, name, role, charte) => keep(await http('/auth/v1/signup', {email, password, data:{name, role, charte, cgu:new Date().toISOString()}, ...await human()}));
  const verify = async (email, code, type) => keep(await http('/auth/v1/verify', {email, token:code, type}));
  const recover = async email => http('/auth/v1/recover', {email, ...await human()});
  const resend = async email => http('/auth/v1/resend', {email, type:'signup', ...await human()});
  const setPw = async password => { const r = await http('/auth/v1/user', {password, data:{haspw:true}}, {method:'PUT', token:await token()}); if (auth) { auth.nopw = false; put(AK, auth); } return r; };
  /* Changement d'adresse : effectif après le clic sur le lien reçu par e-mail */
  const setEmail = async email => http('/auth/v1/user', {email}, {method:'PUT', token:await token()});
  /* Appareils connectés : la liste, celui-ci d'abord, et la déconnexion d'un seul */
  const uaName = s => { s = String(s || ''); const b = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /SamsungBrowser/.test(s) ? 'Samsung Internet' : /Firefox|FxiOS/.test(s) ? 'Firefox' : /Chrome|CriOS/.test(s) ? 'Chrome' : /Safari/.test(s) ? 'Safari' : 'Navigateur', o = /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android' : /Windows/.test(s) ? 'Windows' : /Mac OS X/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : ''; return o ? `${b}, ${o}` : b; };
  const FAKE = [{id:'a', here:true, ua:navigator.userAgent}, {id:'b', ua:'iPhone Safari', seen:Date.now() - 72e5}, {id:'c', ua:'Windows Chrome', seen:Date.now() - 2592e5}];
  /* d : la page est en démo, même si l'app est en ligne */
  const devs = async d => on && !d ? (await rpc('vd_sessions')).sort((a, b) => !!b.here - !!a.here || b.seen - a.seen) : FAKE.slice();
  const outDev = async (id, d) => { if (on && !d) return rpc('vd_session_out', {p_id:id}); FAKE.splice(FAKE.findIndex(d => d.id === id), 1); return true; };
  const outOthers = async d => on && !d ? http('/auth/v1/logout?scope=others', {}, {token:await token()}) : void FAKE.splice(1);
  async function signOut() { const t = auth && auth.at, k = get(PK); signedOut(); if (k) { put(PK, null); dropSub(); if (t) try { await http('/rest/v1/rpc/vd_push', {push:rid(), ops:[{o:'push_off', p:{endpoint:k.ep}}]}, {token:t}); } catch (e) {} } if (t) try { await http('/auth/v1/logout?scope=local', {}, {token:t}); } catch (e) {} }
  async function rpc(fn, args) {
    try { return await http('/rest/v1/rpc/' + fn, args || {}, {token:await token()}); }
    catch (e) { if (e.code === 'closed') { signedOut(); throw new Err(e.message + ' Reconnecte-toi.', 'auth'); } if (e.code !== 'auth' || !auth) throw e; auth.exp = 0; return http('/rest/v1/rpc/' + fn, args || {}, {token:await token()}); }
  }
  /* Sans compte : ce que le site montre à tout le monde */
  const pub = (fn, args) => http('/rest/v1/rpc/' + fn, args || {});
  /* Lien reçu par e-mail (confirmation ou mot de passe oublié) */
  let link = '';
  if (on && /access_token=/.test(location.hash)) {
    const h = new URLSearchParams(location.hash.slice(1)), at = h.get('access_token');
    try {
      const c = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      keep({access_token:at, refresh_token:h.get('refresh_token'), expires_in:+h.get('expires_in') || 3600, user:{id:c.sub, email:c.email}}); link = h.get('type') || 'signup';
    } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
  }

  /* ---------- Connexion avec Google ----------
     Le bouton est toujours là, sauf si la base répond que Google est coupé. Le retour se fait avec un code à usage unique (PKCE) : aucun jeton dans l'adresse. */
  const GK = 'voisidrop.gg', GN = 'voisidrop.gg.note', b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const GBAD = 'La connexion avec Google n\'a pas marché. Réessaie.';
  let gOn = on && !get(GK + '.off'), gBack = null, gNote = '', gHold = null;
  try { gNote = sessionStorage.getItem(GN) || ''; sessionStorage.removeItem(GN); } catch (e) {}
  /* Répond « true » si la réponse a changé : la fenêtre de connexion se redessine alors */
  const gAsk = async () => { if (!on) return false; try { const j = await http('/auth/v1/settings', undefined, {method:'GET'}), v = !!((j || {}).external || {}).google, ch = v !== gOn; gOn = v; put(GK + '.off', v ? null : 1); return ch; } catch (e) { return false; } };
  async function google(role, back) {
    const v = b64(crypto.getRandomValues(new Uint8Array(48))), c = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    put(GK, {v, role:role === 'merchant' ? 'merchant' : 'client', back:back || '', t:Date.now()});
    location.href = URL0 + '/auth/v1/authorize?' + new URLSearchParams({provider:'google', redirect_to:location.origin + location.pathname, code_challenge:c, code_challenge_method:'s256', prompt:'select_account'});
  }
  {
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), k = on && get(GK), er = q.get('error') || h.get('error');
    if (k && (q.has('code') || er)) {
      put(GK, null); ['code', 'error', 'error_code', 'error_description', 'state'].forEach(x => q.delete(x)); const s = q.toString();
      const here = location.pathname + (s ? '?' + s : ''), end = n => { if (n) try { sessionStorage.setItem(GN, n); } catch (e) {} location.replace(here + (n ? '' : k.back)); if (!n && k.back) location.reload(); };
      const code = new URLSearchParams(location.search).get('code'); history.replaceState(null, '', here);
      if (er) gNote = er === 'access_denied' ? 'Connexion avec Google annulée.' : GBAD;
      else if (Date.now() - k.t > 36e5) gNote = GBAD;
      else gBack = (async () => {
        try {
          const j = await http('/auth/v1/token?grant_type=pkce', {auth_code:code, code_verifier:k.v}); if (!j || !j.access_token) throw 0;
          /* Premier passage : rien n'est créé tant que la charte n'est pas acceptée. Ensuite, on ne la redemande plus. */
          const m = (j.user || {}).user_metadata || {};
          if (m.cgu) { keep(j); return end(''); }
          gHold = {j, role:k.role, back:k.back, name:String(m.name || m.full_name || '').trim().split(/\s+/)[0].slice(0, 40)}; return gHold;
        } catch (e) { end(e && e.code === 'net' ? e.message : GBAD); }
      })();
    }
  }

  /* La charte vient d'être acceptée : la base crée le compte avec le prénom seulement, jamais le nom de famille */
  async function gAccept(charte) { const g = gHold; if (!g) throw new Err(GBAD, 'google'); await http('/auth/v1/user', {data:{name:g.name, role:g.role, charte, cgu:new Date().toISOString()}}, {method:'PUT', token:g.j.access_token}); keep(g.j); gHold = null; }
  const gDrop = () => { gHold = null; };

  /* ---------- Différences entre la base et l'app, traduites en actions ---------- */
  const LISTS = ['shops', 'offers', 'res', 'reviews', 'issues', 'scheds', 'users'];
  const slim = S => { const o = {settings:copy(S.settings)}; LISTS.forEach(k => { o[k] = copy(S[k] || []); }); return o; };
  const idx = l => new Map((l || []).map(x => [x.id, x]));
  const pick = (a, b, ks) => { const p = {}; ks.forEach(k => { if (!same(a[k], b[k])) p[k] = b[k] === undefined ? null : b[k]; }); return p; };
  function diff(B, S, uid) {
    const u = (S.users || []).find(x => x.id === uid), out = []; if (!u) return out;
    const b = {}; LISTS.forEach(k => { b[k] = idx(B[k]); });
    const bu = b.users.get(uid) || {}, ph = id => id && (S.photos || {})[id] || undefined;
    const p = pick(bu, u, ['name', 'quarter', 'diets', 'favs', 'alerts', 'goal', 'g']); if (Object.keys(p).length) out.push({o:'me', p});
    const old = new Map((bu.inbox || []).map(m => [m.id, m.read])); if ((u.inbox || []).some(m => m.read && old.get(m.id) === false)) out.push({o:'read'});
    { /* tout le monde peut acheter */
      const groups = new Map();
      S.res.forEach(r => {
        const a = b.res.get(r.id); if (r.userId !== uid) return;
        if (!a) { const k = r.grp || r.id; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); return; }
        if (a.status === 'pending' && r.status === 'cancelled') out.push({o:'cancel', id:r.id});
        else if (a.status === 'cancelled' && r.status === 'pending') out.push({o:'uncancel', id:r.id});
        else if (r.status === 'pending' && !a.coming !== !r.coming) out.push({o:'coming', id:r.id, on:!!r.coming});
      });
      groups.forEach(g => out.push({o:'book', id:g[0].id, grp:g[0].grp || undefined, code:g[0].code, from:g[0].from, to:g[0].to, method:(g[0].pay || {}).method, lines:g.map(r => ({id:r.id, offer:r.offerId, qty:r.qty}))}));
      S.reviews.forEach(v => { if (!b.reviews.has(v.id) && v.userId === uid) out.push({o:'review', id:v.id, p:{resId:v.resId, stars:v.stars, tags:v.tags, text:v.text}}); });
      const rv = idx(S.reviews); B.reviews.forEach(v => { if (v.userId === uid && !rv.has(v.id)) out.push({o:'unreview', id:v.id}); });
      S.issues.forEach(i => { if (!b.issues.has(i.id) && i.userId === uid) out.push({o:'issue', id:i.id, p:{resId:i.resId, reason:i.reason, text:i.text, photo:i.photo}, photo:ph(i.photo)}); });
      S.offers.forEach(o => { const a = b.offers.get(o.id); if (!a) return; const x = (a.wait || []).includes(uid), y = (o.wait || []).includes(uid); if (x !== y) out.push({o:'wait', id:o.id, on:y}); });
    }
    const own = new Set(u.shopIds || []), free = id => !own.has(id); /* l'équipe ne décide de rien dans son propre commerce */
    if (u.role === 'merchant' || u.role === 'admin') {
      S.shops.forEach(s => {
        const a = b.shops.get(s.id), F = ['name', 'addr', 'cat', 'hours', 'win', 'note', 'close1', 'vac'];
        if (!a) { if (s.owner === uid) out.push({o:'shop_new', id:s.id, p:{...pick({}, s, F), siret:s.siret, ibanEnd:s.ibanEnd, ...(s.fixed ? {lat:s.lat, lng:s.lng} : {})}}); return; }
        if (!own.has(s.id)) return;
        const q = pick(a, s, F); if (s.fixed && (a.lat !== s.lat || a.lng !== s.lng)) { q.lat = s.lat; q.lng = s.lng; }
        if (Object.keys(q).length) out.push({o:'shop_set', id:s.id, p:q});
        if (s.boostUntil && s.boostUntil !== a.boostUntil && s.boost) out.push({o:'boostfree', id:s.id}); else if (!!a.boost !== !!s.boost) out.push({o:'boost', id:s.id, on:!!s.boost});
      });
      S.scheds.forEach(c => { const a = b.scheds.get(c.id); if (!a) out.push({o:'sched_new', id:c.id, p:c, photo:ph(c.tpl.photo)}); else if (!!a.on !== !!c.on) out.push({o:'sched_set', id:c.id, on:!!c.on}); });
      const sc = idx(S.scheds); B.scheds.forEach(c => { if (!sc.has(c.id)) out.push({o:'sched_del', id:c.id}); });
      const so = idx(S.offers); B.offers.forEach(o => { if (own.has(o.shopId) && !so.has(o.id)) out.push({o:'offer_del', id:o.id}); });
      S.offers.forEach(o => {
        if (!own.has(o.shopId)) return; const a = b.offers.get(o.id);
        if (!a) out.push({o:'offer_new', id:o.id, p:pick({}, o, ['id', 'shopId', 'cat', 'title', 'desc', 'old', 'price', 'qty', 'from', 'to', 'tags', 'allerg', 'fresh', 'photo']), photo:ph(o.photo)});
        else if (a.qty !== o.qty) out.push({o:'offer_qty', id:o.id, dq:o.qty - a.qty});
      });
      S.issues.forEach(i => { const a = b.issues.get(i.id); if (a && own.has(i.shopId) && a.status === 'open' && i.status === 'refunded') out.push({o:'issue_ok', id:i.id}); });
      S.res.forEach(r => {
        const a = b.res.get(r.id); if (!a || r.userId === uid || !own.has(r.shopId) || a.status === r.status || out.some(x => x.o === 'issue_ok' && (b.issues.get(x.id) || {}).resId === r.id)) return;
        const k = a.status + '>' + r.status, o = {'pending>done':'done', 'done>pending':'undone', 'pending>cancelled':'mcancel', 'cancelled>pending':'unmcancel'}[k]; if (o) out.push({o, id:r.id});
      });
      S.reviews.forEach(v => { const a = b.reviews.get(v.id); if (!a || !own.has(v.shopId)) return; if ((a.reply || '') !== (v.reply || '')) out.push({o:'reply', id:v.id, text:v.reply || ''}); if (!a.reported && v.reported) out.push({o:'report', id:v.id}); });
    }
    if (u.role === 'admin') {
      S.shops.forEach(s => { const a = b.shops.get(s.id); if (a && free(s.id) && a.status !== s.status) out.push({o:'adm_shop', id:s.id, status:s.status}); });
      S.users.forEach(x => { const a = b.users.get(x.id); if (a && x.id !== uid && a.status !== x.status) out.push({o:'adm_user', id:x.id, status:x.status}); });
      S.reviews.forEach(v => { const a = b.reviews.get(v.id); if (a && free(v.shopId) && (!!a.hidden !== !!v.hidden || (a.reported && !v.reported))) out.push({o:'adm_review', id:v.id, hidden:!!v.hidden}); });
      const done = new Set();
      S.issues.forEach(i => { const a = b.issues.get(i.id); if (a && free(i.shopId) && a.status === 'open' && i.status !== 'open') { done.add(i.resId); out.push({o:'adm_issue', id:i.id, ok:i.status === 'refunded'}); } });
      S.res.forEach(r => { const a = b.res.get(r.id); if (!a || r.userId === uid || !free(r.shopId) || done.has(r.id)) return; if ((r.pay || {}).status === 'refunded' && a.pay.status !== 'refunded') out.push({o:'adm_refund', id:r.id}); else if (a.status === 'pending' && r.status === 'cancelled') out.push({o:'adm_void', id:r.id}); });
      if (!same(pick({}, B.settings || {}, ['commission', 'boostPrice', 'maxBoost']), pick({}, S.settings || {}, ['commission', 'boostPrice', 'maxBoost']))) out.push({o:'adm_settings', p:S.settings});
    }
    return out;
  }

  /* Range la version de la base dans l'app sans casser les objets déjà affichés */
  const LOCAL = {shops:['dist'], users:['allergies'], offers:[], res:[], reviews:[], issues:[], scheds:[]};
  function merge(S, snap) {
    LISTS.forEach(k => {
      const cur = idx(S[k]);
      S[k] = (snap[k] || []).map(n => {
        n = copy(n); const c = cur.get(n.id); if (!c) return n;
        LOCAL[k].forEach(f => { if (c[f] !== undefined) n[f] = c[f]; });
        Object.keys(c).forEach(f => { if (!(f in n)) delete c[f]; });
        return Object.assign(c, n);
      });
    });
    ['weekly', 'abos', 'losses', 'fid', 'tickets'].forEach(k => { S[k] = copy(snap[k] || []); }); S.helpOk = !!snap.tickets; /* sinon la base n'est pas encore à jour : l'aide passe par l'ancien formulaire */ S.settings = copy(snap.settings); S.log = copy(snap.log || []); S.session = snap.me; S.team = snap.team || null; S.sure = snap.sure !== false;
  }

  /* ---------- Moteur de synchronisation ---------- */
  let base = on && !SOLO ? get(BK) : null, H = null, busy = null, again = false, pull = false, pend = null, last = 0, offline = false, errs = [];
  const state = () => ({offline, waiting: !!(auth && base && H && diff(base.d, H.state(), base.me).length)});
  const setOff = v => { if (offline !== v) { offline = v; H && H.status && H.status(state()); } };
  async function photos(S) {
    S.photos = S.photos || {};
    const want = [...new Set([...[...S.offers, ...S.issues, ...S.scheds.map(c => c.tpl), ...S.weekly || [], ...(S.tickets || []).flatMap(t => t.msgs)].map(o => o.photo), ...S.shops.flatMap(s => [...s.x && s.x.photos || [], ...(s.often || []).map(o => o.photo)])].filter(p => p && !S.photos[p]))].slice(0, 60);
    let got = false;
    for (let i = 0; i < want.length; i += 12) { try { const r = await rpc('vd_photos', {ids:want.slice(i, i + 12)}); Object.assign(S.photos, r); got = got || Object.keys(r).length > 0; } catch (e) { break; } }
    if (got && S === H.state()) H.applied('photos');
  }
  function take(snap) {
    if (snap.suspended) { signedOut(); H.out('Ce compte est suspendu. Contacte le support Hopdurab.'); return false; }
    const S = H.state(); merge(S, snap);
    base = {me:snap.me, rev:snap.rev, d:slim(S)}; if (!SOLO) put(BK, base); last = Date.now();
    H.applied('data'); photos(S); return true;
  }
  /* Un aller-retour. Répond « true » s'il reste quelque chose à envoyer. */
  async function round(force) {
    const S = H.state();
    if (base && auth && base.me !== auth.id) base = null;
    const ops = base ? diff(base.d, S, base.me) : [];
    if (!ops.length) {
      if (base && !force && Date.now() - last < 60000) { const r = await rpc('vd_rev'); setOff(false); if (r === base.rev) return false; }
      const snap = await rpc('vd_pull'); setOff(false);
      if (!snap.suspended && diffNow()) return true;
      take(snap); return false;
    }
    const key = JSON.stringify(ops); if (!pend || pend.key !== key) pend = {key, id:rid()};
    const sent = slim(S), r = await rpc('vd_push', {push:pend.id, ops}); pend = null; setOff(false);
    if (r.suspended) { take(r); return false; }
    errs.push(...(r.errors || []));
    /* L'app a encore changé pendant l'envoi : on repart de ce qui vient d'être accepté */
    if (diff(sent, H.state(), base.me).length) { base = {...base, d:sent}; return true; }
    take(r); return false;
  }
  /* Envoie puis rapporte. Renvoie la liste des refus ; lève une erreur s'il n'y a pas de connexion. */
  function sync(force) {
    if (!on || !auth || !H) return Promise.resolve([]);
    if (busy) { again = true; pull = pull || !!force; return busy; }
    busy = (async () => {
      errs = []; let f = !!force, more, n = 0;
      try {
        do { again = false; more = await round(f); f = pull; pull = false; } while ((more || again) && auth && ++n < 8);
        if (errs.length) H.refused(errs);
        return errs;
      }
      catch (e) { if (e.code === 'net') setOff(true); else if (e.code === 'auth' && !auth) H.out(e.message); throw e; }
      finally { busy = null; again = pull = false; }
    })();
    return busy;
  }
  const diffNow = () => !!(base && H && auth && diff(base.d, H.state(), base.me).length);
  let deb;
  function changed() { if (!on || !auth || !H) return; clearTimeout(deb); deb = setTimeout(() => run(), 150); }
  const run = force => sync(force).catch(e => { if (H && H.failed) H.failed(e); });
  /* Action directe (admin, parrainage) : la base répond oui ou dit pourquoi non */
  async function act(...ops) {
    if (busy) await busy.catch(() => {});
    const r = await rpc('vd_push', {push:rid(), ops});
    if (!diffNow() || r.suspended) take(r); else changed();
    if (r.errors && r.errors.length) throw new Err(r.errors[0].msg, 'refused');
    return r;
  }
  function start(h) {
    H = h; if (!on) return;
    if (auth) run(true);
    setInterval(() => { if (!document.hidden && auth) run(); }, 8000);
    addEventListener('online', () => run(true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) run(true); });
    addEventListener('storage', e => { if (e.key === AK && !e.newValue && auth) { auth = null; base = null; H.out(''); } });
  }
  /* ---------- Notifications quand l'app est fermée ---------- */
  const PK = 'voisidrop.push', b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const swReg = async () => { await navigator.serviceWorker.register(SOLO ? '../sw.js' : 'sw.js'); return navigator.serviceWorker.ready; };
  /* none : sans compte, home : iPhone sans icône, no : appareil trop ancien, denied, on, off */
  async function pushState() {
    if (!on || !auth) return 'none'; if (!canPush()) return iphone() ? 'home' : 'no'; if (Notification.permission === 'denied') return 'denied';
    const k = get(PK); if (!k || k.id !== auth.id || Notification.permission !== 'granted') return 'off';
    const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); return s && s.endpoint === k.ep ? 'on' : 'off';
  }
  async function pushOn() {
    /* La question du téléphone doit suivre le toucher tout de suite : avant toute attente */
    if (await Notification.requestPermission() !== 'granted') throw new Err('Notifications refusées. Tu peux les autoriser dans les réglages de ton appareil.', 'denied');
    let key; try { key = (await http('/functions/v1/notif', {key:true}, {token:await token()})).key; } catch (e) { if (e.code === 'net' && !navigator.onLine) throw e; }
    if (!key) throw new Err('Les notifications ne sont pas encore ouvertes sur Hopdurab.', 'setup');
    const r = await swReg(); let s = await r.pushManager.getSubscription();
    if (s && s.options.applicationServerKey && b64u(s.options.applicationServerKey) !== key) { await s.unsubscribe(); s = null; }
    if (!s) try { s = await r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))}); } catch (e) { throw new Err('Cet appareil refuse les notifications. Réessaie plus tard.', 'denied'); }
    const j = s.toJSON(); await act({o:'push_on', p:{endpoint:s.endpoint, p256dh:j.keys.p256dh, auth:j.keys.auth, page:SOLO ? 'site' : 'app'}}); put(PK, {id:auth.id, ep:s.endpoint});
  }
  const dropSub = async () => { try { const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} };
  async function pushOff() { const k = get(PK); if (k) await act({o:'push_off', p:{endpoint:k.ep}}); put(PK, null); await dropSub(); }

  /* Quartier recherché : arrondi à 1 km ici même, une fois par jour, sans compte ni identifiant */
  function seek(pos) {
    if (!on || !pos || !isFinite(pos[0])) return; const d = new Date().toDateString(), c = [Math.round(pos[0] * 100) / 100, Math.round(pos[1] * 100) / 100], s = get('voisidrop.seek'), l = s && s.d === d ? s.l : [];
    if (l.includes(c.join()) || l.length > 4) return; put('voisidrop.seek', {d, l:[...l, c.join()]}); pub('vd_seek', {lat:c[0], lng:c[1]}).catch(() => {});
  }
  const mode = m => { put(MK, m === 'demo' ? 'demo' : null); location.reload(); };
  const deleteMe = async () => { await rpc('vd_delete_me'); signedOut(); };
  return {google, gAccept, gDrop, gAsk, get gOn() { return gOn; }, get gBack() { return gBack; }, get gNote() { const n = gNote; gNote = ''; return n; }, get nopw() { return !!(auth && auth.nopw); }, on, configured, demo: configured && !on, mode, start, sync, changed, act, state, signIn, relog, signUp, signOut, verify, recover, resend, setPw, setEmail, outOthers, devs, outDev, uaName, pub, call:rpc, seek, pushState, pushOn, pushOff, deleteMe, diff, merge, get user() { return auth; }, get link() { return link; }, clearLink() { link = ''; }};
})();

/* Les factures des commerçants (facture.js) : le dessin est chargé seulement quand on le demande */
window.VDPAPIER = (() => {
  const src = new URL('facture.js', document.currentScript.src).href + '?v=' + (window.VD_VERSION || ''); let p = null;
  return async (d, how = 'save') => { p = p || new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { p = null; s.remove(); no(new Error('Pas de connexion internet. Réessaie dans un instant.')); }; document.head.append(s); }); await p; return window.FACTURE[how](d); };
})();
/* Les virements : la base en garde la liste et les factures figées. Sans la mise à jour 6.2, la liste reste vide. */
window.VDVIR = (() => {
  const day = t => new Date(t).toLocaleDateString('sv-SE', {timeZone:'Europe/Paris'}), doc = v => ({shop:v.shop, month:v.month, num:v.num, pay:day(v.at), back:+v.back, pdf:v.pdf, rows:(v.rows || []).map(r => ({...r, amount:+r.amount, rate:+r.rate}))});
  return {day, doc, list:async () => { try { return await VDNET.call('vd_payouts'); } catch (e) { return {live:false, l:[], bad:e.message}; } }, get:async id => VDPAPIER(doc(await VDNET.call('vd_payout', {id})))};
})();

/* Recherche par produit, la même dans l'app et sur le site : sans accents, début de mot, et « pain » trouve aussi les baguettes */
window.VDFIND = (() => {
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}]+/gu, ' ');
  const SYN = {pain:'baguette tradition miche boule campagne', viennoiserie:'croissant brioche chocolatine pain au chocolat chausson', patisserie:'gateau tarte eclair cookie muffin flan tartelette', gateau:'tarte eclair patisserie cookie muffin flan', dessert:'gateau tarte eclair patisserie cookie muffin flan',
    pizza:'calzone margherita pizzeria', legume:'salade tomate carotte courgette poireau pomme de terre crudite', fruit:'pomme poire banane orange fraise raisin', plat:'lasagne quiche gratin couscous curry traiteur', salade:'crudite taboule', sandwich:'panini wrap burger', viande:'steak roti saucisse poulet cotelette merguez jambon boeuf porc agneau veau', charcuterie:'jambon saucisson pate terrine rillettes boudin', epicerie:'conserve pates riz yaourt fromage lait', fleur:'bouquet rose tulipe plante orchidee fleuriste botte'};
  const SKIP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'ou', 'au', 'aux', 'en', 'd', 'l', 'a']);
  return (q, ...parts) => {
    const hay = ' ' + fold(parts.join(' ')), has = w => hay.includes(' ' + w), all = fold(q).split(' ').filter(Boolean), ws = all.filter(w => !SKIP.has(w));
    return (ws.length ? ws : all).every(w => { const r = w.length > 3 ? w.replace(/[sx]$/, '') : w; return has(r) || Object.hasOwn(SYN, r) && SYN[r].split(' ').some(x => x.length > 3 && has(x)); });
  };
})();
/* Registre officiel des entreprises (État français, sans clé). null : SIRET inconnu. */
window.VDSIRET = async n => {
  n = String(n || '').replace(/\D/g, ''); if (n.length !== 14) throw new Error('Le SIRET doit faire 14 chiffres.');
  let j; try { const r = await fetch('https://recherche-entreprises.api.gouv.fr/search?per_page=1&q=' + n); if (!r.ok) throw 0; j = await r.json(); } catch (e) { throw new Error('Le registre officiel ne répond pas. Réessaie dans un instant.'); }
  const c = (j.results || [])[0], e = c && [c.siege, ...(c.matching_etablissements || [])].find(x => x && x.siret === n); if (!e) return null;
  const nice = s => String(s || '').toLowerCase().replace(/(^|[\s'(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Du|Des|La|Le|Les|Et|Au|Aux|En|Sur)(?= )/g, m => m.toLowerCase());
  const ape = String(e.activite_principale || c.activite_principale || ''), lat = parseFloat(e.latitude), lng = parseFloat(e.longitude);
  return {name:nice((e.liste_enseignes || [])[0] || e.nom_commercial || c.nom_complet).slice(0, 50), firm:c.nom_complet || '', addr:nice(e.adresse).slice(0, 120), pos:isFinite(lat) && isFinite(lng) ? [lat, lng] : null, open:e.etat_administratif === 'A' && c.etat_administratif !== 'C',
    cat:{'10.71C':'boul', '10.71B':'boul', '47.24Z':'boul', '10.71D':'patis', '56.21Z':'trait', '10.13B':'bouch', '47.22Z':'bouch', '47.76Z':'fleur', '47.21Z':'fruit', '47.11A':'epic', '47.11B':'epic', '47.11C':'epic', '47.11D':'epic', '47.29Z':'epic'}[ape] || (/pizz/i.test(c.nom_complet + (e.liste_enseignes || [])) ? 'pizza' : '')};
};
/* Fraîcheur : la date d'un produit, la même règle dans l'app, sur le site et dans la base (vd.fresh).
   k : dlc « à consommer jusqu'au », ddm « de préférence avant », jour « le jour même », sans « pas de date ». n : jours après le retrait, pour un panier qui revient. */
window.VDFRAIS = (() => {
  const K = {sans:'Pas de date', jour:'À manger le jour même', dlc:'Date limite', ddm:'De préférence avant'}, p2 = n => String(n).padStart(2, '0');
  const kinds = cat => cat === 'bouch' ? ['jour', 'dlc'] : cat === 'fleur' ? ['sans'] : ['sans', 'jour', 'dlc', 'ddm'], dated = k => k === 'dlc' || k === 'ddm';
  /* Le pain, les légumes et les fleurs n'ont pas de date : c'est déjà coché. Pour le reste, le commerçant choisit. */
  const start = cat => ({k:['boul', 'fruit', 'fleur'].includes(cat) ? 'sans' : '', d:'', n:'', cold:['bouch', 'trait'].includes(cat)});
  const from = (o, cat) => o && o.fresh && o.fresh.k && kinds(cat).includes(o.fresh.k) ? {k:o.fresh.k, d:'', n:o.fresh.n ?? '', cold:!!o.fresh.cold} : start(cat);
  const plus = (day, n) => { const d = new Date(day + 'T12:00'); d.setDate(d.getDate() + +n); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const bad = (f, cat, day, week) => !f || !f.k || !kinds(cat).includes(f.k) ? 'Indique la date du produit.'
    : dated(f.k) && week ? (f.n === '' || !(+f.n >= 0 && +f.n <= 730) ? 'Indique combien de jours le produit se garde.' : '')
    : dated(f.k) && !/^\d{4}-\d\d-\d\d$/.test(f.d) ? 'Indique la date écrite sur le produit.'
    : f.k === 'dlc' && f.d < day ? 'La date limite est dépassée : ce produit ne peut pas être vendu.' : '';
  const out = (f, cat, week) => ({k:f.k, ...(dated(f.k) ? week ? {n:Math.round(+f.n)} : {d:f.d} : {}), ...(f.cold || cat === 'bouch' ? {cold:true} : {})});
  const settle = (f, day) => f && f.n != null && dated(f.k) ? {k:f.k, d:plus(day, f.n), ...(f.cold ? {cold:true} : {})} : f;
  /* Ce que lit le client : des morceaux séparés, pour que chaque langue les traduise */
  const say = (o, loc, today) => { const f = o.fresh || {}, d = f.d ? new Date(f.d + 'T12:00').toLocaleDateString(loc, {day:'numeric', month:'long', ...(f.d.slice(0, 4) !== today.slice(0, 4) ? {year:'numeric'} : {})}) : '';
    return [...(f.k === 'dlc' ? ['Jusqu\'au', d] : f.k === 'ddm' ? ['De préférence avant le', d, ...(f.d < today ? ['(date passée)'] : [])] : f.k === 'jour' ? ['Le jour même'] : f.k === 'sans' ? ['Pas de date limite'] : ['Non indiqué : demande au commerçant'])]; };
  const html = (o, loc, today) => say(o, loc, today).map(x => `<span>${x}</span>`).join(' ') + ((o.fresh || {}).cold ? ' · <span>À garder au froid</span>' : '');
  return {K, kinds, dated, start, from, bad, out, settle, html, plus};
})();
