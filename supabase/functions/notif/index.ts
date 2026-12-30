// Hopdurab : envoie les notifications quand l'app est fermée.
// À coller dans Supabase > Edge Functions > Deploy a new function > Via Editor, avec le nom « notif ».
// Pour les notifications, aucun secret à remplir : Supabase fournit l'accès à la base, et les clés d'envoi sont créées au premier appel puis gardées dans la base.
// N'importe qui peut la réveiller, mais elle n'envoie que les messages déjà en attente, à leur destinataire.

const URL0 = Deno.env.get('SUPABASE_URL');
const keyOf = () => { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'); return k.default || Object.values(k)[0] || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); } catch { return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); } };
const SITE = 'https://nathanpuisd.github.io/localdrop/';
const CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS'};
const out = (v, status = 200) => new Response(JSON.stringify(v), {status, headers: {...CORS, 'Content-Type': 'application/json'}});

async function rpc(fn, args = {}) {
  const k = String(keyOf()), r = await fetch(`${URL0}/rest/v1/rpc/${fn}`, {method: 'POST', headers: {apikey: k, 'Content-Type': 'application/json', ...(k.startsWith('eyJ') ? {Authorization: `Bearer ${k}`} : {})}, body: JSON.stringify(args)});
  if (!r.ok) throw new Error(`${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

// Clés d'envoi : une seule paire pour toute l'app
let vapid = null;
async function keys() {
  if (vapid) return vapid;
  let v = await rpc('vd_push_keys');
  if (!v) {
    const p = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
    v = await rpc('vd_push_keys', {pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), priv: await crypto.subtle.exportKey('jwk', p.privateKey)});
  }
  return vapid = {pub: v.pub, key: await crypto.subtle.importKey('jwk', v.priv, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign'])};
}
async function ticket(endpoint) {
  const v = await keys(), p = x => b64(enc.encode(JSON.stringify(x)));
  const t = `${p({typ: 'JWT', alg: 'ES256'})}.${p({aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE})}`;
  return `vapid t=${t}.${b64(await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, v.key, enc.encode(t)))}, k=${v.pub}`;
}
// Le contenu est chiffré pour le téléphone (RFC 8291) : Apple et Google ne peuvent pas le lire
async function seal(sub, text) {
  const ua = raw(sub.p256dh), me = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const dh = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, {name: 'ECDH', namedCurve: 'P-256'}, false, [])}, me.privateKey, 256));
  const ikm = await hkdf(raw(sub.auth), dh, join(enc.encode('WebPush: info\0'), ua, pub), 32);
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, cek, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, body);
}
async function send(m) {
  const r = await fetch(m.endpoint, {method: 'POST', signal: AbortSignal.timeout(8000), headers: {Authorization: await ticket(m.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '14400', Urgency: 'high'},
    body: await seal(m, JSON.stringify({b: String(m.txt).slice(0, 600), id: m.id, p: m.page, ...(m.k ? {k: m.k} : {})}))});
  if (!r.ok) console.warn('refus', new URL(m.endpoint).host, r.status, (await r.text()).slice(0, 200));
  return r.status;
}

// ---------- E-mails ----------
// Dans Supabase > Edge Functions > Secrets : BREVO_KEY (clé API Brevo) et MAIL_FROM (adresse d'envoi validée chez Brevo).
// Sans ces deux secrets, aucun e-mail ne part et le reste marche comme avant.
const h = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = n => (+n || 0).toFixed(2).replace('.', ',') + ' €';
const PRO = {url: 'site/#/pro', foot: 'Tu reçois cet e-mail parce que tu as demandé à inscrire un commerce sur Hopdurab.'};
const CLI = {url: 'site/#/reservations', foot: 'Tu reçois cet e-mail parce que tu as réservé sur Hopdurab.'};
// Une commande peut être pour un autre jour que celui de l'e-mail
const demain = d => d > new Date().toLocaleDateString('sv-SE', {timeZone: 'Europe/Paris'});
const jour = d => demain(d) ? 'le ' + new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'}) : 'aujourd\'hui';
const mois = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('fr-FR', {month: 'long', year: 'numeric', timeZone: 'UTC'});
// Chaque sorte : objet, première phrase, suite, bouton
const MAIL = {
  pending: m => [`Demande reçue : ${m.shop}`, `On a bien reçu la fiche de ${m.shop}. L'équipe Hopdurab la compare au registre officiel des entreprises.`, 'Tu recevras un e-mail dès que la réponse est prête.', 'Suivre ma demande', PRO],
  fix: m => [`À corriger : ${m.shop}`, `La fiche de ${m.shop} a besoin d'un changement avant d'être acceptée.`, m.why, 'Corriger ma fiche', PRO],
  active: m => [`C'est accepté : ${m.shop}`, `${m.shop} est accepté. Les clients peuvent maintenant voir tes offres.`, 'Tu peux publier ton premier panier.', 'Ouvrir mon espace', PRO],
  refused: m => [`Demande refusée : ${m.shop}`, `L'inscription de ${m.shop} n'a pas été acceptée.`, m.why, 'Voir ma demande', PRO],
  invite: m => [`${m.why || 'Un commerçant'} t'invite dans l'équipe de ${m.shop}`, `${m.why || 'Un commerçant'} t'invite dans l'équipe de ${m.shop} sur Hopdurab. Connecte-toi, ou crée un compte, avec cette adresse e-mail : l'invitation t'attend.`, 'Elle est valable 7 jours. Si tu ne connais pas ce commerce, ignore cet e-mail.', 'Répondre à l\'invitation', {url: 'site/#/pro', foot: 'Tu reçois cet e-mail parce qu\'un commerçant a écrit ton adresse pour t\'inviter dans son équipe.'}],
  booked: m => [`C'est réservé chez ${m.shop}`, `Passe ${jour(m.d.day)} entre ${m.d.from} et ${m.d.to}. Au comptoir, montre ton QR code ou donne ce code.`, demain(m.d.day) ? 'Tu peux annuler sans frais jusqu\'à 21 h la veille.' : 'Tu peux annuler sans frais jusqu\'au début du retrait.', 'Voir mon ticket', CLI],
  remind: m => [`À retirer avant ${m.d.to} : ${m.shop}`, `Ton panier t'attend encore chez ${m.shop}. Passe avant ${m.d.to}.`, 'Si tu ne passes pas, il est payé quand même : il a été gardé pour toi.', 'Voir mon ticket', {...CLI, foot: CLI.foot + ' Tu peux couper les rappels dans Paramètres, puis Notifications.'}],
  undone: m => [`Réservation annulée : ${m.shop}`, `Ta réservation chez ${m.shop} est annulée. Rien n'a été prélevé.`, '', 'Voir mes réservations', CLI],
  shopoff: m => [`${m.shop} a annulé ta réservation`, `${m.shop} ne peut pas honorer ta réservation. Rien n'a été prélevé.`, 'D\'autres commerces ont peut-être un panier ce soir.', 'Voir mes réservations', CLI],
  payout: m => [`Ton virement de ${mois(m.d.month)} : ${eur(m.d.net)}`, `On vient de lancer ton virement de ${mois(m.d.month)} pour ${m.shop} : ${eur(m.d.net)}${m.d.iban ? `, sur ton compte qui finit par ${m.d.iban}` : ''}.`, 'Ta facture est jointe à cet e-mail, en PDF. Tu la retrouves aussi dans ton espace commerçant.', 'Ouvrir mon espace', {url: 'site/#/pro/compta', foot: 'Tu reçois cet e-mail parce que tu vends sur Hopdurab.'}],
  refund: m => [`Remboursement de ${eur(m.d.total)}`, `Ta demande est acceptée : ${eur(m.d.total)} te sont rendus pour ta réservation chez ${m.shop}.`, '', 'Voir mes réservations', CLI]
};
// Le ticket : code, contenu, total, adresse et consigne du commerce
const somme = d => [['Tes ventes', eur(d.vol)], ['Commission Hopdurab', '− ' + eur(d.com)], ['Viré sur ton compte', eur(d.net)]];
const ticketHtml = m => { if (m.kind === 'payout') return `<div style="background:#e56736;border-radius:20px;padding:20px;margin:20px 0"><p style="font-size:36px;line-height:1;font-weight:bold;margin:0 0 14px">${eur(m.d.net)}</p>${somme(m.d).map(([a, b]) => `<p style="margin:0 0 4px">${a} : <b>${b}</b></p>`).join('')}<p style="margin:12px 0 0">Facture ${h(m.d.num)}</p></div>`; const d = m.d, big = m.kind === 'booked' || m.kind === 'remind'; return `<div style="background:#e56736;border-radius:20px;padding:20px;margin:20px 0">${big ? `<p style="font-size:40px;line-height:1;font-weight:bold;letter-spacing:4px;margin:0 0 14px">${h(d.code)}</p>` : ''}${d.lines.map(l => `<p style="margin:0 0 4px"><b>${+l.n} × ${h(l.t)}</b>, ${eur(l.a)}</p>`).join('')}${big ? `<p style="margin:12px 0 0">${h(m.shop)}<br>${h(d.addr)}</p>${d.note ? `<p style="margin:12px 0 0">Consigne : ${h(d.note)}</p>` : ''}` : ''}${d.lines.length > 1 ? `<p style="margin:12px 0 0"><b>Total : ${eur(d.total)}</b></p>` : ''}</div>`; };
const ticketTxt = m => m.kind === 'payout' ? [...somme(m.d).map(x => x.join(' : ')), `Facture ${m.d.num}`].join('\n') : [m.kind === 'booked' || m.kind === 'remind' ? `Code : ${m.d.code}` : '', ...m.d.lines.map(l => `${+l.n} × ${l.t}, ${eur(l.a)}`), `Total : ${eur(m.d.total)}`, `${m.shop}, ${m.d.addr}`, m.d.note ? `Consigne : ${m.d.note}` : ''].filter(Boolean).join('\n');
function compose(m) {
  const [subject, a, b, btn, k] = MAIL[m.kind](m), url = SITE + k.url, hi = `Bonjour ${m.name || ''}`.trim() + ',';
  const html = `<!DOCTYPE html><html lang="fr"><body style="margin:0;background:#fff8ea;font-family:Arial,sans-serif;color:#163c31"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><p style="font-size:24px;font-weight:bold;margin:0 0 20px"><img src="${SITE}icons/icon-192.png" width="44" height="44" alt="" style="vertical-align:middle;border-radius:11px;margin-right:10px">Hopdurab</p><div style="background:#ffffff;border-radius:24px;padding:28px;font-size:16px;line-height:1.5"><p style="margin:0 0 14px">${h(hi)}</p><p style="margin:0 0 14px">${h(a)}</p>${m.d ? ticketHtml(m) : ''}${b ? `<p style="margin:0 0 14px">${h(b)}</p>` : ''}<p style="margin:24px 0 0"><a href="${url}" style="display:inline-block;background:#163c31;color:#ffffff;text-decoration:none;border-radius:999px;padding:14px 24px;font-weight:bold">${btn}</a></p>${m.d ? '<p style="font-size:13px;margin:20px 0 0">Hopdurab est en phase de test : le paiement est simulé, aucun argent réel ne circule.</p>' : ''}</div><p style="font-size:13px;margin:18px 4px 0">${h(k.foot)}</p></div></body></html>`;
  return {subject: subject.replace(/[\r\n]+/g, ' '), html, text: [hi, a, m.d ? ticketTxt(m) : '', b, `${btn} : ${url}`, k.foot].filter(Boolean).join('\n\n')};
}
async function mail(m, key, from) {
  const c = compose(m), r = await fetch('https://api.brevo.com/v3/smtp/email', {method: 'POST', signal: AbortSignal.timeout(15000), headers: {'api-key': key, 'Content-Type': 'application/json'},
    body: JSON.stringify({sender: {name: 'Hopdurab', email: from}, to: [{email: m.to}], subject: c.subject, htmlContent: c.html, textContent: c.text, ...(m.kind === 'payout' && m.d.pdf ? {attachment: [{name: `facture-hopdurab-${m.d.num}.pdf`, content: m.d.pdf}]} : {})})});
  if (!r.ok) throw new Error(`e-mail refusé ${r.status}`);
}
async function mails() {
  const key = Deno.env.get('BREVO_KEY'), from = Deno.env.get('MAIL_FROM'); if (!key || !from) return;
  const done = [];
  for (const m of await rpc('vd_mail_take') || []) if (MAIL[m.kind]) await mail(m, key, from).then(() => done.push(m.id), e => console.warn(String(e)));
  if (done.length) await rpc('vd_mail_done', {ids: done});
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: CORS});
  try {
    const q = await req.json().catch(() => ({}));
    if (q.key) return out({key: (await keys()).pub});
    await mails().catch(e => console.warn('e-mails', String(e))); // un souci d'e-mail ne bloque pas les notifications
    const gone = [];
    for (let i = 0; i < 5; i++) {
      const l = await rpc('vd_push_take'); if (!l || !l.length) break;
      for (let j = 0; j < l.length; j += 20) await Promise.all(l.slice(j, j + 20).map(m => send(m).then(s => { if (s === 404 || s === 410) gone.push(m.endpoint); }, e => console.warn('envoi', String(e)))));
    }
    if (gone.length) await rpc('vd_push_drop', {eps: gone});
    return out({ok: true});
  } catch (e) { console.error(String(e)); return out({ok: false}, 500); }
});
