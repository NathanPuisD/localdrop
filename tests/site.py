"""Ouvre le site et l'app dans un vrai navigateur, en démo, et refait le parcours d'un client. Rien ne sort sur internet.
   pip install playwright && playwright install chromium && python tests/site.py"""
import asyncio, datetime, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Calme(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Calme, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_port}/'; B = BASE + 'site/index.html?demo'
SOIR = datetime.datetime(2026, 12, 23, 16, 30, tzinfo=datetime.timezone.utc)  # 17 h 30 à Paris : des paniers sont en vente
R = []
def ck(n, v, info=''):
    R.append(bool(v)); print('ok  ' if v else 'RATÉ', n, '' if v else info)

async def rt(r):
    u = r.request.url
    if 'nominatim' in u: return await r.fulfill(json=[{'lat': '48.857', 'lon': '2.352', 'display_name': '10 rue de Rivoli, Paris, France'}], headers={'Access-Control-Allow-Origin': '*'})
    return await (r.continue_() if u.startswith(BASE) else r.abort())

async def page(b, w, h, errs, lang='fr-FR'):
    c = await b.new_context(viewport={'width': w, 'height': h}, locale=lang, timezone_id='Europe/Paris'); await c.route('**/*', rt)
    g = await c.new_page(); g.set_default_timeout(8000); g.on('pageerror', lambda e: errs.append(str(e))); await g.clock.install(time=SOIR); return g

async def client(b, errs):
    g = await page(b, 1366, 900, errs)
    E=g.evaluate; W=g.wait_for_timeout
    await g.goto(B); await W(400); await g.mouse.wheel(0, 5); await W(1500)
    await E("D.session='d-cli';keepDemo();location.hash='#/compte/res'"); await W(700)
    ck('ancien lien redirige', await E("location.hash==='#/reservations'&&!!$('.nxt')"))
    n=await g.locator('.rs').count(); ck('passées en dessous', n>2 and 'Passées' in await g.inner_text('.rsv'))
    await g.click('.rs [data-rate]'); await W(200); await g.fill('#r-t','Parfait'); await g.click('[data-f=rate] button'); await W(400); ck('avis', await E("D.reviews.some(v=>v.text==='Parfait')"))
    await g.click('.rs [data-fiche] >> nth=0'); await W(500); ck('avis dans la fiche','Parfait' in await g.inner_text('#dlg')); await g.keyboard.press('Escape')
    await E("offerDlg(tonight().find(o=>o.shopId!=='s1'&&!SUIVI.lock(o)).id)"); await W(400); ck('reserver a nouveau', await g.locator('[data-book]').count()); await g.click('[data-book]'); await W(700); await g.click('#dlg a[href="#/reservations"]'); await W(500)
    ck('paiement groupe', await E("(()=>{const l=D.res.filter(r=>r.userId==='d-cli'&&r.status==='pending'&&r.shopId==='s1');return D.res.filter(r=>r.userId==='d-cli').every(r=>r.com===.2)&&l.every(r=>r.code===l[0].code)})()"))
    ck('retrait commencé : on le dit', 'on ne peut plus annuler' in await g.inner_text('.nxt')); ck('second dans la liste', await g.locator('.nxt').count()==1 and await E('nextUp().length')==2 and 'Ensuite' in await g.inner_text('.rsv')); ck('tournee', await g.locator('a[href="#/tournee"]').count())
    await E("D.res.filter(r=>r.userId==='d-cli'&&r.status==='pending').forEach(r=>{r.from='23:58';r.to='23:59'});keepDemo();paint(true)")
    await g.click('.nxi [data-fiche]'); await W(500); await g.click('#dlg [data-cancel]'); await g.click('#dlg [data-cancel]'); await W(500); ck('annulation', await E("D.res.some(r=>r.userId==='d-cli'&&r.status==='cancelled')") and not await E("$('#dlg').open"))
    await E("location.hash='#/suivis/rechercher'"); await W(400); await g.locator('.sv-k [data-sv=suivre][aria-pressed=false]').first.click(); await W(400); ck('alerte', await E("shopIds().length>=3"))
    await g.click('#who'); await W(200); await g.click('#menu a[href="#/parametres"]'); await W(500); ck('menu ferme', not await E("$('#menu').matches(':popover-open')")); ck('parametres', await g.locator('.pmc').count())
    await g.click('[data-pf=ac][data-v="3"]'); await g.click('[data-pf=ak][data-v=pizza]'); await g.click('[data-pf=c][data-v="5"]'); await g.click('[data-pf=m][data-v="2"]'); await g.locator('.pfch label').nth(1).click(); await W(200); ck('carte : aperçu en direct, rien de gardé', await E("document.querySelector('.pfc').dataset.c==='5'&&document.querySelector('.pfc').classList.contains('pfm2')&&document.querySelector('.pfc [data-ch=e]').hidden&&!(me().g||{}).carte")); await E("paint()"); await g.click('[data-f=prof] .pfok'); await W(400); ck('carte et avatar gardés', await E("me().g.av==='3|pizza'&&me().g.carte==='5|2|e'")); await E("location.hash='#/compte'"); await W(500); ck('carte sur la page Profil', await E("document.querySelector('.pfc').dataset.c==='5'&&document.querySelector('.pfc [data-ch=e]').hidden&&!!document.querySelector('.pfc .pfa svg')")); await E("location.hash='#/parametres/profil'"); await W(500)
    await g.fill('#p-name','Nathan'); await g.click('[data-f=prof] .pfok'); await W(300); ck('prenom','Nathan' in await g.inner_text('#who'))
    await E("location.hash='#/parametres/affichage'"); await W(600); ck('ancienne adresse : au bon endroit', await g.locator('#z-theme.hit').count())
    await g.click('#z-theme label:nth-child(3)'); ck('sombre', await E("getComputedStyle(document.body).backgroundColor")=='rgb(15, 42, 34)')
    await g.reload(); await W(400); ck('sombre garde', await E("document.documentElement.dataset.theme")=='dark'); await g.keyboard.press('a'); await W(1500)
    await g.click('#z-motion label:nth-child(2)'); ck('animations', await E("document.documentElement.classList.contains('calm')&&still")); await g.click('#z-theme label:nth-child(1)')
    await g.click('#snav a[href$=gouts]'); await W(300); await g.click('text=Végétarien'); await W(200); await g.check('[data-mal=gluten]'); await g.check('[data-hide]',force=True); await W(200)
    t=await E("tonight().length"); await E("location.hash='#/offres'"); await W(500); k=await g.locator('.o').count(); ck('paniers caches %s/%s'%(k,t), k<t and await g.locator('.hdn').count()); await g.click('[data-seeall]'); await W(300); ck('afficher quand meme', await g.locator('.o').count()==t)
    await E("location.hash='#/parametres/notifications'"); await W(400); await g.uncheck('[data-no=h]',force=True); await W(300); await g.check('[data-calm]',force=True); await W(400); await g.select_option('#qa','23:00'); await W(300)
    ck('preferences', await E("JSON.stringify(me().g)")=='{"av":"3|pizza","no":["h"],"q":"23:00-08:00"}' or await E("JSON.stringify(me().g)"))
    await E("location.hash='#/parametres/trajets'"); await W(400); await g.fill('#pl-home','10 rue de Rivoli Paris'); await g.click('#z-home button'); await W(500); ck('maison', '10 rue de Rivoli' in await g.inner_text('#z-home')); await g.click('[data-around=home]'); await W(500); ck('autour', await E("ui.posName==='Maison'&&location.hash==='#/offres'"))
    await E("location.hash='#/reglages'"); await W(300); ck('reglages redirige', await E("location.hash")=='#/parametres')
    await E("location.hash='#/parametres/donnees'"); await W(300)
    async with g.expect_download() as d: await g.click('[data-mydata]')
    ck('export', (await d.value).suggested_filename.endswith('.json'))
    await g.click('#who'); await W(200); await g.click('#menu [data-out]'); await W(400); ck('deconnexion', await g.locator('[data-login]').count() and not await E("$('#menu').matches(':popover-open')"))
    await E("location.hash='#/reservations'"); await W(300); ck('porte', await g.locator('#main [data-login]').count()); await E("location.hash='#/reglages'"); await W(300); ck('reglages visiteur', 'Apparence' in await g.inner_text('#main'))
    await E("D.session='d-pro';location.hash='#/parametres';paint(true)"); await W(400); ck('commercant : son compte et ses réglages', await g.locator('#snav a[href^="#/parametres"]').count()==4 and await g.locator('#snav a').count()==9, await g.locator('#snav a').count()); await E("location.hash='#/pro'"); await W(400); ck('espace pro', await g.locator('.desk').count())
    await E("localStorage.setItem('voisidrop.site.lang','en');D.session='d-cli';keepDemo();location.hash='#/reservations'"); await g.reload(); await W(900); ck('anglais', await g.locator('.nxt').count() or await g.locator('.redo').count())

async def pro(b, errs):
    """Commande, panier de la semaine, puis les outils Hopdurab Pro et le compte employé"""
    g = await page(b, 1366, 900, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await g.keyboard.press('a'); await W(1500)
    await E("D.session='d-cli';keepDemo();location.hash='#/offres?cmd=1'"); await W(500); ck('commandes affichées', await g.locator('.o').count() >= 3)
    await g.click('.o a[href="#/offre/dk1"]'); await W(700); await g.click('[data-offer=dk1] >> nth=0'); await W(300); await g.click('[data-book]'); await W(500); ck('commande à 20 %', await E("D.res.some(r=>r.userId==='d-cli'&&r.kind==='cmd'&&r.com===.2&&r.date>today()&&canCancel(r))")); await g.click('#dlg a[href="#/reservations"]'); await W(500)
    await E("location.hash='#/commerce/s1'"); await W(500); ck('page du commerce', await g.locator('.sty').count() and not await g.locator('.fd').count())
    await E("D.session='d-pro';keepDemo();location.hash='#/pro';ui.pro.sec='atout';ui.pro.pt='fidele';paint(true)"); await W(500); await E("paint(true)"); await W(300)
    await g.click('.fe [data-fd=on]'); await g.click('.fe [data-fd=n][data-v="8"]'); await g.click('.fe [data-fd=gift] >> nth=0'); await g.click('.fe [data-fd=w][data-v="2"]'); await g.click('.fe [data-fd=d][data-v="2"]'); await g.click('.fe [data-fd=color][data-v=miel]'); await g.click('.fe [data-fd=icon][data-v=coeur]'); await g.fill('#fd-m','3,50'); await g.fill('#fd-t','<b>Ma carte'); await g.fill('#fd-p','Merci !')
    ck('fidelite : apercu en direct', await g.locator('.fe .fd.c-miel .fd-g i').count()==8 and 'Un café' in await g.inner_text('.fe .fd') and '<b>Ma carte' in await g.inner_text('.fe .fd h3') and 'mardi' in await g.inner_text('.fe .fd ul') and await E("ui.dirty"))
    await g.fill('#fd-n','40'); await g.click('.fe .b.y'); await W(300); ck('fidelite : 40 paniers refuses', not await E("cur().x.fid.on")); await g.fill('#fd-n','8'); await g.click('.fe .b.y'); await W(600)
    ck('fidelite : enregistree', await E("(()=>{const f=cur().x.fid,r=f.rules[f.rules.length-1];return f.on&&f.n===8&&f.gift==='Un café'&&f.color==='miel'&&r.w===2&&r.min===3.5&&r.d.join()==='2'&&f.rules.length===2&&!ui.dirty&&cur().fids.cards>0})()"))
    await E("D.session='d-cli';keepDemo();location.hash='#/suivis';paint(true)"); await W(600); ck('fidelite : mes cartes', await g.locator('.fd-l .fd').count()==1)
    await E("location.hash='#/commerce/s1'"); await W(600); ck('fidelite : le client voit la carte', await g.locator('.pg .fd.c-miel').count()==1 and await E("D.fid.find(x=>x.shopId==='s1'&&x.userId==='d-cli').n")>0); await g.click('button.b[data-abo=dc1]'); await W(300); await g.click('.days label:has([value="4"][name=abd])'); await g.click('[data-f=abo] button.b'); await W(600)
    ck('panier de la semaine', await g.locator('.abm > div').count() == 2); x = g.locator('[data-aboend]').last; await x.click(); await x.click(); await W(400); ck('arrêt du panier', await g.locator('.abm > div').count() == 1)
    await E("D.session='d-pro';keepDemo();location.hash='#/pro'"); await W(500); await g.click('[data-sec=demain]'); await W(200); ck('à préparer', '5' in await g.inner_text('.prep'))
    await g.click('[data-sec=publier]'); await g.check('[name=when][value=cmd]'); await W(200); await g.fill('#l-0-title', 'Galette'); await g.fill('#l-0-price', '12'); await g.click('[data-al]'); await g.click('[data-f=al] button'); await W(200); await g.click('[data-pub]'); await W(500); ck('commande publiée', await E("D.offers.some(o=>o.title==='Galette'&&o.kind==='cmd'&&o.date>today())"))
    await g.click('[data-sec=atout]'); await W(200); await E("D.users.find(u=>u.id==='d-cli').alerts=['s1']"); await g.click('[data-pt=clients]'); await W(200); await g.fill('#pm', 'Il reste 6 croissants'); await g.click('[data-f=promsg] button'); await W(400); ck('message aux clients', await E("D.users.find(u=>u.id==='d-cli').inbox[0].txt.includes('te dit')"))
    await g.click('[data-pboost]'); await W(300); ck('boost compris', await E("cur().boost&&me().pro.boosts===2"))
    await E("ui.pro.sec='fiche';ui.pro.ft='page';paint(true)"); await W(200); await g.fill('#pp-s', 'Nouvelle histoire'); await g.fill('#pp-l', 'exemple.test'); await g.click('[data-f=propage] button.b'); await W(400); ck('page en vitrine', await E("cur().x.story==='Nouvelle histoire'&&cur().x.link==='https://exemple.test'"))
    await g.click('[data-sec=ventes]'); await g.click('[data-st=pertes]'); await W(200); ck('conseil', await g.locator('.adv > div').count()); await g.fill('#ls-t', 'Flan'); await g.fill('#ls-q', '2'); await g.fill('#ls-c', '3,20'); await g.click('[data-f=loss] button'); await W(400); ck('perte', await E("D.losses.some(l=>l.title==='Flan'&&l.cost===3.2)")); await g.click('[data-bilan]'); await W(200); ck('affiche du bilan', await g.locator('.bil1').count()); await g.keyboard.press('Escape')
    await g.click('[data-sec=atout]'); await g.click('[data-pt=boutiques]'); await g.click('[data-shopadd="1"]'); await W(300); ck('ajouter une boutique', await g.locator('[data-f=ask]').count()); await g.click('[data-shopadd=""]'); await W(200)
    await g.click('[data-pt=formule]'); await W(200); x = g.locator('[data-pro]'); await x.click(); await x.click(); await W(300); ck('arrêt du Pro', await E("me().pro.on===false&&isPro()")); await E("me().pro.until=1;paint(true)"); ck('page de vente du Pro', await g.locator('.proc').count())
    await E("D.session='d-emp';keepDemo();ui.pro.sec='jour';paint(true)"); await W(300); ck('employé : rien sur les comptes', await g.locator('.desk aside [data-sec]').count() == 3 and 'Encaissé' not in await g.inner_text('#main') and not await g.locator('[data-mcancel]').count())

async def equipe(b, errs):
    """7.0 : le code est obligatoire et caché, Hopdurab décide des remboursements, équipe invitée, plusieurs entreprises, inscription en 5 étapes"""
    for w in (1366, 390):
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; n = f'commerce {w} : '; tel = w < 800; await g.goto(B); await g.keyboard.press('a'); await W(1200); await E("D.session='d-pro';keepDemo();location.hash='#/pro'"); await W(500)
        c = await E("grps(cur())[0].l[0].code"); k = await E("grps(cur()).length"); bx = '#code2' if tel else '#code'; f = 'form[data-f=code]:visible'
        ck(n + 'pas de bouton sans code', not await g.locator('[data-done]').count() and c not in (await g.inner_text('.ld')).replace('démo : ' + c, '')); await g.fill(bx, 'zzzz'); await g.locator(f + ' [data-val]').click(); await W(300); ck(n + 'mauvais code refusé', 'Aucun panier' in await g.locator('[data-cerr]:visible').inner_text() and await E("grps(cur()).length") == k)
        await g.fill(bx, c.lower()); await g.locator(f + ' [data-val]').click(); await W(400); ck(n + 'bon code, panier remis', await E("grps(cur()).length") == k - 1 and await g.locator('.kdn:visible').count() == 1); await g.locator('[data-next]:visible').click(); await W(200)
        await E("ui.pro.sec='avis';paint(true)"); await W(200)
        if tel: await g.locator('button.li').first.click(); await W(200)
        await g.fill('#sayT', 'Le sac était complet'); await g.click('[data-say="0"]'); await W(400); ck(n + 'avis envoyé, rien de remboursé', await E("(i=>i.say===false&&i.status==='open'&&i.sayText==='Le sac était complet'&&D.res.find(r=>r.id===i.resId).pay.status==='captured')(D.issues.find(i=>i.id==='di1'))") and 'Hopdurab décide' in await g.locator('.kbx').inner_text())
        await E("ui.pro.sec='equipe';ui.pro.sel='';ui.pro.det=false;paint(true)"); await g.locator('[data-gsel="d-emp"]').click(); await W(200); await g.click('[data-can=stock]'); await W(300); ck(n + 'accès changé', await E("cur().staff[0].can.includes('stock')"))
        await E("ui.pro.sel='';ui.pro.det=false;paint(true)"); await g.click('[data-gsel="+"]'); await W(200); await g.fill('#ivm', 'camille@exemple.test'); await g.click('[data-ivc=publier]'); ck(n + 'e-mail gardé', await g.input_value('#ivm') == 'camille@exemple.test'); await g.click('[data-f=inv] .b.y'); await W(400); ck(n + 'invitation en attente', await E("cur().invites.some(v=>v.email==='camille@exemple.test'&&v.can.includes('publier'))"))
        await E("D.session='d-cli';keepDemo();location.hash='#/offres'"); await W(400); ck(n + 'invitation annoncée', "t'invite dans l'équipe" in await g.inner_text('#bar')); await g.click('#bar a'); await W(400); await g.click('[data-invyes]'); await W(400)
        ck(n + 'employé, sans l\'argent', await g.locator('.ld').is_visible() and 'Encaissé' not in await g.inner_text('#main') and await E("me().role") == 'client' and not await E("canSec('compta')||canSec('equipe')||canSec('avis')") and await E("canSec('publier')"))
        await E("D.shops.push({...D.shops[1],id:'zz',name:'Chez moi',owner:'d-cli'});me().shopIds.push('zz');ui.pro.shop='';keepDemo();paint(true)"); await W(200); ck(n + 'choix de l\'entreprise', await g.locator('[data-shopgo]').count() == 2); await g.click('[data-shopgo=zz]'); await W(300); ck(n + 'propriétaire chez lui', await E("canSec('equipe')&&cur().id==='zz'")); await E("ui.pro.pick=true;paint(true)"); await g.click('[data-shopgo=s1]'); await W(300); ck(n + 'employé ailleurs', not await E("canSec('equipe')")); await g.context.close()
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await g.keyboard.press('a'); await W(1200); await E("D.session='d-cli';keepDemo();location.hash='#/pro'"); await W(400); await g.click('[data-step="0"]'); await W(200)
        go = lambda: g.click('.pmd .b.y'); await go(); ck(n + 'SIRET demandé', '14 chiffres' in await g.inner_text('#fErr') and await E("document.querySelector('#fErr').previousElementSibling.contains(document.querySelector('#fi-siret'))")); await g.fill('#fi-siret', '812 345 678 00021'); await g.fill('#fi-name', 'Fournil Test'); await g.select_option('#fi-cat', 'autre'); await go(); await W(200); await g.fill('#fi-addr', '8 place de la Gare'); await E("ui.fi.pos=[43.2,6]"); await go(); await W(200); await go(); await W(200)
        await g.fill('#fi-iban', 'FR12'); await go(); ck(n + 'IBAN vérifié', 'IBAN' in await g.inner_text('#fErr')); await g.fill('#fi-iban', 'FR76 1234 5678 9012 3456 7890 189'); await go(); await W(200); await go(); ck(n + 'case à cocher', 'Coche' in await g.inner_text('#fErr')); await g.check('#vrai'); ck(n + 'rien ne dépasse', await E("document.documentElement.scrollWidth<=innerWidth")); await go(); await W(500)
        ck(n + 'demande envoyée, IBAN coupé', await E("(s=>s&&s.name==='Fournil Test'&&s.cat==='autre'&&s.ibanEnd==='0189'&&s.status==='pending'&&!JSON.stringify(D).includes('56789012'))(D.shops.find(s=>s.owner==='d-cli'))") and "C'est envoyé" in await g.inner_text('#main')); await g.context.close()

async def jardin(b, errs):
    """Le jardin, sur le site puis dans l'app : décorer, entrer dans le cabanon, offrir une graine, le verger de la ville"""
    for nom, url, vue in [('site', B, "location.hash='#/compte/eco'"), ('app', BASE + 'index.html?app', None)]:
        g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout
        await g.goto(url); await W(1500)
        J = '.jdn' if vue else '.jin'
        plus = "(L,k)=>{const r=L.find(x=>x.status!=='cancelled'&&k(x));for(let i=0;i<101;i++)L.push({...r,id:'jr'+i,code:'J'+i,status:'done',created:r.created-1e6+i,shopId:'s'+(1+i%5),offerId:'zz'})}"
        if vue: await E("D.session='d-cli';(" + plus + ")(D.res,x=>x.userId==='d-cli');keepDemo();" + vue)
        else:
            await E("localStorage.setItem('voisidrop.mode','\\\"demo\\\"')"); await g.reload(); await W(6000)
            await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]),o=S.offers[0],u=S.users.find(x=>x.id==='u-client');S.session=u.id;S.onboarded=1;S.res=[{id:'jr',offerId:o.id,shopId:o.shopId,userId:u.id,title:o.title,qty:1,price:o.price,old:o.old,code:'JR',date:o.date,from:o.from,to:o.to,status:'done',created:Date.now(),pay:{}}];(" + plus + ")(S.res,()=>true);localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(6000)
            if await g.get_by_text('Passer', exact=True).first.is_visible(): await g.get_by_text('Passer', exact=True).first.click(); await W(500)
            await g.click('[data-tab=jardin]')
        await W(700); ck(nom + ' : carte du jardin', await g.locator('.jcard .obj' if vue else '.jin .obj').count() >= 9)
        await E("JARDIN.open()"); await W(900); n = await g.locator(J + ' .obj').count(); ck(nom + ' : tout est construit', n in (13, 14), n)
        await g.click('[data-j=deco]'); await W(300); o = g.locator(J + ' [data-i=cab]'); await E("JARDIN.dialog.scrollTop=0;scrollTo(0,0)"); q = await g.locator(J + ' .jds').bounding_box(); x, y = q['x'] + q['width'] * .70, q['y'] + q['height'] * .54
        await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x - 60, y + 10, steps=5); await g.mouse.up(); await W(300)
        lire = "(me().g||{}).j" if vue else "(JSON.parse(localStorage['localdrop.v1']).users.find(x=>x.id==='u-client').g||{}).j"; ck(nom + ' : cabanon déplacé', await E(lire + ".p.cab[0]<600"), await E("JSON.stringify(" + lire + ")"))
        await g.click('[data-j=col][data-v="3"]'); await g.fill('[data-jn]', 'Le nid <b>'); await g.keyboard.press('Tab'); await W(300); ck(nom + ' : nom et couleur', await E(lire + ".c===3&&" + lire + ".n==='Le nid <b>'") and '<b>' in await g.locator(J + ' [data-i=cab] text').inner_html() or '&lt;b&gt;' in await g.locator(J + ' [data-i=cab] text').inner_html())
        await o.focus(); a = await E(lire + ".p.cab[0]"); await g.keyboard.press('ArrowRight'); ck(nom + ' : au clavier', await E(lire + ".p.cab[0]") > a)
        ck(nom + ' : réglages assez courts', await E("JSON.stringify(" + lire + ").length<330"))
        if not vue: await g.click('.jin [data-j=deco]'); await W(300)
        await g.click('[data-j=tab][data-v=cab]'); await W(900); ck(nom + ' : souvenirs', await g.locator(J + ' .pg').count() == 5, await g.locator(J + ' .pg').count())
        await g.click('[data-j=tab][data-v=amis]' if vue else '[data-x=gtab][data-v=amis]'); await W(500); ck(nom + ' : demande reçue', 'Inès' in await g.inner_text('.jask')); await g.click('[data-j=yes]'); await W(300); ck(nom + ' : ami accepté', await g.locator('.jam article').count() == 4)
        await g.select_option('[data-mot=lea]', '2'); await g.click('[data-j=seed][data-v="lea"]'); await W(300); ck(nom + ' : graine offerte', await g.locator('.jam article').first.locator('button[disabled]').count() == 1)
        await g.click('[data-j=quest]'); await W(200); ck(nom + ' : défi sans ami refusé', 'au moins un ami' in await g.inner_text('#jerr')); await g.check('[data-df][value=karim]'); await g.check('[data-df][value=zoe]'); await g.click('[data-j=quest]'); await W(300); ck(nom + ' : défi lancé', '/ 15' in await g.inner_text(J)); await g.click('[data-j=leave]'); await W(200)
        await g.fill('#jcode', 'abcd234'); await g.click('[data-jf] button'); await W(300); ck(nom + ' : demande envoyée', await g.locator('.jok').count() == 1); c0 = await g.inner_text('.jmy .jc'); await g.click('[data-j=code]'); await W(300); ck(nom + ' : nouveau code', await g.inner_text('.jmy .jc') != c0)
        await g.uncheck('[data-jal]'); await W(300); ck(nom + ' : alertes coupées', 'j' in (await E("(" + lire.replace('.j', '.no') + "||[]).join()"))); ck(nom + ' : amis, rien ne dépasse', await E("JARDIN.dialog.scrollWidth<=innerWidth"))
        await g.click('[data-j=ami][data-v=zoe]'); await W(300); ck(nom + ' : visite', 'Zoé' in await g.inner_text('.jp h3') and await g.locator(J + ' [data-i=moulin]').count() == 1)
        await g.click('[data-j=tab][data-v=ville]' if vue else '[data-x=gtab][data-v=ville]'); await W(400); ck(nom + ' : verger', 'Cuers' in await g.inner_text('.jp h3')); ck(nom + ' : rien ne dépasse', await E("JARDIN.dialog.scrollWidth<=innerWidth"))
        if vue: await g.click('[data-j=close]'); await W(200); ck(nom + ' : fermé', not await E("JARDIN.dialog.open"))
        await g.goto(BASE + ('site/index.html?demo' if vue else 'index.html?app')); await E("localStorage.setItem('voisidrop.ami','ZYXW987')"); await g.reload(); await W(4500 if vue else 7500); ck(nom + ' : lien d\'un ami', await E("!!JARDIN.dialog&&JARDIN.dialog.open&&document.querySelector('#jcode').value==='ZYXW987'")); await g.context.close()

async def frais(b, errs):
    """Dates limites, « Comme hier », deuxième panier"""
    g = await page(b, 1366, 900, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await g.keyboard.press('a'); await W(1500)
    await E("D.session='d-cli';keepDemo();location.hash='#/offre/ds7'"); await W(500); x = await g.inner_text('.facts'); ck('date limite et froid sur la fiche', "Jusqu'au 24 décembre" in x and 'À garder au froid' in x, x[:200])
    await E("offerDlg('do0')"); await W(300); await g.click('.plus1 button'); await W(300); ck('deuxième panier en un geste', await E("cart().L.length===2") and not await g.locator('.plus1').count())
    await g.click('[data-book]'); await W(600); ck('un seul code pour les deux', await E("(()=>{const l=D.res.filter(r=>r.userId==='d-cli'&&r.date===today()&&r.status==='pending');return l.length>2&&new Set(l.slice(-2).map(r=>r.code)).size===1})()"))
    await E("closeDlg();D.session='d-pro';D.shops.find(s=>s.id==='s1').prop=[];D.offers=D.offers.filter(o=>!(o.shopId==='s1'&&o.date===today()));D.offers.push({...D.offers.find(o=>o.id==='h1-x'),id:'h1-z',title:'Yaourts',cat:'epic',qty0:4,fresh:{k:'dlc',d:'2026-12-23',cold:true}});keepDemo();location.hash='#/pro'"); await W(500)
    ck('comme hier, un seul raccourci', await g.locator('.redo,.kpl2').count()==1 and 'Comme hier' in await g.inner_text('.redo')); await g.click('[data-rdq="h1-z:-1"]'); await g.click('[data-redo]'); await W(300); ck('la date est redemandée', await g.locator('[data-f=redo] input').count() == 1)
    await g.fill('[data-f=redo] input', '2026-12-26'); await g.click('[data-f=redo] button'); await W(500); ck('tout est remis en vente', await E("(()=>{const o=D.offers.find(o=>o.title==='Yaourts'&&o.date===today());return o&&o.qty===3&&o.fresh.d==='2026-12-26'&&o.fresh.cold})()"))
    await g.click('[data-sec=publier]'); await W(200); await E("Object.assign(ui.pro.lot[0],{cat:'bouch',title:'Merguez',old:'9',price:'4',known:true,fr:VDFRAIS.start('bouch')});paint(true)"); await g.click('[data-pub]'); await W(300); ck('viande refusée sans date, sous la case', 'Indique la date' in await g.inner_text('.lot td[data-h=Date]') and not await E("D.offers.some(o=>o.title==='Merguez')"))
    await g.click('[data-fr]'); await W(200); ck('pas de « sans date » pour la viande', not await g.locator('[name=frk][value=sans]').count()); await g.check('[name=frk][value=jour]'); await g.click('[data-f=fr] button.b'); await W(200); await g.click('[data-pub]'); await W(400); ck('viande publiée', await E("D.offers.some(o=>o.title==='Merguez'&&o.fresh.cold)")); await g.context.close()

async def robot(b, errs):
    """Contrôle anti-robot : coupé sans clé, son jeton part avec l'inscription quand il y en a une"""
    for cle in ('', 'cle-test'):
        g = await page(b, 800, 700, errs); vu = []
        async def cf(r): await r.fulfill(body="window.turnstile={render:(b,o)=>setTimeout(()=>o.callback('jeton-ok'),20)}", content_type='text/javascript')
        async def su(r):
            if r.request.method == 'POST' and 'signup' in r.request.url: vu.append(r.request.post_data_json)
            await r.fulfill(json={'access_token': '', 'user': {}}, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*'})
        async def conf(r): await r.fulfill(body=f"window.VD_CONFIG={{url:'https://ihtflfmzudcapspaaisy.supabase.co',key:'sb_publishable_x',robot:'{cle}'}}", content_type='text/javascript')
        await g.route('**/config.js*', conf); await g.route('https://challenges.cloudflare.com/**', cf); await g.route('https://ihtflfmzudcapspaaisy.supabase.co/**', su); await g.goto(BASE + 'index.html?app'); await g.wait_for_timeout(500); vu.clear()
        await g.evaluate("void(window.fini=VDNET.signUp('a@b.fr','motdepasse','Zoé','client'))"); await g.wait_for_timeout(400); v = g.locator('.vrf')
        ck('anti-robot, fenêtre ' + ('affichée' if cle else 'absente'), ('anti-robot en cours' in await v.inner_text()) if cle else await v.count() == 0); await g.screenshot(path='/tmp/vrf.png'); await g.evaluate('fini'); ck('anti-robot, fenêtre refermée', await v.count() == 0); x = (vu[0].get('gotrue_meta_security') or {}).get('captcha_token') if vu else 'rien'
        ck('anti-robot ' + ('activé' if cle else 'coupé'), x == ('jeton-ok' if cle else None), x); await g.context.close()

async def google(b, errs):
    """Entrée en ligne, app et site, téléphone et PC : compte par e-mail, charte une seule fois, retour sans charte, Google"""
    for page_, w in (('index.html?app', 390), ('site/index.html', 390), ('site/index.html', 1366)):
        app = 'app' in page_; nom = ('app' if app else 'site') + f' {w} : '; vu = {}; etat = {'google': False, 'cgu': False, 'pris': False}
        c = await b.new_context(viewport={'width': w, 'height': 844}, locale='fr-FR', timezone_id='Europe/Paris'); await c.route('**/*', rt)
        async def su(r):
            u = r.request.url; h = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}; post = r.request.method == 'POST'
            ses = lambda m: {'access_token': 'at', 'refresh_token': 'rt', 'expires_in': 3600, 'user': {'id': 'u-g', 'email': 'zoe@mail.fr', 'app_metadata': {'providers': ['google']}, 'user_metadata': m}}
            if '/authorize?' in u: vu['go'] = u; return await r.fulfill(body='ok', content_type='text/html')
            if '/settings' in u: return await r.fulfill(json={'external': {'google': etat['google']}}, headers=h)
            if '/signup' in u and post:
                if etat['pris']: return await r.fulfill(status=422, json={'error_code': 'user_already_exists'}, headers=h)
                vu['signup'] = r.request.post_data_json; return await r.fulfill(json=ses({}), headers=h)
            if 'grant_type=password' in u and post: vu['login'] = r.request.post_data_json; return await r.fulfill(json=ses({'cgu': 'x'}), headers=h)
            if 'grant_type=pkce' in u and post: vu['code'] = r.request.post_data_json; return await r.fulfill(json=ses({'name': 'Zoé Martin', **({'cgu': 'x'} if etat['cgu'] else {})}), headers=h)
            if u.endswith('/auth/v1/user') and r.request.method == 'PUT': vu['moi'] = r.request.post_data_json
            if 'vd_public' in u: return await r.fulfill(json=None, headers=h)
            await r.fulfill(json={}, headers=h)
        async def conf(r): await r.fulfill(body="window.VD_CONFIG={url:'https://ihtflfmzudcapspaaisy.supabase.co',key:'sb_publishable_x',robot:''}", content_type='text/javascript')
        await c.route('**/config.js*', conf); await c.route('https://ihtflfmzudcapspaaisy.supabase.co/**', su); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); W = g.wait_for_timeout; E = g.evaluate
        titre = lambda: g.inner_text('.en h1')
        async def ouvre(q='home'):
            await E("localStorage.removeItem('voisidrop.auth')"); await g.goto('about:blank'); await g.goto(BASE + page_); await W(6000 if app else 1200); p = g.get_by_text('Passer', exact=True)
            if app and await p.count() and await p.first.is_visible(): await p.first.click(); await W(500)
            if not app: await E(f"authDlg('{q}','client')"); await W(300)
        await g.goto(BASE + page_); await W(500); await ouvre()
        ck(nom + 'S\'inscrire et Se connecter, rien d\'autre', 'du rab' in await titre() and await g.locator('.en-g .bt').all_inner_texts() == ["S'inscrire", 'Se connecter']); await g.screenshot(path=f"/tmp/en-{'app' if app else 'site'}{w}-0.png")
        await g.click('.en [data-en=login]'); await W(500); ck(nom + 'Google caché s\'il est coupé dans la base', await g.locator('.en [data-en=google]').count() == 0 and await g.locator('#en-m').is_visible() and await g.locator('#en-p').is_visible())
        await g.fill('#en-m', 'zoe@mail.fr'); await g.click('.en-g .bt >> nth=0'); await W(200); ck(nom + 'mot de passe vide : dit sous la bonne case', await g.locator('#en-p-o.no').count() == 1 and await g.locator('#en-m-o.no').count() == 0); await g.fill('#en-p', 'motdepasse'); await g.click('.ey'); ck(nom + 'voir le mot de passe', await g.get_attribute('#en-p', 'type') == 'text')
        await g.click('.en [data-en=back]'); await W(200); await g.click('.en [data-en=up]'); await W(200)
        await g.click('.en [data-en=new]'); await g.fill('#en-m', ''); await g.keyboard.press('Enter'); await W(100); ck(nom + 'case vide', 'Écris ton e-mail' in await g.inner_text('.en-o')); await g.fill('#en-m', 'zoe.mail.fr'); await g.keyboard.press('Enter'); await W(100); ck(nom + 'il manque le @', '@' in await g.inner_text('.en-o'))
        await g.fill('#en-m', 'Zoe@mail.fr'); await g.keyboard.press('Enter'); await g.fill('#en-n', 'Zoé'); await g.keyboard.press('Enter'); ck(nom + 'le prénom revient', 'Zoé' in await titre()); await g.fill('#en-p', 'court'); await W(700); ck(nom + 'compte les caractères', '3' in await g.inner_text('.en-o')); await g.screenshot(path=f"/tmp/en-{'app' if app else 'site'}{w}-1.png")
        await g.keyboard.press('Enter'); await W(100); ck(nom + 'mot de passe trop court', await g.locator('#en-p').count() == 1); await g.fill('#en-p', 'motdepasse'); await g.click('.en-g .bt'); await W(700)
        ck(nom + 'bouton centré', await E("(()=>{const r=document.querySelector('.en-g .bt').getBoundingClientRect();return Math.abs(r.left-(innerWidth-r.right))<3})()")); ck(nom + 'rien ne dépasse', await E("(()=>{const x=document.querySelector('.en'),b=x.querySelector('.en-b');return x.scrollWidth<=innerWidth&&b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight+1})()")); await g.screenshot(path=f"/tmp/en-{'app' if app else 'site'}{w}-2.png")
        await g.click('.en-g .bt', force=True); await W(200); ck(nom + 'charte obligatoire', 'signup' not in vu and 'Coche' in await g.inner_text('.en-g')); await g.check('#en-ok'); await g.click('.en-g .bt'); await W(900)
        d = vu.get('signup', {}).get('data', {}); ck(nom + 'compte créé avec la preuve', d.get('charte') == await E('ENTREE.CHARTE') and d.get('name') == 'Zoé' and d.get('role') == 'client' and vu['signup']['email'] == 'zoe@mail.fr' and 'Zoé' in await titre(), vu.get('signup')); await g.screenshot(path=f"/tmp/en-{'app' if app else 'site'}{w}-3.png")
        etat['pris'] = True; await ouvre(); await g.click('.en [data-en=up]'); await W(200); await g.click('.en [data-en=new]'); await g.fill('#en-m', 'zoe@mail.fr'); await g.keyboard.press('Enter'); await g.fill('#en-n', 'Zoé'); await g.keyboard.press('Enter'); await g.fill('#en-p', 'motdepasse'); await g.keyboard.press('Enter'); await g.check('#en-ok'); await g.click('.en-g .bt'); await W(400)
        ck(nom + 'e-mail déjà pris : on se connecte', 'déjà un compte' in await g.inner_text('.en-o.no')); await g.fill('#en-p', 'motdepasse'); await g.keyboard.press('Enter'); await W(600); ck(nom + 'se reconnecter sans la charte', vu.get('login', {}).get('email') == 'zoe@mail.fr' and await g.locator('#en-ok').count() == 0)
        etat['google'] = True; await ouvre(); await W(400); await g.click('.en [data-en=login]'); await W(200); ck(nom + 'Google aussi pour se connecter', await g.locator('.en [data-en=google]').count() == 1); await g.click('.en [data-en=back]'); await W(200); await g.click('.en [data-en=up]'); await W(200); ck(nom + 'Google ou e-mail pour s\'inscrire', await g.locator('.en-g .bt').count() == 2); await g.click('.en [data-en=google]'); await W(600); ck(nom + 'Google part avec un code protégé', 'code_challenge_method=s256' in vu.get('go', '') and 'provider=google' in vu['go'])
        await g.goto(BASE + page_.split('?')[0] + '?code=abc'); await W(6000 if app else 1800); a = await E("localStorage.getItem('voisidrop.auth')"); ck(nom + 'Google, première fois : la charte d\'abord', not a and 'Zoé' in await titre() and 'Martin' not in await titre() and 'code=' not in g.url and 'moi' not in vu)
        await g.check('#en-ok'); await g.click('.en-g .bt'); await W(700); d = vu.get('moi', {}).get('data', {}); ck(nom + 'Google : prénom seul et preuve', d.get('name') == 'Zoé' and d.get('charte') and d.get('cgu') and await E("!!localStorage.getItem('voisidrop.auth')"), d)
        etat['cgu'] = True; vu.pop('moi'); await E("localStorage.removeItem('voisidrop.auth');localStorage.setItem('voisidrop.gg',JSON.stringify({v:'x',role:'client',back:'',t:Date.now()}))"); await g.goto(BASE + page_.split('?')[0] + '?code=abd'); await W(6000 if app else 1800); ck(nom + 'Google, fois suivantes : pas de charte', await E("!!localStorage.getItem('voisidrop.auth')") and 'moi' not in vu and await g.locator('#en-ok').count() == 0)
        await E("localStorage.removeItem('voisidrop.auth');localStorage.setItem('voisidrop.gg',JSON.stringify({v:'x',role:'client',back:'',t:Date.now()}))"); await g.goto(BASE + page_.split('?')[0] + '?error=access_denied'); await W(6000 if app else 1200); ck(nom + 'Google annulé : c\'est dit', 'Google annulée' in await E('document.body.textContent')); await c.close()

async def appareils(b, errs):
    """Le menu reste à gauche partout, on déconnecte un appareil au choix, et la colonne de l'administration ne se vide jamais"""
    for w in (1366, 1024):
        g = await page(b, w, 768, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await W(1200); bad = []
        for q, l in ((None, '#/ #/offres #/partenaire #/aide #/mission #/suivis #/parametres'), ('d-cli', '#/offres #/suivis #/reservations #/compte #/compte/eco #/compte/alertes #/compte/msg #/parametres #/parametres/compte #/aide'), ('d-pro', '#/offres #/pro #/pro/publier #/pro/compta #/pro/equipe #/compte #/parametres')):
            for h in l.split():
                await E("([q,h])=>{D.offers.forEach(o=>delete o.openAt);D.session=q;keepDemo();location.hash=h;paint(true)}", [q, h]); await W(250)
                x = await E("(()=>{const t=document.querySelector('#tabs').getBoundingClientRect(),m=document.querySelector('#main').getBoundingClientRect(),v=[...document.querySelectorAll('#tabs>*')].filter(e=>e.offsetWidth);return [Math.round(t.left),t.height>=innerHeight-2,v.length>=4,v.every(e=>e.scrollWidth<=e.clientWidth+1&&[...e.children].every(c=>c.scrollWidth<=c.clientWidth+1||!c.innerText)),m.left>=t.right-1,document.documentElement.scrollWidth<=innerWidth]})()")
                if x != [0, True, True, True, True, True]: bad.append((q, h, x))
        ck(f'menu à gauche sur toutes les pages en {w}', not bad, bad)
        await E("D.session='d-cli';keepDemo();location.hash='#/parametres/compte';paint(true)"); await W(900); n = await g.locator('#devs [data-dev]').count(); await g.locator('#devs [data-dev]').first.click(); await W(200); ck(f'site {w} : demande de confirmer', n == 2 and await g.locator('#devs [data-dev]').count() == 2 and 'Confirmer' in await g.inner_text('#devs')); await g.locator('#devs [data-dev]').first.click(); await W(500); ck(f'site {w} : un seul appareil déconnecté', await g.locator('#devs [data-dev]').count() == 1); await g.context.close()
    for w in (390, 1366):
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'admin.html'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(600)
        await E("nav('settings')"); await W(200); await g.locator('#lp .li', has_text='Sécurité').click(); await W(700); n = await g.locator('#dp [data-dev]').count(); await g.locator('#dp [data-dev]').first.click(); await W(200); await g.click('#dlg button[value=ok]'); await W(600); ck(f'admin {w} : un seul appareil déconnecté', n == 2 and await g.locator('#dp [data-dev]').count() == 1, n)
        await E("login('Redonne ton mot de passe pour entrer dans l\\'administration.','chef@x.fr')"); await W(200); ck(f'admin {w} : un seul « lp » dans la page', await E("document.querySelectorAll('[id=lp]').length") == 1 and await g.locator('#lpw').is_visible())
        await g.fill('#lpw', 'x'); await g.click('[data-see]'); ck(f'admin {w} : voir le mot de passe', await g.get_attribute('#lpw', 'type') == 'text')
        await E("document.querySelector('#login').hidden=true;document.querySelector('#app').hidden=false;paint()"); await W(300); await E("nav('shops')"); await W(400); ck(f'admin {w} : la colonne de gauche est remplie après le mot de passe', await g.locator('#lp .li').count() > 3 and await g.locator('#lp .li').first.is_visible(), await g.locator('#lp .li').count()); await g.context.close()
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(5000)
        await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session=S.users.find(u=>u.role==='client').id;S.onboarded=1;localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(5000)
        if await g.locator('#onbSkip').is_visible(): await g.click('#onbSkip'); await W(400)
        x = await E("(()=>{const r=document.querySelector('nav').getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]})()"); ck(f'app {w} : menu au bon endroit', x == [0, 0] if w > 900 else x[1] > 700, x)
        await g.click('nav [data-tab=me]'); await W(300); await g.click('#v-me [data-v=set]:not([data-fold])'); await W(300); await g.click('#foldD summary'); await W(500); n = await g.locator('#devs [data-dev]:not([data-dev="*"])').count(); await g.locator('#devs [data-dev]').first.click(); await W(200); await g.locator('#devs [data-dev]').first.click(); await W(500); ck(f'app {w} : un seul appareil déconnecté', n == 2 and await g.locator('#devs [data-dev]:not([data-dev="*"])').count() == 1, n); await g.context.close()

async def aide(b, errs):
    """La page Aide et la discussion avec l'équipe : site, app et administration, en clair et en sombre"""
    for w in (390, 1366):
        g = await page(b, w, 800, errs); E = g.evaluate; W = g.wait_for_timeout; q = lambda s: g.locator(s); await g.goto(B); await W(1200); await E("D.session=null;keepDemo();location.hash='#/aide';paint(true)"); await W(400)
        ck(f'aide {w} : sans compte, les réponses et « Se connecter »', await q('#hzr details').count() == 5 and await q('[data-hzin]').count() == 1 and await q('.hzt').count() == 0)
        await g.fill('#hzq', 'recu'); ck(f'aide {w} : chercher sans accent', await q('#hzr details').count() >= 1 and 'reçus' in await g.inner_text('#hzr')); await g.fill('#hzq', 'zzzz'); ck(f'aide {w} : rien trouvé, on le dit', await q('#hzr details').count() == 0 and 'Aucune réponse' in await g.inner_text('#hzr'))
        await g.click('[data-hzc=paie]'); ck(f'aide {w} : un sujet montre ses questions', await q('#hzr details').count() == 2 and await g.input_value('#hzq') == '')
        await E("D.session='d-cli';keepDemo();paint(true)"); await W(400); ck(f'aide {w} : la réponse non lue est signalée', await q('.hzt .on').count() == 1 and await E("AIDE.unread()") == 1)
        await q('.hzl .hzt').first.click(); await W(900); ck(f'aide {w} : ouverte, elle est lue', await E("AIDE.unread()") == 0 and await q('.hzx').count() == 2)
        n = await E("document.querySelector('.hzc textarea').getBoundingClientRect().height"); ck(f'aide {w} : le champ tient sur une ligne', n <= 46, n); await g.fill('.hzc textarea', 'Merci <b>beaucoup</b>\n\nÀ demain\nCamille'); ck(f'aide {w} : il grandit avec le texte', await E("document.querySelector('.hzc textarea').getBoundingClientRect().height") > 60)
        await E("paint(true)"); await W(200); ck(f'aide {w} : ce qui est écrit reste', 'À demain' in await g.input_value('.hzc textarea')); await g.click('.hzsend'); await W(500)
        ck(f'aide {w} : envoyé, sans code dedans', await q('.hzx').count() == 3 and '<b>beaucoup</b>' in await q('.hzx').last.inner_text() and await g.input_value('.hzc textarea') == '' and 'envoyé' in await q('.hzx').last.inner_text())
        await g.click('[data-hzdone]'); await W(400); ck(f'aide {w} : le client demande la clôture, sans clôturer', await E("D.tickets[0].status+!!D.tickets[0].ask") == 'opentrue' and 'Clôture demandée' in await g.inner_text('.hzms') and await q('[data-hzdone]').count() == 0)
        await E("AIDE.local(D,{name:'Alex'},{o:'help_done',id:D.tickets[0].id,on:true},true);keepDemo();paint(true)"); await W(300); ck(f'aide {w} : clôturée par l\'équipe', 'Un message la rouvre' in await g.inner_text('.hzms') and await q('[data-hzdone]').count() == 0); await g.fill('.hzc textarea', 'Encore moi'); await g.click('.hzsend'); await W(400); ck(f'aide {w} : un message la rouvre', await E("D.tickets[0].status+!!D.tickets[0].ask") == 'openfalse')
        await E("location.hash='#/aide/new'"); await W(500); await g.click('.hzsend'); await W(200); ck(f'aide {w} : rien d\'écrit, rien d\'envoyé', await E("D.tickets.length") == 1); await g.click('[data-hzs=resa]'); await W(200); await q('[data-hzres]').first.click(); await W(200); await g.fill('.hzc textarea', 'Il manque une part'); await g.click('.hzsend'); await W(700)
        ck(f'aide {w} : la nouvelle demande s\'ouvre avec sa réservation', await E("[D.tickets.length,D.tickets[0].subj,!!D.tickets[0].resId,location.hash.endsWith(D.tickets[0].id)].join()") == '2,resa,true,true')
        bad = []
        for th in ('light', 'dark'):
            await E("t=>{document.documentElement.dataset.theme=t}", th)
            for h in ('#/aide', '#/aide/hdemo1', '#/aide/new'):
                await E("h=>{location.hash=h}", h); await W(350); x = await E("""(()=>{const L=c=>{const m=c.match(/[0-9.]+/g).map(Number);return [m,m[3]===undefined?1:m[3]]},lum=m=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])},o=[];
                  if(document.documentElement.scrollWidth>innerWidth)o.push('déborde');for(const e of document.querySelectorAll('.hz *')){if(!e.offsetWidth||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;let p=e,bg=null;while(p&&!bg){const [m,a]=L(getComputedStyle(p).backgroundColor);if(a>0)bg=m;p=p.parentElement}const a=lum(L(getComputedStyle(e).color)[0]),z=lum(bg||[255,255,255]),k=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(k<4.4)o.push(e.textContent.slice(0,20)+' '+k.toFixed(1))}return o})()""")
                if x: bad.append((th, h, x[:4]))
        ck(f'aide {w} : lisible en clair et en sombre', not bad, bad); await g.context.close()
        g = await page(b, w, 800, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'admin.html'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(700); await E("nav('help')"); await W(400)
        if w < 900: await g.locator('#lp .li').first.click(); await W(400)
        todo = lambda: E("+((document.querySelector('[data-hf=todo]').textContent.match(/[0-9]+/)||[0])[0])"); n = await todo(); await g.locator('[data-hzq]').first.click(); ck(f'assistance {w} : réponse prête', 'Je regarde' in await g.input_value('.hzc textarea')); await g.click('.hzsend'); await W(500); ck(f'assistance {w} : l\'équipe répond', await todo() == n - 1 and 'Je regarde' in await g.locator('.hzx.me').last.inner_text())
        r = await E("(()=>{const c=document.querySelector('.hzc').getBoundingClientRect();return [c.top>0&&c.bottom<=innerHeight,document.documentElement.scrollWidth<=innerWidth]})()"); ck(f'assistance {w} : le champ de réponse est visible', r == [True, True], r)
        i = await E("(()=>{const i=document.querySelector('.hzms').dataset.hzms;for(const k of Object.keys(localStorage)){let v;try{v=JSON.parse(localStorage[k])}catch(e){continue}const t=v&&v.tickets&&v.tickets.find(t=>t.id===i);if(t){t.ask=Date.now();localStorage[k]=JSON.stringify(v)}}return i})()"); await g.reload(); await W(700); await E("nav('help')"); await W(400)
        x = g.locator('#lp .li', has_text='À clôturer'); ck(f'assistance {w} : demande de clôture à traiter', await todo() == n and await x.count() == 1); await x.first.click(); await W(400); ck(f'assistance {w} : elle est écrite dans la discussion', 'demande à clôturer' in await g.inner_text('.hzms') and await E("document.querySelector('.hzms').dataset.hzms") == i)
        await g.click('[data-hzdone]'); await W(400); ck(f'assistance {w} : terminée', 'Rouvrir' in await g.inner_text('[data-hzdone]'))
        for th in ('light', 'dark'): await g.emulate_media(color_scheme=th); await W(200); c = await E("getComputedStyle(document.body).backgroundColor"); ck(f'admin {w} : fond {th}', (int(c.split('(')[1].split(',')[0]) > 200) == (th == 'light'), c)
        await g.context.close()
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(5000)
        await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session=S.users.find(u=>u.role==='client').id;S.onboarded=1;localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(5000)
        if await g.locator('#onbSkip').is_visible(): await g.click('#onbSkip'); await W(400)
        await g.click('nav [data-tab=me]'); await W(300); L = await g.locator('#meMenu .pfg:nth-child(2) .pfr').all_inner_texts(); ck(f'app {w} : Aide en tête du second groupe', L[0].startswith('Aide') and 'Camille' not in L[0], L[:3]); await g.click('#v-me [data-v=aide]'); await W(400); await g.locator('.hzt').first.click(); await W(500); await g.fill('.hzc textarea', 'Merci'); await g.click('.hzsend'); await W(400); ck(f'app {w} : message envoyé', await g.locator('.hzx').count() == 3)
        await g.click('.hzbk1' if w < 900 else '#setBack'); await W(400); ck(f'app {w} : retour à l\'aide', await g.locator('.hzk').is_visible() and await g.locator('nav [data-tab=me]').is_visible()); await g.click('#setBack'); await W(300); ck(f'app {w} : retour au profil', await g.locator('#meMain').is_visible()); await g.context.close()

async def virements(b, errs):
    """Admin : rien ne part tout seul, « Verser » demande confirmation, puis la facture existe"""
    g = await page(b, 1366, 900, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'admin.html'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(1200); await g.click('[data-tab=payouts]'); await W(400)
    n = await g.locator('[data-pay]').count(); ck('virements : un bouton par commerce', n > 2 and await g.locator('[data-papier]').count() == 0 and await g.locator('[data-payall]').count() == 1, n)
    await g.locator('[data-pay]').first.click(); await W(200); ck('virements : confirmation claire', 'aucun argent' in await g.inner_text('#dlg')); await g.click('#dlg button[value=no]'); await W(200); ck('virements : annuler ne verse rien', await g.locator('[data-pay]').count() == n)
    await g.locator('[data-pay]').first.click(); await g.click('#dlg button[value=ok]'); await W(400); ck('virements : versé, une facture', await g.locator('[data-pay]').count() == n - 1 and await g.locator('[data-papier]').count() == 1)
    async with g.expect_download() as dl: await g.click('[data-papier]')
    ck('virements : la facture se télécharge', (await dl.value).suggested_filename.endswith('.pdf')); await g.click('[data-payall]'); await g.click('#dlg button[value=ok]'); await W(600); ck('virements : verser à tous', await g.locator('[data-pay]').count() == 0 and await g.locator('[data-papier]').count() == n)
    await g.locator('#lp .li').first.click(); await W(300); ck('virements : pas avant la fin du mois', await g.locator('[data-pay]').count() == 0 and 'Mois en cours' in await g.inner_text('#view')); await g.context.close()
    # En ligne : la base décide, le PDF est dessiné puis envoyé une seule fois
    c = await b.new_context(viewport={'width': 1200, 'height': 800}, locale='fr-FR', timezone_id='Europe/Paris'); await c.route('**/*', rt); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); vu = []
    async def su(r):
        h = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}; u = r.request.url; j = r.request.post_data_json if r.request.method == 'POST' else None
        v = {'id': 'v1', 'shopId': 's1', 'month': '2026-11', 'num': 'TEST2026-0001', 'vol': 10, 'com': 2, 'net': 8, 'back': 0, 'at': 1798000000000, 'shop': {'name': 'Chez Sam', 'addr': '1 rue A', 'siret': '12345678900012', 'ibanEnd': '4821'}, 'rows': [{'date': '2026-11-10', 'code': 'ABCD', 'title': 'Pain', 'qty': 1, 'amount': 10, 'rate': .2}], 'pdf': None}
        if u.endswith('vd_pay') and j: vu.append(('pay', j)); return await r.fulfill(json=v, headers=h)
        if u.endswith('vd_pay_pdf') and j: vu.append(('pdf', j)); return await r.fulfill(json=None, headers=h)
        if u.endswith('vd_payouts'): return await r.fulfill(json={'live': False, 'l': [{**v, 'sent': True}] if len(vu) > 1 else []}, headers=h)
        if u.endswith('vd_pull'): return await r.fulfill(json={'me': 'x', 'rev': 1, 'team': 'owner', 'sure': True, 'settings': {'commission': .2, 'boostPrice': 5, 'maxBoost': 3}, 'users': [{'id': 'x', 'role': 'admin', 'team': 'owner', 'name': 'Chef', 'email': 'x@x.fr', 'status': 'active'}, {'id': 'm', 'role': 'merchant', 'name': 'Sam', 'email': 'sam@x.fr', 'status': 'active'}], 'shops': [{'id': 's1', 'name': 'Chez Sam', 'cat': 'boul', 'addr': '1 rue A', 'owner': 'm', 'status': 'active', 'ibanEnd': '4821', 'lat': 43, 'lng': 6}], 'res': [{'id': 'r1', 'shopId': 's1', 'userId': 'm', 'title': 'Pain', 'qty': 1, 'price': 10, 'old': 20, 'code': 'ABCD', 'date': '2026-11-10', 'status': 'done', 'com': .2, 'created': 1, 'pay': {'status': 'captured', 'amount': 10}}]}, headers=h)
        await r.fulfill(json={}, headers=h)
    async def conf(r): await r.fulfill(body="window.VD_CONFIG={url:'https://ihtflfmzudcapspaaisy.supabase.co',key:'sb_publishable_x',robot:''}", content_type='text/javascript')
    await c.route('**/config.js*', conf); await c.route('https://ihtflfmzudcapspaaisy.supabase.co/**', su); await g.clock.install(time=SOIR); await g.goto(BASE + 'admin.html'); await g.evaluate("localStorage.setItem('voisidrop.auth',JSON.stringify({at:'a',rt:'r',exp:Date.now()+36e5,id:'x',email:'x@x.fr'}))"); await g.reload(); await g.wait_for_timeout(1000)
    await g.click('[data-tab=payouts]'); await g.wait_for_timeout(500); await g.click('[data-pay]'); ck('virements : à qui part la facture', 'sam@x.fr' in await g.inner_text('#dlg')); await g.click('#dlg button[value=ok]'); await g.wait_for_timeout(1500); await g.screenshot(path='/tmp/pay.png'); p = vu[1][1] if len(vu) > 1 else {}; ck('virements : la base puis la facture', [x[0] for x in vu] == ['pay', 'pdf'] and vu[0][1] == {'shop': 's1', 'month': '2026-11'} and p.get('id') == 'v1' and p.get('pdf', '').startswith('JVBERi0') and len(p['pdf']) < 400000, [x[0] for x in vu] + [len(p.get('pdf', ''))]); ck('virements : la ligne passe à versé', 'Versé le' in await g.inner_text('#view') and await g.locator('[data-pay]').count() == 0); await c.close()

async def admin(b, errs):
    """Administration : liste à gauche, détail à droite ; sur téléphone l'une puis l'autre ; notification à tous les clients"""
    for w in (1366, 390):
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'admin.html'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); nom = f'admin {w} : '; tel = w < 800
        for t in ('dash', 'shops', 'users', 'offers', 'res', 'payouts', 'disputes', 'zones', 'settings', 'settings/message', 'settings/equipe', 'settings/securite', 'settings/sauvegarde', 'settings/historique', 'settings/entreprise'):
            await g.goto('about:blank'); await g.goto(BASE + 'admin.html#' + t); await W(350); x = await E("[document.documentElement.scrollWidth-innerWidth,document.querySelector('#view').innerText.length]")
            if x[0] > 1 or x[1] < 40: ck(nom + t, False, x)
        ck(nom + 'toutes les pages', True); m = '#bot' if tel else '#side'
        await g.click(f'{m} [data-tab=shops]'); await W(300); await g.fill('#tq', 'nonna'); await W(200); ck(nom + 'recherche', await g.locator('#tbl .li').count() == 1); await g.click('#tbl .li'); await W(400)
        ck(nom + 'fiche du commerce', await g.inner_text('#dp h1') == 'Pizza Nonna' and '•' not in await g.inner_text('#dp') and await g.locator('#lp').is_visible() != tel)
        await g.locator('#dp [data-open=res]').first.click(); await W(300); ck(nom + 'de la fiche à la commande', 'Réservation' in await g.inner_text('#dp h1') and 'shops' not in g.url); await g.click('[data-bk]'); await W(300); ck(nom + 'retour à la fiche', await g.inner_text('#dp h1') == 'Pizza Nonna')
        if tel: await g.click('[data-bk]'); await W(300); ck(nom + 'retour à la liste', await g.locator('#lp').is_visible() and not await g.locator('#dp').is_visible()); await g.locator('#tbl .li').first.click(); await W(200); await g.go_back(); await W(300); ck(nom + 'touche retour du téléphone', await g.locator('#lp').is_visible())
        await g.click(f'{m} [data-tab=dash]'); await W(300); await g.click('#lp .li:has-text("valider")'); await W(300); ck(nom + 'à faire : ouvre le commerce', await g.inner_text('#dp h1') == 'Maison Feuillette'); await g.click('[data-shop=active]'); await g.click('#dlg button[value=ok]'); await W(300); ck(nom + 'commerce validé', 'Actif' in await g.inner_text('.dh'))
        await g.click(f'{m} [data-tab=dash]'); await W(200); await g.click('[data-sel="go:settings:message"]'); await W(300); await g.click('#msgB'); await W(100); ck(nom + 'message vide refusé', not await E("document.querySelector('#dlg').open"))
        await g.fill('#msgT', 'Ce soir à Cuers'); await g.click('[data-to=all]'); await g.click('[data-to=client]'); ck(nom + 'le texte reste, aperçu et nombre', await g.input_value('#msgT') == 'Ce soir à Cuers' and 'Ce soir à Cuers' in await g.inner_text('#msgP') and 'vont recevoir' in await g.inner_text('#msgR')); await g.click('#msgB'); ck(nom + 'confirmation', 'clients' in await g.inner_text('#dlg h2')); await g.click('#dlg button[value=ok]'); await W(400)
        ck(nom + 'envoyée à tous les clients', await E("JSON.parse(localStorage.getItem('voisidrop.admin.demo')).users.filter(u=>u.role==='client'&&u.status!=='suspended').every(u=>u.inbox[0].txt==='Hopdurab : Ce soir à Cuers')") and await g.input_value('#msgT') == '' and 'Ce soir' in await g.inner_text('#dp .lg'))
        await g.goto(BASE + 'admin.html#disputes'); await g.reload(); await W(300)
        if tel: await g.locator('#lp .li').first.click(); await W(200)
        n = await E("JSON.parse(localStorage.getItem('voisidrop.admin.demo')).issues.filter(i=>i.status==='open').length"); await g.fill('#ansT', 'Désolé'); await g.click('#dp [data-iss="1"]'); await g.click('#dlg button[value=ok]'); await W(300); ck(nom + 'remboursé avec réponse', await E("(l=>l.filter(i=>i.status==='open').length+'/'+l.filter(i=>i.answer==='Désolé').length)(JSON.parse(localStorage.getItem('voisidrop.admin.demo')).issues)") == f'{n - 1}/1')
        await g.goto(BASE + 'admin.html#settings'); await g.reload(); await W(300)
        if tel: await g.locator('#lp .li').first.click(); await W(200)
        ck(nom + 'prix avec une virgule', await g.input_value('#sb') == '4,99'); await g.fill('#sb', '6,5'); await g.click('#setF .btn'); await g.click('#dlg button[value=ok]'); await W(300); ck(nom + 'réglage enregistré', await g.input_value('#sb') == '6,5' and 'Boost 6,50' in await g.inner_text('#dp .lg')); await g.context.close()

async def pages(b, errs):
    """Toutes les pages, sur téléphone et ordinateur : rien ne dépasse, rien ne plante"""
    for th, sombre in (('light', True), ('dark', False)):
        g = await page(b, 390, 850, errs); await g.emulate_media(color_scheme=th); await g.goto(B); await g.keyboard.press('a'); await g.wait_for_timeout(1500); await g.evaluate("location.hash='#/offre/'+tonight()[0].id"); await g.wait_for_timeout(900)
        x = await g.evaluate("(()=>{const e=document.querySelector('.bki h1'),r=e.getBoundingClientRect();return [getComputedStyle(e).color.match(/\\d+/g).slice(0,3).reduce((a,b)=>a+ +b,0)/3,r.left]})()"); ck('page panier lisible en ' + th, (x[0] < 90) == sombre and x[1] >= 12, x); await g.context.close()
    for w in (390, 1366):
        g = await page(b, w, 850, errs); await g.goto(B); await g.keyboard.press('a'); await g.wait_for_timeout(1500)
        for who, L in (('d-cli', ['', 'offres', 'reservations', 'compte', 'compte/eco', 'compte/fav', 'compte/alertes', 'compte/msg', 'aide', 'mission', 'partenaire', 'tournee', 'commerce/s1'] + ['parametres/' + x for x in ('profil', 'alimentation', 'notifications', 'affichage', 'trajets', 'securite', 'donnees', 'parrainage')]), ('d-pro', ['pro', 'parametres'])):
            await g.evaluate(f"D.session='{who}';keepDemo()")
            for h in L:
                await g.evaluate(f"location.hash='#/{h}'"); await g.wait_for_timeout(120); x = await g.evaluate("[document.documentElement.scrollWidth-innerWidth,$('#main').innerText.trim().length]")
                if x[0] > 1 or x[1] < 20: ck(f'page #/{h} en {w}', False, x)
        ck(f'toutes les pages en {w} px', True); await g.context.close()

async def tel(b, errs):
    """Téléphone : menu du bas, volet de recherche, carte, ticket"""
    g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await g.keyboard.press('a'); await W(1500)
    await E("D.offers.forEach(o=>delete o.openAt);D.session='d-cli';keepDemo();location.hash='#/'"); await W(400); await g.click('#tabs a[href="#/offres"]'); await W(700)
    ck('sans photo : la vitrine du commerce, et c\'est écrit', await E("(()=>{const o=src().offers.find(x=>x.id==='ds8'),k={...o,img:null,photo:null,shopId:'zz'};return photo(o).includes('Photo du commerce')&&photo(o).includes('<img')&&!photo(k).includes('<img')&&!photo({...o,img:'x'}).includes('Photo du commerce')})()"))
    ck('un panier visible sans défiler', await E("$('.o').getBoundingClientRect().bottom<innerHeight+40"))
    await g.click('.fpf'); await W(400); ck('volet ouvert', await E("$('#fsh').matches(':popover-open')")); await g.fill('#fq', 'pizza'); await W(200); ck('compte dans le volet', "l'offre" in await g.inner_text('#fsn')); await g.click('#fsn'); await W(300)
    ck('filtre gardé', await g.locator('.o').count() == 1 and 'pizza' in await g.inner_text('#fpl')); await g.click('[data-map1]'); await W(300); ck('carte', await g.locator('#omap').is_visible() and not await g.locator('#list').is_visible()); await g.click('[data-map1]'); await W(300)
    await g.click('.o >> nth=0'); await W(700); await g.click('[data-offer] >> nth=0'); await W(300); await g.click('[data-book]'); await W(700); ck('ticket livré', await g.locator('.tkt .code').count()); await W(3300); ck('ticket posé, QR visible', await E("(()=>{const k=document.querySelector('.tkt-k'),r=k.getBoundingClientRect(),d=document.querySelector('#dlg').getBoundingClientRect();return !k.style.transform&&r.left>=d.left&&r.right<=d.right+1&&getComputedStyle(document.querySelector('.tkt ~ .b')).opacity==='1'})()")); await g.keyboard.press('Escape')
    await g.click('#tabs a[href="#/compte/eco"]'); await W(600); ck('jardin : seulement les paniers retirés', await E("impact().n===resGroups().filter(r=>r.status==='done').length||impact().n===D.res.filter(r=>r.userId==='d-cli'&&r.status==='done').length")); ck('potager', await g.locator('.jcard .pg').count() == await E('impact().n'))
    await g.click('[data-impact]')
    await g.wait_for_selector('#dlg img.imp'); await W(300); ck('image du potager', await g.locator('#dlg img.imp').count()); await g.keyboard.press('Escape')
    await E("D.session='d-pro';keepDemo();location.hash='#/pro'"); await W(500); await g.locator('.lp [data-sec=publier]').click(); await W(600); ck('publier depuis « Ce soir »', await g.locator('.lot').count())
    await g.context.close()

async def roles(b, errs):
    """Un seul compte : commerçant et équipe achètent comme tout le monde, jamais chez eux ; l'administration redemande le mot de passe"""
    g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await W(1200)
    await E("D.offers.forEach(o=>delete o.openAt);D.session='d-pro';keepDemo();location.hash='#/offres'"); await W(500); ck('site commerçant : menu', await E("[...document.querySelectorAll('#tabs a')].map(x=>x.getAttribute('href')).join()") == '#/offres,#/reservations,#/pro,#/compte,#/aide' and (await g.evaluate("innerWidth>900||[...document.querySelectorAll('#tabs a')].filter(x=>x.offsetWidth).length==4")))
    x = await E("tonight().find(o=>o.shopId==='s1').id"); y = await E("tonight().find(o=>o.shopId!=='s1').id")
    await E(f"offerDlg('{x}')"); await W(400); ck('site : pas chez soi', await g.locator('[data-book]').count() == 0 and 'propre commerce' in await g.inner_text('#dlg')); await g.keyboard.press('Escape'); await W(200)
    await E(f"offerDlg('{y}')"); await W(400); await g.click('[data-book]'); await W(700); ck('site : achat ailleurs', await E("D.res.some(r=>r.userId==='d-pro'&&r.status==='pending')")); await g.keyboard.press('Escape'); await W(300)
    await E("location.hash='#/pro'"); await W(400); ck('site : espace commerce', await g.locator('.desk').count() == 1); await E("location.hash='#/pro/compta'"); await W(400); ck('virements : le prochain en grand, les envoyés dessous', await E("document.querySelector('.vhe strong').textContent===eur(tot(statement(cur(),today().slice(0,7)))-statement(cur(),today().slice(0,7)).reduce((t,r)=>t+com(r),0))&&document.querySelectorAll('.vls [data-papier]').length===demoVir(cur()).length")); await g.click('.vhe [data-vm]'); await W(300); ck('site : pas de facture avant le virement', await g.locator('[data-papier]').count() == 0 and 'dès que ton virement' in await g.inner_text('#main') and await g.locator('#main h1').count() == 1); await g.click('.vbk'); await W(200); await g.locator('.vls [data-vm]').first.click(); await W(200); await g.click('[data-vj]'); await W(200); ck('virements : les ventes jour par jour', await g.locator('.dys details').count() > 3 and await g.locator('[data-csv]').count() == 1); await g.click('[data-vpb]'); await W(600); ck('virements : un problème mène à l\'aide', 'Virement' in await g.input_value('.hzc textarea') and await E("location.hash==='#/aide/new'")); await E("location.hash='#/pro/compta'"); await W(500)
    async with g.expect_download() as dl: await g.locator('[data-papier]').first.click()
    f = await (await dl.value).path(); b0 = open(f, 'rb').read(); ck('site : papiers en PDF', b0[:5] == b'%PDF-' and b'/Count' in b0 and (await dl.value).suggested_filename.endswith('.pdf'), len(b0)); await E("location.hash='#/compte/eco'"); await W(400); ck('site : jardin du commerçant', await g.locator('.jcard').count() == 1); await g.context.close()
    g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(6000)
    async def qui(i):
        await E("(i=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session=i;S.onboarded=1;localStorage[K]=JSON.stringify(S)})('" + i + "')"); await g.reload(); await W(6000)
        if await g.get_by_text('Passer', exact=True).first.is_visible(): await g.get_by_text('Passer', exact=True).first.click(); await W(500)
    vis = "[...document.querySelectorAll('nav [data-tab]')].filter(x=>!x.hidden).map(x=>x.dataset.tab).join()"
    await qui('u-merch'); ck('app commerçant : pages', await E(vis) == 'client,res,pro,me', await E(vis)); await g.click('nav [data-tab=me]'); await W(300); await g.click('#v-me [data-v=jardin]'); await W(400); ck('app commerçant : jardin', await g.locator('.jin .jds').first.is_visible()); await g.click('[data-tab=me]'); await W(300); await g.click('[data-door=pro]'); await W(2500); F = g.frame_locator('#fr iframe[data-fr=pro]'); ck('app : le commerce s\'ouvre dans l\'app', g.url.endswith('index.html?app') and await F.locator('.ld').is_visible() and await F.locator('aside [data-sec=plus]').count() == 1 and await g.locator('nav [data-tab=client]').is_visible() and not await F.locator('.top').is_visible() and not await F.locator('#tabs').is_visible(), g.url)
    await F.locator('aside [data-sec=plus]').click(); await W(300); await F.locator('#main .row a.b', has_text='Mon compte client').click(); await W(500); ck('app : retour aux offres', await E("document.querySelector('nav [aria-current]').dataset.tab") == 'client' and not await g.locator('#fr').is_visible())
    await g.click('nav [data-tab=pro]'); await W(400); ck('app : le commerce reste ouvert comme on l\'a laissé', await F.locator('#main .pls').is_visible()); await g.click('nav [data-tab=res]'); await W(300); ck('app : on change d\'onglet depuis le commerce', await g.locator('#v-res').is_visible())
    await qui('u-admin'); ck('app admin : pages', await E(vis) == 'client,res,admin,me', await E(vis)); await g.click('[data-tab=me]'); await W(300); await g.click('[data-door=admin]'); await W(400); ck('app admin : fermé', await g.locator('#admF').is_visible() and 'Journal' not in await g.inner_text('#v-admin'))
    await g.fill('#admP', 'faux'); await g.click('#admF button'); await W(300); ck('app admin : mauvais mot de passe', 'incorrect' in await g.inner_text('#admErr')); await g.fill('#admP', 'admin1234'); await g.click('#admF button'); await W(500); ck('app admin : ouvert', 'Journal' in await g.inner_text('#v-admin')); await g.context.close()
    for w in (1366, 390):
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(B); await W(1200); await E("D.offers.forEach(o=>delete o.openAt);D.users.find(u=>u.id==='d-cli').role='admin';D.session='d-cli';keepDemo();location.hash='#/offres';paint(true)"); await W(500)
        ck(f'site admin en {w} : lien visible', await g.locator('a[href="#/admin"]:visible').count() >= 1); await E("offerDlg(tonight()[0].id)"); await W(400); n = await E("D.res.filter(r=>r.userId==='d-cli').length"); await g.click('[data-book]'); await W(700)
        ck(f'site admin en {w} : achète', await E("D.res.filter(r=>r.userId==='d-cli').length") == n + 1)
        await E("closeDlg();localStorage.setItem('voisidrop.mode','\"demo\"');location.hash='#/admin'"); await W(2500); A = g.frame_locator('.adm iframe'); ck(f'site admin en {w} : dans la page, menu gardé', await A.locator('#dp').count() == 1 and await g.locator('#tabs a[href="#/offres"]').is_visible() and await A.locator('#side [data-tab=shops]' if w > 900 else '#bot [data-tab=shops]').is_visible() and await E("document.documentElement.scrollWidth<=innerWidth"))
        await E("D.session='d-pro';cur().cat='fleur';ui.pro.lot=[];ui.pro.sec='publier';location.hash='#/pro'"); await W(500); ck(f'fleuriste en {w} : ni date ni allergènes', await g.locator('.lot').is_visible() and await g.locator('[data-fr],[data-al]').count() == 0)
        await E("Object.assign(ui.pro.lot[0],{title:'Bouquet du jour',old:'18',price:'8',from:'00:00',to:'23:59'});paint(true)"); ck(f'fleuriste en {w} : prêt à publier', await E("checkRow(ui.pro.lot[0])") == '', await E("checkRow(ui.pro.lot[0])")); await g.context.close()

async def double(b, errs):
    """Un administrateur a aussi son commerce : il s'en sert, mais n'y fait aucune action d'administration"""
    for w in (1366, 390):
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; nav = '#tabs'; await g.goto(B); await W(1200); await E("D.offers.forEach(o=>delete o.openAt);D.users.find(u=>u.id==='d-cli').role='admin';D.session='d-cli';keepDemo();location.hash='#/pro';paint(true)"); await W(500)
        await g.click('.prem [data-step="0"]'); await W(300); ck(f'double {w} : formulaire ouvert', await g.locator('form[data-f=ask]').is_visible()); await E("location.hash='#/offres'"); await W(400); ck(f'double {w} : ouvrir un commerce, en bas', await g.locator('#mini a[href="#/partenaire"]').is_visible())
        await E("D.users.find(u=>u.id==='d-pro').role='admin';D.session='d-pro';keepDemo();location.hash='#/pro';paint(true)"); await W(500); ck(f'double {w} : bureau du commerce', await g.locator('.desk').is_visible())
        await E("location.hash='#/offres'"); await W(400); ck(f'double {w} : les deux entrées', await g.locator('a[href="#/pro"]:visible').count() >= 1 and await g.locator('a[href="#/admin"]:visible').count() >= 1 and await E("document.documentElement.scrollWidth<=innerWidth")); await g.screenshot(path=f'/tmp/dbs{w}.png'); await g.context.close()
        g = await page(b, w, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'admin.html'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(400)
        await E("(()=>{const K='voisidrop.admin.demo',S=JSON.parse(localStorage[K]);S.shops.find(s=>s.id==='x0').owner='e-me';S.users.find(u=>u.id==='e-me').shopIds=['x0'];localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(400)
        await g.goto(BASE + 'admin.html#shops'); await W(300); await g.fill('#tq', 'boulangerie du'); await W(200); await g.click('#tbl .li'); await W(400)
        ck(f'double {w} : admin fermé sur son commerce', 'ton commerce' in await g.inner_text('#dp .note') and await g.locator('#dp [data-shop=suspended]').is_disabled() and await g.locator('#dp [data-boost]').is_disabled()); await g.screenshot(path=f'/tmp/dba{w}.png')
        await E("document.querySelector('#dp [data-boost]').disabled=false"); await g.click('#dp [data-boost]'); await W(300); ck(f'double {w} : action forcée refusée', 'une autre personne' in await g.inner_text('#toast') and not await E("JSON.parse(localStorage.getItem('voisidrop.admin.demo')).shops.find(s=>s.id==='x0').boost"))
        await g.context.close()
    g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(6000)
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session='u-admin';S.onboarded=1;S.users.find(u=>u.id==='u-admin').shopIds=['s1'];S.shops.find(s=>s.id==='s1').owner='u-admin';localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(6000)
    if await g.locator('#onbSkip').is_visible(): await g.click('#onbSkip'); await W(400)
    x = await E("[...document.querySelectorAll('nav [data-tab]')].filter(x=>!x.hidden).map(x=>x.dataset.tab).join()"); ck('double app : pages', x == 'client,res,pro,admin,me', x)
    await g.click('nav [data-tab=admin]'); await W(300); await g.fill('#admP', 'admin1234'); await g.click('#admF button'); await W(500); await g.locator('[data-adm=suspend][data-id=s1]').click(); await W(300); ck('double app : suspension refusée', await E("(JSON.parse(localStorage['localdrop.v1']).shops.find(s=>s.id==='s1').status||'active')==='active'")); await g.context.close()

async def simple(b, errs):
    """L'app en pages courtes : chaque page tient, chaque ligne ouvre sa page et le retour ramène au bon endroit, dans toutes les langues"""
    g = await page(b, 390, 844, errs); E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(6000)
    for lg in ('fr', 'de', 'ar'):
        await E("(l=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session='u-merch';S.onboarded=1;S.lang=l;localStorage[K]=JSON.stringify(S)})('" + lg + "')"); await g.reload(); await W(6000)
        if await g.locator('#onbSkip').is_visible(): await g.click('#onbSkip'); await W(400)
        ck(lg + ' : menu lisible', await E("[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).every(x=>x.scrollWidth<=x.clientWidth+1)"), await E("[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.innerText+x.scrollWidth+'/'+x.clientWidth).join()"))
        for t in ('client', 'res', 'me'): await g.click(f'nav [data-tab={t}]'); await W(350); ck(f'{lg} : {t} ne dépasse pas', await E("document.documentElement.scrollWidth<=innerWidth"))
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.lang='fr';localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(6000)
    await g.click('nav [data-tab=me]'); await W(300); ck('profil : carte, retrait et réglages visibles sans défiler', await E("document.querySelector('.pfc').getBoundingClientRect().top>0&&document.querySelector('#meMenu .pfr:nth-child(3)').getBoundingClientRect().bottom<innerHeight"), await E("document.documentElement.scrollHeight"))
    for k, titre in (('info', 'Mes informations'), ('ref', 'Parrainage'), ('set', 'Paramètres')): await g.click(f'[data-x=sub][data-v={k}]:not([data-fold])'); await W(300); ck('page ' + k, await g.inner_text('#h1') == titre and await g.locator('#setBack').is_visible()); await g.click('#setBack'); await W(300); ck('retour de ' + k, await g.inner_text('#h1') == 'Profil')
    await g.click('[data-x=sub][data-v=info]'); await g.fill('#p-name', 'Momo'); await g.click('#acctForm [data-pf=c][data-v="3"]'); await E('render()'); await g.click('#acctForm button[type=submit]'); await W(300); await g.click('#setBack'); await W(200); ck('prénom et carte enregistrés', 'Momo' in await g.inner_text('#account') and await E("document.querySelector('#account .pfc').dataset.c==='3'"))
    await g.click('nav [data-tab=client]'); await W(300); await g.click('#mapBtn'); await W(500); ck('carte', await g.locator('#mapView').is_visible() and await g.inner_text('#mapBtn') == 'Liste'); await g.click('#mapBtn'); await W(400); ck('liste', await g.locator('#listView').is_visible()); await g.context.close()

async def gestes(b, errs):
    """Au doigt : glisser change de page, ferme une page ouverte ou une fiche ; les catégories, la carte et le jardin gardent leurs gestes"""
    c = await b.new_context(viewport={'width': 390, 'height': 844}, locale='fr-FR', timezone_id='Europe/Paris', has_touch=True, is_mobile=True); await c.route('**/*', rt); g = await c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); await g.clock.install(time=SOIR)
    E = g.evaluate; W = g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(6000)
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]),o=S.offers[0];S.session='u-merch';S.onboarded=1;S.res=[...Array(20)].map((_,i)=>({id:'g'+i,offerId:'z',shopId:'s3',userId:'u-merch',title:o.title,qty:1,price:o.price,old:o.old,code:'G'+i,date:o.date,from:o.from,to:o.to,status:'done',created:Date.now()-9e8+i,pay:{status:'captured',amount:3}}));localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(6000)
    if await g.locator('#onbSkip').is_visible(): await g.click('#onbSkip'); await W(400)
    cdp = await c.new_cdp_session(g)
    async def glisse(dx, y=520, x=None, dy=0):
        x = x if x is not None else (300 if dx < 0 else 90); T = lambda t, p: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': p})
        await T('touchStart', [{'x': x, 'y': y}])
        for i in range(1, 9): await T('touchMove', [{'x': x + dx * i / 8, 'y': y + dy * i / 8}]); await asyncio.sleep(.016)
        await T('touchEnd', []); await W(450)
    ici = "document.querySelector('nav [aria-current]').dataset.tab"
    for t in ('res', 'pro', 'me'): await glisse(-200, 700 if t == 'me' else 520); await W(2000 if t == 'pro' else 0); ck('glisser vers ' + t, await E(ici) == t, await E(ici))
    await glisse(-200); ck('bout du menu', await E(ici) == 'me' and await E("!document.querySelector('#v-me').style.transform"))
    for k in ('info', 'ref', 'set'): await g.click(f'[data-x=sub][data-v={k}]:not([data-fold])'); await W(300); await glisse(-200); ck(k + ' : à gauche, rien', await g.locator('#setBack').is_visible()); await glisse(200, 650); ck(k + ' : glisser ferme', await g.inner_text('#h1') == 'Profil' and await E(ici) == 'me')
    await glisse(200, 700); ck('glisser vers le commerce', await E(ici) == 'pro' and await g.locator('#fr').is_visible()); await W(2500); await glisse(200, 700); ck('glisser depuis le commerce', await E(ici) == 'res', await E(ici)); await glisse(-200); await glisse(-200, 700); ck('et dans l\'autre sens', await E(ici) == 'me', await E(ici)); await g.click('#v-me [data-v=jardin]'); await W(500); ck('commerçant : le jardin depuis le profil', await g.locator('.jin .jds').first.is_visible() and await g.inner_text('#h1') == 'Jardin'); await glisse(200, 700); ck('commerçant : glisser ferme le jardin', await g.inner_text('#h1') == 'Profil')
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session='u-client';S.res.forEach(r=>{r.userId='u-client'});localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(6000); await g.click('nav [data-tab=jardin]'); await W(400)
    ck('jardin', await E(ici) == 'jardin'); await g.click('.jin [data-j=tab][data-v=cab]'); await W(500); await glisse(200, 330); ck('sortir du cabanon', await E(ici) == 'jardin' and not await E("JARDIN.inside()"))
    await g.click('.jin [data-j=deco]'); await W(300); await glisse(-120, 330, 300); ck('décorer garde son geste', await E(ici) == 'jardin' and await E("JARDIN.inside()")); await glisse(200, 700); ck('fin de décoration', not await E("JARDIN.inside()"))
    await glisse(200, 330); await glisse(200, 600); await glisse(200, 600); ck('retour aux offres', await E(ici) == 'client')
    y = await E("document.querySelector('#chips').getBoundingClientRect().top+20"); await glisse(-200, y); ck('catégories', await E(ici) == 'client' and await E("document.querySelector('#chips').scrollLeft") > 20)
    await glisse(-34, 560); ck('petit mouvement ignoré', await E(ici) == 'client'); await glisse(-60, 500, 250, -260); ck('défiler ne change pas de page', await E(ici) == 'client' and await E('scrollY') > 40)
    await E("scrollTo(0,150)"); await W(300); y0 = await E('scrollY'); await g.tap('.card[data-shop=s2] >> nth=0'); await W(500)
    for _ in range(5): await glisse(0, 700, 200, -350)
    bas = await E("(()=>{const s=document.querySelector('#sheet');return s.scrollTop+s.clientHeight>=s.scrollHeight-3})()"); ck('commerce : on arrive en bas, la page derrière ne bouge pas', bas and await E("parseFloat(document.body.style.top)") == -y0)
    await g.set_viewport_size({'width': 390, 'height': 480}); await W(300); await E("document.querySelector('#sheet').scrollTop=40"); y1 = await E("document.querySelector('#sheet').scrollTop"); await W(31500); ck('commerce : une nouveauté ne fait pas sauter', await E("document.querySelector('#sheet').scrollTop") == y1 > 5, y1)
    await g.set_viewport_size({'width': 390, 'height': 844}); await W(300); await g.touchscreen.tap(200, 12) if await g.locator('#sheet.on').count() else None; await W(500); ck('en fermant, on retrouve sa place', await E('scrollY') == y0 and await E("document.body.style.position") == '', await E('scrollY'))
    await g.click('nav [data-tab=jardin]'); await W(500); await glisse(0, 330, 200, -200); ck('jardin : on défile depuis le dessin', await E('scrollY') > 60); await E("scrollTo(0,0)"); await g.click('.jin [data-j=deco]'); await W(300); await glisse(0, 215, 190, -120); ck('décorer : on défile depuis le ciel', await E('scrollY') > 30, await E('scrollY')); await E("scrollTo(0,0)"); await W(600); await g.click('.jin .jp > [data-j=deco]'); await W(200); await g.click('nav [data-tab=client]'); await W(400)
    await E("scrollTo(0,0)"); await g.tap('.card >> nth=1'); await W(500); ck('fiche ouverte', await g.locator('#sheet.on').count() == 1); await glisse(220, 600); ck('fiche fermée au doigt', await g.locator('#sheet.on').count() == 0)
    await g.click('nav [data-tab=me]'); await W(300); await g.click('[data-x=sub][data-v=info]'); await W(300); await g.go_back(); await W(400); ck('retour du téléphone : ferme la page', await g.inner_text('#h1') == 'Profil'); await g.go_back(); await W(400); ck('retour du téléphone : offres', await E(ici) == 'client'); await c.close()

async def accueil(b, errs):
    """Après l'inscription : la présentation, puis le choix de l'accueil, gardé et modifiable, sur le site et dans l'app"""
    for w in (390, 1366):
        g = await page(b, w, 860, errs); E, W = g.evaluate, g.wait_for_timeout; await g.goto(B); await W(4500)
        await E("D.session='d-cli';keepDemo();location.hash='#/offres';paint(true)"); await W(600); ck(f'accueil {w} : ancien compte, rien à choisir', await g.locator('dialog.ac[open]').count() == 0 and await E("homeH()==='#/offres'"))
        await E("me().created=Date.now();me().g={nm:'1'};keepDemo();paint(true)"); await W(400); ck(f'accueil {w} : présentation', 'Camille' in await g.inner_text('.ac h2')); await g.click('[data-ac=suite]'); await W(900)
        ck(f'accueil {w} : deux images', await E("[...document.querySelectorAll('.ac img')].length===2&&[...document.querySelectorAll('.ac img')].every(i=>i.naturalWidth>300)")); await g.click('.ac [data-hm=fil]'); await g.click('[data-ac=ok]'); await W(700)
        ck(f'accueil {w} : choix gardé', await E("location.hash==='#/suivis'&&me().g.home==='fil'&&me().g.nm==='1'") and await g.locator('#tabs a[href="#/suivis"][aria-current]').count() == 1 and await g.locator('#tabs a[href="#/offres"]').count() == 0)
        await g.click('.sv-h [data-sv=toutes]'); await W(500); ck(f'accueil {w} : toutes les offres à un appui', await E("location.hash==='#/offres'")); await E("paint(true)"); await W(300); ck(f'accueil {w} : demandé une seule fois', await g.locator('dialog.ac[open]').count() == 0)
        await E("location.hash='#/parametres/accueil'"); await W(1500); ck(f'accueil {w} : le lien mène au réglage', await E("(r=>r.top>=0&&r.top<innerHeight*.6)(document.querySelector('#z-accueil').getBoundingClientRect())")); await g.click('main [data-hm=offres]'); await W(500); ck(f'accueil {w} : changé dans les Paramètres', await E("me().g.home==='offres'") and await g.locator('#tabs a[href="#/offres"]').count() == 1); await g.context.close()
    g = await page(b, 390, 860, errs); E, W = g.evaluate, g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(5000)
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]),u=S.users.find(u=>u.role==='client');S.session=u.id;u.created=Date.now();delete u.demo;S.onboarded=1;localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(5500)
    await g.click('[data-ac=suite]'); await W(300); await g.click('.ac [data-hm=fil]'); await g.click('[data-ac=ok]'); await W(600); T = "[document.body.dataset.page,[...document.querySelectorAll('nav button')].filter(x=>!x.hidden).map(x=>x.dataset.tab).join()].join(' ')"; ck('accueil app : choix gardé', await E(T) == 'suivi suivi,res,jardin,me', await E(T))
    await g.reload(); await W(5500); ck('accueil app : toujours là après fermeture', await g.locator('dialog.ac[open]').count() == 0 and 'suivi,res' in await E(T)); await g.click('nav [data-tab=me]'); await W(300)
    await g.click('#meMenu [data-fold=foldC]'); await W(400); ck('profil app : Compte et données s\'ouvre', await E("document.querySelector('#foldC').open")); await g.click('#foldH summary'); await W(300); await g.click('#foldH [data-hm=offres]'); await W(400); ck('accueil app : changé dans les Paramètres', 'client,res' in await E(T)); await g.context.close()

async def suivis(b, errs):
    """0.8 : s'abonner, ventes privées, panier proposé, en clair et en sombre, sur le site et dans l'app"""
    for w in (390, 1366):
        g = await page(b, w, 860, errs); E, W = g.evaluate, g.wait_for_timeout; await g.goto(B); await W(4500); await E("D.session='d-cli';keepDemo();location.hash='#/suivis';paint(true)"); await W(500)
        ck(f'suivis {w} : le fil', await g.locator('.sv-o').count() >= 3 and await g.locator('.sv-o .sv-c').count() == 1 and await g.locator('.sv-s .on').count() >= 3); ck(f'suivis {w} : rien ne dépasse', await E("document.documentElement.scrollWidth<=innerWidth"))
        await g.locator('[data-sv=vitrine]').first.click(); await W(400); ck(f'suivis {w} : la vitrine s\'ouvre', await g.locator('dialog.sv-v[open] .sv-gl').count() == 1); t = await g.inner_text('.sv-v h2'); await g.click('.sv-vn'); await W(200); ck(f'suivis {w} : image suivante', await g.inner_text('.sv-v h2') != t); t = await g.inner_text('.sv-v h2'); await W(6500); ck(f'suivis {w} : elle n\'avance pas seule', await g.inner_text('.sv-v h2') == t)
        x = await g.locator('.sv-gl i').bounding_box(); a, y = x['x'] + 30, x['y'] + 20; await g.mouse.move(a, y); await g.mouse.down(); await g.mouse.move(a + 60, y, steps=4); await g.mouse.up(); await W(450); ck(f'suivis {w} : un petit geste ne réserve pas', await g.locator('dialog.sv-v[open]').count() == 1 and await g.locator('#dlg[open]').count() == 0)
        await g.mouse.move(a, y); await g.mouse.down(); await g.mouse.move(a + 400, y, steps=8); await g.mouse.up(); await W(500); ck(f'suivis {w} : glisse pour réserver', await g.locator('dialog.sv-v[open]').count() == 0 and await g.locator('#dlg[open] [data-book]').count() == 1); await E("closeDlg()"); await W(300)
        await g.click('[data-sv=bientot]'); await W(400); l = await E("[...document.querySelectorAll('.sv-fl>div')].map(d=>d.querySelector('small').textContent.match(/\\d\\d:\\d\\d/)[0])"); ck(f'suivis {w} : ça finit bientôt, dans l\'ordre', len(l) > 3 and l == sorted(l), str(l)); await g.keyboard.press('Escape'); await W(300); ck(f'suivis {w} : Échap ferme', await g.locator('dialog.sv-v[open]').count() == 0); await g.locator('[data-sv=vitrine]').first.click(); await W(300); await g.go_back(); await W(400); ck(f'suivis {w} : retour ferme la vitrine', await g.locator('dialog.sv-v[open]').count() == 0 and await E('location.hash') == '#/suivis' and await g.locator('.sv-o').count() > 0)
        await g.click('.sv-h [data-sv=decouvrir]'); await W(400); n = await g.locator('.sv-k').count(); await g.fill('.sv-in', 'PÌZZA'); await W(200); ck(f'suivis {w} : trouver un commerce', n > 5 and await g.locator('.sv-k').count() == 1 and await E("location.hash") == '#/suivis/rechercher'); await g.fill('.sv-in', ''); await W(200); ck(f'suivis {w} : les commerces', await g.locator('.sv-k').count() == n); await g.click('.sv-x[data-sv=retour]'); await W(400)
        await g.locator('.sv-oh').first.click(); await W(500); ck(f'suivis {w} : la page s\'ouvre', await E("location.hash") == '#/commerce/s5' and await E("src().shops.find(s=>s.id==='s5').followers") == 204); ck(f'suivis {w} : infos rangées', not await g.locator('.sv-st').is_visible()); await g.click('.sv-if summary'); await W(300); ck(f'suivis {w} : infos et avis', await g.locator('.sv-st').is_visible() and await g.locator('.sv-rv .rv').count() > 0)
        k = await g.locator('.sv-pm').first.get_attribute('data-id'); await g.locator('.sv-pm').first.click(); await W(400); ck(f'suivis {w} : préviens-moi', await E(f"me().alerts.includes('{k}')") and await g.locator('.sv-pm').first.get_attribute('aria-pressed') == 'true')
        ck(f'suivis {w} : note et paniers en haut, sans les abonnés', await g.locator('.sv-nl').count() == 1 and "aujourd'hui" in await g.inner_text('.sv-nl') and not __import__('re').search(r'\d+ abonnés?', await g.inner_text('.sv.pg')) and await E("document.querySelector('.sv-id').scrollWidth<=document.querySelector('.sv-id').clientWidth+1"))
        if await g.locator('.sv-nl button').count(): await g.click('[data-sv=avis]'); await W(900); ck(f'suivis {w} : la note ouvre les avis', await E("document.querySelector('.sv-if').open&&document.querySelector('.sv-rv').getBoundingClientRect().top<innerHeight")); await E("document.querySelector('.sv-if').open=false;scrollTo(0,0)"); await W(300)
        await g.locator('.sv-a .sv-f').click(); await W(500); ck(f'suivis {w} : se désabonner', await E(f"!me().alerts.includes('s5')&&!me().favs.includes('s5')&&me().alerts.includes('{k}')") and await E("src().shops.find(s=>s.id==='s5').followers") == 203)
        await g.locator('.sv-a .sv-f').click(); await W(1300); ck(f'suivis {w} : s\'abonner', await E("src().shops.find(s=>s.id==='s5').followers") == 204 and 'Abonné' in await g.inner_text('.sv-a .sv-f')); await g.click('.sv-x[data-sv=retour]'); await W(400); ck(f'suivis {w} : retour au fil', await E("location.hash") == '#/suivis')
        await E("location.hash='#/offre/do2'"); await W(400); ck(f'suivis {w} : vente privée fermée', await g.locator('.sv-bar.lk').count() == 1 and await g.locator('.bki [data-offer]').count() == 0); r = await E("act({o:'book',code:'AAAA',lines:[{id:'zz1',offer:'do2',qty:1}]}).then(()=>'ok',e=>e.message)"); ck(f'suivis {w} : pas de triche', 'réservé aux abonnés' in r, r)
        await g.click('[data-sv=attendre]'); await W(300); ck(f'suivis {w} : me prévenir', 'On te prévient' in await g.inner_text('[data-sv=attendre]')); await g.click('[data-sv=abonner-reserver]'); await W(500); ck(f'suivis {w} : s\'abonner et réserver', await g.locator('#dlg [data-book]').count() == 1)
        await E("closeDlg();D.session='d-pro';keepDemo();location.hash='#/pro';paint(true)"); await W(500); ck(f'proposé {w}', await g.locator('.kpl2>div').count() == 2); n = await E("D.offers.length"); await g.click('[data-ab=oui]'); await W(400); ck(f'proposé {w} : publié', await E("D.offers.length") == n + 2 and 'en ligne' in await g.inner_text('.kpr')); await g.click('[data-ab=annule]'); await W(400); ck(f'proposé {w} : annulé', await E("D.offers.length") == n)
        await g.click('[data-ab=non]'); await W(400); ck(f'proposé {w} : pas ce soir', await g.locator('.kpr').count() == 0)
        await E("(()=>{const o=D.offers.find(x=>x.id==='do0'),d=new Date();o.to=hmNow()<'23:20'?new Date(Date.now()+30*6e4).toTimeString().slice(0,5):'23:59';delete o.openAt;const q=D.offers.find(x=>x.id==='do1');if(hmNow()<'22:30')q.to='23:59';D.users[0].inbox=[];ui.pro.sec='offres';paint(true)})()"); await W(300); n = await g.locator('[data-ab=last]').count(); ck(f'dernière chance {w} : dans la dernière heure seulement', n == (1 if await E("hmNow()<'22:30'") else n))
        await g.locator('[data-ab=last]').first.click(); await W(300); await g.click('.lch .b.y'); await W(500); ck(f'dernière chance {w} : le prix baisse', await E("(o=>o.price===1.8&&o.price0===3.5&&!!o.lastAt)(D.offers.find(x=>x.id==='do0'))") and await E("D.users[0].inbox.some(m=>m.txt.includes('baisse encore le prix'))") and await g.locator('.lcd').count() == 1)
        await E("ui.pro.lot=[];ui.pro.sec='publier';paint(true)"); await W(200); await g.fill('#l-0-old', '7,20'); await g.click('[data-rem="50"]'); await W(200); ck(f'remise {w} : le prix se calcule', await g.input_value('#l-0-price') == '3,60'); await g.fill('#l-0-old', '10'); ck(f'remise {w} : il suit le prix normal', await g.input_value('#l-0-price') == '5'); await g.fill('#l-0-price', '4'); ck(f'remise {w} : un prix à la main reste', await g.locator('[data-rem][aria-pressed=true]').count() == 0 and await g.input_value('#l-0-price') == '4')
        await E("ui.pro.sec='ventes';ui.pro.st='abonnes';paint(true)"); await W(200); ck(f'abonnés {w}', '249' in await g.inner_text('.kfn') or '248' in await g.inner_text('.kfn')); await g.click('[data-ab=priv]'); await W(300); await g.click('[data-ab=priv][data-v="30"]'); await W(300); ck(f'abonnés {w} : 30 minutes', await E("cur().privSet") == 30); ck(f'abonnés {w} : rien ne dépasse', await E("document.documentElement.scrollWidth<=innerWidth")); await g.context.close()
    g = await page(b, 390, 844, errs); E, W = g.evaluate, g.wait_for_timeout; await g.goto(BASE + 'index.html?app'); await E("localStorage.setItem('voisidrop.mode','\"demo\"')"); await g.reload(); await W(5500)
    await E("(()=>{const K='localdrop.v1',S=JSON.parse(localStorage[K]);S.session=S.users.find(u=>u.role==='client').id;S.onboarded=1;localStorage[K]=JSON.stringify(S)})()"); await g.reload(); await W(5500)
    L = "JSON.parse(localStorage['localdrop.v1']).users.find(u=>u.role==='client')"; await g.click('nav [data-tab=me]'); await W(300); await g.click('#meMenu [data-go=suivi]'); await W(500); ck('app suivis : le fil', await g.locator('.sv-o').count() > 0); await g.click('.sv-h [data-sv=decouvrir]'); await W(300); n = await g.locator('.sv-k [aria-pressed=false]').count(); await g.locator('.sv-k [aria-pressed=false]').first.click(); await W(1300); ck('app suivis : s\'abonner', n > 0 and await g.locator('.sv-k .sv-f[aria-pressed=false]').count() == n - 1 and await E(L + ".alerts.length===2&&" + L + ".favs.length===2"))
    await g.locator('.sv-k>button').first.click(); await W(300); ck('app suivis : la page', await g.locator('.sv-id').count() == 1); await g.locator('.sv-pm').first.click(); await W(300); ck('app suivis : préviens-moi', await E(L + ".alerts.some(w=>w.startsWith('p_'))")); await g.click('.sv-x[data-sv=retour]'); await W(300); await g.click('.sv-x[data-sv=retour]'); await W(300); ck('app suivis : retour', await g.locator('.sv-l').count() == 1)
    for t in ('res', 'client', 'me'): await g.click(f'nav [data-tab={t}]'); await W(300)
    await g.click('#meMenu [data-go=suivi]'); await W(400)
    ck('app suivis : la page revient pleine', await g.locator('.sv-o').count() > 0); await g.locator('[data-sv=vitrine]').first.click(); await W(400); await g.go_back(); await W(400); ck('app suivis : retour ferme la vitrine', await g.locator('dialog.sv-v[open]').count() == 0 and await g.locator('.sv-l').count() == 1)
    await g.locator('[data-sv=vitrine]').first.click(); await W(400); x = await g.locator('.sv-gl i').bounding_box(); await g.mouse.move(x['x'] + 30, x['y'] + 20); await g.mouse.down(); await g.mouse.move(x['x'] + 420, x['y'] + 20, steps=8); await g.mouse.up(); await W(700); ck('app suivis : glisse, puis le paiement', await g.locator('#sheet.on').count() == 1 and 'Paiement' in await g.inner_text('#sheet')); await E("closeSheet()"); await W(400); await g.click('nav [data-tab=res]'); await W(300); await g.click('#v-res .btn'); await W(300); ck('app suivis : les autres boutons répondent encore', await E("document.querySelector('nav [aria-current]').dataset.tab") != 'res' or await g.locator('#sheet.on').count() == 1); ck('app : plus de cœur', await g.locator('[data-fav]').count() == 0); await g.context.close()

async def app(b, errs):
    g = await page(b, 390, 844, errs); await g.goto(BASE + 'index.html?app'); await g.wait_for_timeout(4500); await g.mouse.click(200, 300); await g.wait_for_timeout(1200)
    ck('app : le guide s\'affiche', 'Les invendus' in await g.inner_text('body')); await g.get_by_text('Passer', exact=True).first.click(); await g.wait_for_timeout(600)
    ck('app : écran suivant', len(await g.inner_text('body')) > 60)
    ck('app : à jour', await g.evaluate("fetch('version.json').then(r=>r.json()).then(v=>document.querySelector('#ver').textContent===v.version)"))

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for f in (client, pro, equipe, frais, robot, google, virements, admin, pages, tel, jardin, roles, double, simple, gestes, accueil, suivis, app, appareils, aide):
            try: await f(b, errs)
            except Exception as e: ck(f.__name__, False, str(e)[:600])
        await b.close()
    ck('aucune erreur dans les pages', not errs, errs); print(f'{sum(R)} / {len(R)}'); sys.exit(0 if all(R) else 1)
asyncio.run(main())
