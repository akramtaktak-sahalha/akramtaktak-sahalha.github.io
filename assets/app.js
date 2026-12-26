// Menu mobile
const nav=document.querySelector('.nav');
document.querySelector('.burger')?.addEventListener('click',()=>{const o=nav.classList.toggle('open');document.querySelector('.burger').setAttribute('aria-expanded',o)});
document.querySelectorAll('.links a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
// menu déroulant : tap (tablettes), clavier (Entrée, Échap), fermeture au clic dehors
const DDS=[...document.querySelectorAll('.dd')];
const ddClose=x=>DDS.forEach(d=>{if(d!==x){d.classList.remove('show');d.querySelector('.dd-t').setAttribute('aria-expanded','false')}});
DDS.forEach(d=>{const t=d.querySelector('.dd-t');t.addEventListener('click',()=>{if(matchMedia('(max-width:900px)').matches)return;const o=d.classList.toggle('show');t.setAttribute('aria-expanded',o);ddClose(d)});
  d.addEventListener('focusout',e=>{if(!d.contains(e.relatedTarget)){d.classList.remove('show');t.setAttribute('aria-expanded','false')}});
  d.addEventListener('mouseleave',()=>{if(matchMedia('(hover:hover)').matches){d.classList.remove('show');t.setAttribute('aria-expanded','false')}})});
document.addEventListener('click',e=>{if(!e.target.closest('.dd'))ddClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=document.activeElement?.closest('.dd');ddClose();o?.querySelector('.dd-t').focus()}});

// Apparition au scroll
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

// Accueil : filtre des fiches PDF par classe (le choix est retenu sur cet appareil)
(()=>{const g=document.getElementById('fiches-grid'),bs=[...document.querySelectorAll('.fchip')];if(!g||!bs.length)return;
  const cnt=document.querySelector('.fcount'),more=document.querySelector('.fmore'),cards=[...g.querySelectorAll('.fiche')];
  const pick=(f,save)=>{const b=f?bs.find(x=>x.dataset.f===f):null;if(!b)f='';
    bs.forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
    let n=0;cards.forEach(c=>{const ok=c.dataset.cls===f;c.hidden=!ok;if(ok){n++;c.classList.add('in')}});
    if(f){cnt.textContent=n+' fiche'+(n>1?'s':'')+' PDF gratuite'+(n>1?'s':'')+' pour '+b.textContent+'.';more.href=b.dataset.href;more.textContent='Tout l\'espace '+b.textContent+' →'}
    else{cnt.textContent='Choisis ta classe pour voir toutes ses fiches.';more.href='#classes';more.textContent='Choisir ma classe →'}
    if(b){const row=b.parentNode;row.scrollTo({left:b.offsetLeft-row.offsetLeft-12,behavior:save?'smooth':'auto'})}
    if(save)try{localStorage.setItem('sh-fcls',f)}catch(e){}};
  bs.forEach(b=>b.addEventListener('click',()=>pick(b.classList.contains('on')?'':b.dataset.f,true)));
  let s='';try{s=localStorage.getItem('sh-fcls')||''}catch(e){}if(s)pick(s,false);
})();

// Vidéo YouTube : chargée au clic ; dans TikTok/Instagram/Facebook on ouvre l'app YouTube
const INAPP=/BytedanceWebview|musical_ly|TikTok|trill|Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(navigator.userAgent);
document.querySelectorAll('.video-wrap').forEach(w=>{
  const b=w.querySelector('.video button'),out=w.querySelector('.yt-out'),tip=w.querySelector('.inapp-tip');
  if(INAPP&&tip)tip.hidden=false;
  if(!b)return;
  b.addEventListener('click',()=>{
    if(INAPP){location.href=out.href;return}
    const f=document.createElement('iframe');
    f.src='https://www.youtube.com/embed/videoseries?list='+b.dataset.list+'&autoplay=1&rel=0&playsinline=1&origin='+encodeURIComponent(location.origin);
    f.title='Vidéos Sahalha – Algorithme et Python';
    f.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';f.allowFullscreen=true;
    f.referrerPolicy='strict-origin-when-cross-origin';
    b.replaceWith(f);
  });
});

// Événements pixels (Meta + TikTok). Entonnoir : ViewContent ici ; AddToCart → InitiateCheckout → Purchase sur Converty (pas de doublon).
// WhatsApp = Lead, PDF = DownloadFiche, clic vers la boutique = ClickBoutique (personnalisé).
const STD=['Lead','ViewContent','Contact','Subscribe','Purchase','InitiateCheckout','AddToCart','CompleteRegistration','Search'];
const fire=(meta,tt,p={},id)=>{const o=id?[{eventID:id}]:[];try{window.shPx?shPx(STD.includes(meta)?'track':'trackCustom',meta,p,...o):window.fbq&&fbq(STD.includes(meta)?'track':'trackCustom',meta,p,...o)}catch(e){}try{window.ttq&&(id?ttq.track(tt,p,{event_id:id}):ttq.track(tt,p))}catch(e){}};
// UTMs et identifiants de pub de l'arrivée (TikTok, Meta…) gardés pour la session, puis transmis à la boutique
const KEEP=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','ttclid'];
const arrive=(()=>{let o={};try{o=JSON.parse(sessionStorage.getItem('sh-utm')||'{}')}catch(_){}const q=new URLSearchParams(location.search);
  if(q.get('utm_source')&&q.get('utm_source')!=='partage'||q.get('fbclid')||q.get('ttclid')){o={};KEEP.forEach(k=>{if(q.get(k))o[k]=q.get(k)})}
  else if(q.get('utm_source')==='partage'&&!o.utm_source){KEEP.forEach(k=>{if(q.get(k))o[k]=q.get(k)})}
  try{sessionStorage.setItem('sh-utm',JSON.stringify(o))}catch(_){}return o})();
const cname=a=>{const o=a.closest('.lp-offer');return o?o.dataset.s:(document.body.dataset.cname||document.querySelector('.sbar[data-cname]')?.dataset.cname||'')};
const shopUrl=a=>{try{const u=new URL(a.href);const seg=location.pathname.split('/').filter(Boolean);
  const sec=a.closest('section[id],.nx-book,.fb,.fb-unlock,.sbar,.lp-sbar,.lp-lb,.ch-next,header,footer');
  KEEP.forEach(k=>{if(arrive[k]&&!u.searchParams.has(k))u.searchParams.set(k,arrive[k])});
  if(!u.searchParams.has('utm_source'))u.searchParams.set('utm_source','sahalha.tn');
  if(!u.searchParams.has('utm_medium'))u.searchParams.set('utm_medium',seg[0]==='offre'?'landing':'site');
  if(!u.searchParams.has('utm_campaign'))u.searchParams.set('utm_campaign',seg[seg.length-1]||'accueil');
  if(!u.searchParams.has('utm_content'))u.searchParams.set('utm_content',sec?(sec.id||sec.className.split(' ')[0]||sec.tagName.toLowerCase()):'page');
  return u.toString()}catch(_){return a.href}};
let cbLast='';const cbClass=k=>{try{window.shPx&&shPx('trackCustom','ClickBoutique',{classe:k,etape:'choix_classe',page:location.pathname},{eventID:'cc-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)})}catch(_){}};
// Boutons « Ta classe » (page Cours, filtre des fiches) : ClickBoutique quand une classe est choisie (pas « Tous », pas au déchoix)
document.addEventListener('click',e=>{const b=e.target.closest('button.pt[data-k],.fchip[data-f]');if(!b)return;const k=b.dataset.k||b.dataset.f;
  if(!k||k==='all'||!b.classList.contains('on')||k===cbLast)return;cbLast=k;if(!window.fbq&&window.__late)__late();cbClass(k)});
const CLS={'/algorithme-python-2eme-sciences/':'2sc','/algorithme-python-2eme-informatique/':'2info','/algorithme-python-3eme-sciences/':'3sc','/algorithme-python-3eme-informatique/':'3info','/bac-algorithme-python-tunisie/':'bac','/informatique-bac-economie-gestion/':'baceco'};
// Page de classe : intérêt pour le livre (« Voir / Découvrir le livre », feuilleter) = ClickBoutique avec la classe, une fois par page vue ; en capture, car le livre à feuilleter bloque ses propres clics
let cbVu=0;document.addEventListener('click',e=>{const k=CLS[location.pathname];if(cbVu||!k||!e.target.closest('a[href="#livre"],a[href="#apercu"],.fb'))return;cbVu=1;if(!window.fbq&&window.__late)__late();cbClass(k)},true);
// « Commander » vers la carte des formules (/offre/?formule) : même onglet, c'est une page du site
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="/offre/?formule"]');if(a&&a.target==='_blank'){a.target='_self';setTimeout(()=>{a.target='_blank'},0)}},true);
// Classe du livre cliqué (même code que le choix de classe), envoyée avec ClickBoutique pour le reciblage par classe
const clsOf=a=>{try{const q=s=>document.querySelector(s),d=x=>x&&x.dataset;
  return CLS[location.pathname]||d(a.closest('.lp-offer'))?.c||d(q('.lp-offer:not([hidden])'))?.c||d(a.closest('.nx-v'))?.cls||d(a.closest('.ch-sb'))?.k||(a.closest('#sb-pick')?localStorage.getItem('sh-last'):'')||d(q('.nx-v:not([hidden])'))?.cls||''}catch(_){return''}};
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const h=a.href||'';
  if(/wa\.me|chat\.whatsapp/.test(h))fire('Lead','Contact');
  // Clic vers une page classe (menu, accueil, pied de page, cours…) : on sait quelle classe intéresse le visiteur.
  // ClickBoutique (Meta seulement, même format que le choix de classe sur /offre/) pour le reciblage Meta Ads.
  else if(a.origin===location.origin&&CLS[a.pathname]&&a.pathname!==location.pathname){if(!window.fbq&&window.__late)__late()
    cbClass(CLS[a.pathname])
    if(a.target!=='_blank'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();const to=a.href;setTimeout(()=>{location.href=to},300)}}
  // « Commander » d'une classe à plusieurs formules (→ /offre/?formule=1#classe) : la classe est connue, ClickBoutique tout de suite (même format), pour le reciblage Meta.
  // « Voir le livre » (→ /offre/#classe) : pareil.
  else if(a.origin===location.origin&&a.hash&&(/[?&]formule=/.test(a.search)||a.pathname==='/offre/'&&location.pathname!=='/offre/')){if(!window.fbq&&window.__late)__late()
    cbClass(a.hash.slice(1))
    if(a.target!=='_blank'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();const to=a.href;setTimeout(()=>{location.href=to},300)}}
  else if(/converty\.shop/.test(h)){const n=cname(a),p={currency:'TND'},kc=clsOf(a);if(n)p.content_name=n;if(kc)p.classe=kc;if(a.dataset.value){p.value=+a.dataset.value;p.formule=a.dataset.fm}
    a.href=shopUrl(a);if(!window.fbq&&window.__late)__late();// pixel pas encore chargé : on le lance tout de suite
    fire('ClickBoutique','ClickButton',Object.assign(p,{page:location.pathname}),'cb-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));
    // même onglet (ou appli TikTok/Instagram/Facebook, qui ouvrent la boutique à la place de la page) : on laisse ~300 ms au pixel avant de quitter
    if((a.target!=='_blank'||INAPP)&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();const to=a.href;setTimeout(()=>{location.href=to},300)}}
  else if(/\.pdf$/.test(h))fire('DownloadFiche','Download',{content_name:a.textContent.trim().slice(0,80)});
});
// Pages de niveau : ViewContent (une fois par page) au clic sur l'aperçu / un cours, ou après 50 % de la page
const lvl=document.querySelector('.sbar[data-cname]');
if(lvl&&window.shVC){const n=lvl.dataset.cname;
  document.addEventListener('click',e=>{if(e.target.closest('a[href*="/chapitres/"],a[href*="#apercu"],#apercu,.fb'))shVC(n)});
  const sc=()=>{const d=document.documentElement;if((scrollY+innerHeight)/d.scrollHeight>=.5){removeEventListener('scroll',sc);shVC(n)}};addEventListener('scroll',sc,{passive:true})}

// Code animé : le même calcul (moyenne des notes) en Algorithme, Python, Access et Pandas
const pre=document.getElementById('code');
if(pre){
  const tabs=document.querySelectorAll('.code .tabs b');const out=document.getElementById('out');
  const S=[
    {t:0,out:'>>> T = [12, 15, 9] &nbsp;→&nbsp; <b>Moy = 12.0</b>',lines:['<span class=c>// Moyenne des notes</span>','s ← <span class=n>0</span>','<span class=k>Pour</span> i <span class=k>de</span> <span class=n>0</span> <span class=k>à</span> n - <span class=n>1</span> <span class=k>Faire</span>','    s ← s + T[i]','<span class=k>Fin Pour</span>','<span class=k>Écrire</span>(<span class=s>"Moy ="</span>, s / n)']},
    {t:1,out:'>>> T = [12, 15, 9] &nbsp;→&nbsp; <b>Moy = 12.0</b>',lines:['<span class=c># Moyenne des notes</span>','s = <span class=n>0</span>','<span class=k>for</span> i <span class=k>in</span> range(n) :','    s = s + T[i]','','print(<span class=s>"Moy ="</span>, s / n)']},
    {t:2,out:'Exécuter ! &nbsp;→&nbsp; <b>4Eco1 : 13,5 · 4Eco2 : 12</b>',lines:['<span class=c>// Requête : moyenne par classe</span>','<span class=k>Champ</span>      Classe        Note','<span class=k>Table</span>      ELEVE         NOTE','<span class=k>Opération</span>  Regroupement  <span class=s>Moyenne</span>','<span class=k>Afficher</span>   ☑             ☑']},
    {t:3,out:'>>> &nbsp;→&nbsp; <b>12.0</b>',lines:['<span class=c># Moyenne des notes avec Pandas</span>','<span class=k>import</span> pandas <span class=k>as</span> pd','df = pd.read_csv(<span class=s>"notes.csv"</span>, sep=<span class=s>";"</span>)','print(df[<span class=s>"Note"</span>].mean())']}
  ];
  let k=0;
  const run=()=>{const s=S[k%S.length];tabs.forEach((x,i)=>x.classList.toggle('on',i===s.t));pre.innerHTML='';out.innerHTML='';let i=0;
    const step=()=>{if(i<s.lines.length){pre.innerHTML+=(i?'\n':'')+s.lines[i++];setTimeout(step,520)}else{pre.innerHTML+='<span class=cur></span>';out.innerHTML=s.out;k++;setTimeout(run,3200)}};step()};
  run();
}

// App installable (PWA)
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
(()=>{
  const btn=document.querySelector('.links .install'),sheet=document.getElementById('sheet');if(!btn||!sheet)return;
  const txt=document.getElementById('sheet-txt'),go=document.getElementById('sheet-go');
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  let deferred=null;
  const seen=()=>{try{return localStorage.getItem('sh-sheet')}catch(e){return 1}};
  const mark=()=>{try{localStorage.setItem('sh-sheet',Date.now())}catch(e){}};
  const open=()=>{sheet.hidden=false};const close=()=>{sheet.hidden=true;mark()};
  sheet.querySelector('.x').onclick=close;sheet.onclick=e=>{if(e.target===sheet)close()};
  if(standalone||document.querySelector('main.lp'))return;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;btn.hidden=false;
    txt.textContent="Ajoute Sahalha sur ton écran d'accueil : accès direct aux vidéos, fiches et lives, comme une vraie application.";
    if(!seen())setTimeout(open,9000)});
  if(ios){btn.hidden=false;txt.innerHTML="Sur iPhone : appuie sur <b>Partager</b> ⬆️ en bas de Safari, puis <b>« Sur l'écran d'accueil »</b>.";go.textContent='OK, compris';
    if(!seen())setTimeout(open,9000)}
  const android=/android/i.test(navigator.userAgent),inapp=/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|BytedanceWebview|musical_ly|; wv\)/i.test(navigator.userAgent);
  if(android&&!inapp){btn.hidden=false;if(!deferred){txt.innerHTML="Pour installer Sahalha : appuie sur <strong>⋮</strong> en haut à droite de Chrome, puis <strong>« Installer l'application »</strong> (ou « Ajouter à l'écran d'accueil »).";go.textContent='OK, compris'}}
  btn.onclick=e=>{e.preventDefault();if(deferred){go.textContent='📲 Installer';txt.textContent="Ajoute Sahalha sur ton écran d'accueil : accès direct aux vidéos, fiches et lives, comme une vraie application."}open()};
  go.onclick=async()=>{if(deferred){deferred.prompt();const r=await deferred.userChoice;deferred=null;if(r.outcome==='accepted'){btn.hidden=true;try{window.fbq&&fbq('trackCustom','InstallApp')}catch(e){}}}close()};
})();

// Notifications push (OneSignal) + choix de la classe
(()=>{
  const boxes=document.querySelectorAll('.notif');if(!boxes.length)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const d=new Date(),y=d.getFullYear(),ANNEE=d.getMonth()>=8?y+'-'+(y+1):(y-1)+'-'+y;
  const sub=()=>{try{return window.__os&&window.__os.User.PushSubscription.optedIn}catch(e){return false}};
  const refresh=()=>boxes.forEach(b=>{if(sub()){b.querySelector('.notif-go').textContent='✅ Notifications activées';b.querySelector('.notif-msg').textContent='Tu peux changer de classe à tout moment.'}});
  document.addEventListener('os-ready',async()=>{refresh();try{if(sub()){const t=window.__os.User.getTags()||{};if(!t.annee&&t.classe)await window.__os.User.addTags({annee:ANNEE})}}catch(e){}});
  boxes.forEach(b=>{
    let cls=b.dataset.cls||'';
    b.querySelectorAll('.chips button').forEach(c=>c.onclick=()=>{cls=c.dataset.v;b.querySelectorAll('.chips button').forEach(x=>x.classList.toggle('on',x===c));if(sub())save()});
    const msg=b.querySelector('.notif-msg');
    const save=async()=>{try{await window.__os.User.addTags({classe:cls||'tous',annee:ANNEE});msg.textContent='✅ Classe enregistrée : '+(b.querySelector('.chips .on')?.textContent||'toutes')}catch(e){}};
    const go=b.querySelector('.notif-go');
    const ua=navigator.userAgent,android=/android/i.test(ua);
    const inapp=/BytedanceWebview|musical_ly|TikTok|trill|Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|Snapchat|Line\//i.test(ua)||(android&&/; wv\)/.test(ua));
    const yt=(document.querySelector('a[href*="youtube.com/@"],a[href*="youtube.com/c"]')||{}).href||'https://www.youtube.com';
    const alt='<br><small>Ou abonne-toi à la chaîne <a href="'+yt+'" target="_blank" rel="noopener"><b>YouTube</b></a> et appuie sur 🔔 : tu seras aussi prévenu(e) des lives.</small>';
    const wa=b.querySelector('.notif-wa');
    if(wa&&ios&&!standalone){go.style.display='none';wa.classList.add('main');msg.innerHTML='Sur iPhone, le plus simple : rejoins la communauté WhatsApp, tu recevras les alertes des lives et des nouvelles fiches.'}
    if(wa)wa.addEventListener('click',()=>{try{window.fbq&&fbq('track','Lead');window.ttq&&ttq.track('Contact')}catch(e){}});
    if(inapp){go.textContent=android?'🌐 Ouvrir dans Chrome pour activer':'🌐 Ouvrir dans Safari pour activer'}
    const waitOS=()=>new Promise(r=>{if(window.__os)return r(true);let n=0;const t=setInterval(()=>{if(window.__os||++n>25){clearInterval(t);r(!!window.__os)}},200)});
    go.onclick=async()=>{
      if(!cls){msg.textContent='👆 Choisis d\'abord ta classe.';return}
      if(inapp){
        if(android){const u=new URL(location.href);u.searchParams.set('notif',cls);u.hash='';
          location.href='intent://'+u.host+u.pathname+u.search+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(u.href)+';end';
          msg.innerHTML='Si Chrome ne s\'ouvre pas : appuie sur <b>⋮</b> en haut à droite puis <b>« Ouvrir dans le navigateur »</b>.'+alt;return}
        {const u=new URL(location.href);u.searchParams.set('notif',cls);u.hash='';const link=u.href;
         msg.innerHTML='Messenger/Instagram bloquent les notifications. Ouvre le site dans <b>Safari</b> :<ol><li>Appuie sur <b>•••</b> ou <b>⬆️</b> → <b>« Ouvrir dans Safari »</b></li><li>Sinon, copie le lien et colle-le dans Safari 👇</li></ol><button type="button" class="copy-link">📋 Copier le lien</button>'+alt;
         msg.querySelector('.copy-link').onclick=async e=>{try{await navigator.clipboard.writeText(link)}catch(_){const t=document.createElement('textarea');t.value=link;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}e.target.textContent='✅ Lien copié — colle-le dans Safari'}}
        return}
      if(ios&&!standalone){
        msg.innerHTML='Sur iPhone, Apple demande d\'ajouter Sahalha à l\'écran d\'accueil (une seule fois) :<ol><li>Appuie sur <b>Partager ⬆️</b> en bas de Safari</li><li>Choisis <b>« Sur l\'écran d\'accueil » ➕</b></li><li>Ouvre l\'icône <b>Sahalha</b> et appuie sur ce bouton</li></ol>'+alt;return}
      if(!('Notification' in window)||!('serviceWorker' in navigator)){msg.innerHTML='Ce navigateur ne gère pas les notifications. Ouvre le site dans <b>Chrome</b>.'+alt;return}
      go.disabled=true;msg.textContent='⏳ Un instant…';
      const ok=await waitOS();go.disabled=false;
      if(!ok){msg.innerHTML='Connexion lente : réessaie dans quelques secondes.'+alt;return}
      try{await window.__os.Notifications.requestPermission();
        if(sub()){await save();refresh();try{window.fbq&&fbq('track','Subscribe');window.ttq&&ttq.track('Subscribe')}catch(e){}}
        else msg.innerHTML='Notifications refusées. Pour les autoriser : 🔒 à côté de l\'adresse → <b>Autorisations</b> → <b>Notifications</b>.'+alt}
      catch(e){msg.innerHTML='Ton navigateur ne supporte pas les notifications.'+alt}
    };
    // arrivée depuis Messenger/Facebook : classe déjà choisie
    const q=new URLSearchParams(location.search).get('notif');
    if(q&&!inapp){const c=b.querySelector('.chips button[data-v="'+q+'"]');if(c){c.click();setTimeout(()=>{b.scrollIntoView({behavior:'smooth',block:'center'});msg.textContent='👉 Appuie maintenant sur « Activer les notifications ».'},600)}}
  });
})();

(function(){document.querySelectorAll('.fb').forEach(function(fb){
var D=JSON.parse(fb.dataset.book),book=fb.querySelector('.fb-book'),lb=document.querySelector('.lb'),lbi=lb&&lb.querySelector('img');
var mobile=matchMedia('(max-width:720px)').matches;
var pages=D.ok.map(function(u,k){return{src:u,m:D.okm&&D.okm[k]}}).concat(D.lock.map(function(u){return{src:u,lock:1}})).concat([{end:1}]);
function face(p,cls){var f=document.createElement('div');f.className='face '+cls;if(!p){f.classList.add('blank');return f}
 if(p.end){f.classList.add('end');f.innerHTML='<div class="big">🔓</div><h3>Tu as vu '+(D.total?Math.max(1,Math.round(D.ok.length*100/D.total)):5)+'% du livre</h3><p>Débloque les '+(D.total||'')+' pages : tout le cours, toutes les séries et leurs corrections.</p><a class="btn btn-main" href="'+D.shop+'" target="_blank" rel="noopener">Débloquer le livre</a>';return f}
 var i=new Image();if(p.m&&p.m!==p.src){i.srcset=p.m+' 700w, '+p.src+' 1400w';i.sizes='(max-width:760px) 88vw, 460px'}i.src=p.m||p.src;i.loading=(p.src===D.ok[0])?'eager':'lazy';i.alt='Aperçu du livre '+D.name;f.appendChild(i);if(p.lock){f.classList.add('lock');var u=document.createElement('div');u.className='fb-unlock';u.innerHTML='<b>🔒 Page réservée</b><span>La suite est dans le livre</span><a class="btn btn-main btn-sm" href="'+D.shop+'" target="_blank" rel="noopener">🛒 Débloquer le livre</a>';f.appendChild(u)}f._p=p;return f}
var leaves=[],step=mobile?1:2;
for(var k=0;k*step<pages.length;k++){var l=document.createElement('div');l.className='leaf';
 l.appendChild(face(pages[k*step],'front'));l.appendChild(face(mobile?null:(k===0?null:pages[k*step+1]),'back'));
 leaves.push(l);book.appendChild(l)}
// desktop: leaf 0 = couverture seule (dos vide), puis pages par paires
if(!mobile){book.innerHTML='';leaves=[];var seq=[pages[0]];var rest=pages.slice(1);
 var l0=document.createElement('div');l0.className='leaf';l0.appendChild(face(pages[0],'front'));l0.appendChild(face(rest[0],'back'));leaves.push(l0);
 for(var j=1;j<rest.length;j+=2){var l=document.createElement('div');l.className='leaf';l.appendChild(face(rest[j],'front'));l.appendChild(face(rest[j+1],'back'));leaves.push(l)}
 leaves.forEach(function(l){book.appendChild(l)})}
var cur=0,n=leaves.length;var MAX=mobile?n-1:n;leaves.forEach(function(l,i){if(!mobile&&l.querySelector('.front.end'))MAX=i});
function seen(){return mobile?cur+1:(cur===0?1:Math.min(pages.length,cur*2+1))}
function render(){leaves.forEach(function(l,i){var t=i<cur;l.classList.toggle('turned',t);l.style.zIndex=t?i+1:n-i;
 /* seule la face tournée vers le lecteur garde son bandeau « Débloquer » (Safari / TikTok le laissent sinon transparaître à travers la page) */
 var fr=l.querySelector('.front'),bk=l.querySelector('.back');if(fr)fr.classList.toggle('away',i!==cur);if(bk)bk.classList.toggle('away',mobile||i!==cur-1)});
 book.classList.toggle('closed',!mobile&&cur===0);
 var pg=Math.min(seen(),D.ok.length+D.lock.length);var real=pg;
 fb.querySelector('.fb-count').textContent=cur>=MAX?'Fin de l’aperçu gratuit':'Page '+real+(D.total?' / '+D.total:'')+' · aperçu gratuit';
 if(D.total){fb.querySelector('.fb-free').style.width=(D.ok.length*100/D.total)+'%';fb.querySelector('.fb-pos').style.width=(Math.min(real,D.ok.length)*100/D.total)+'%'}
 fb.querySelector('.fb-prev').disabled=cur===0;fb.querySelector('.fb-next').disabled=cur>=MAX;var cta=fb.querySelector('.fb-cta');if(cta)cta.classList.toggle('hot',seen()>D.ok.length)}
function go(d){cur=Math.max(0,Math.min(MAX,cur+d));render();fb.querySelector('.fb-hint').style.display='none'}
fb.querySelector('.fb-next').onclick=function(){go(1)};fb.querySelector('.fb-prev').onclick=function(){go(-1)};
var vis=D.ok.slice(),zi=0;
function show(i){zi=(i+vis.length)%vis.length;lbi.src=vis[zi];lb.querySelector('.lb-c').textContent='Page '+(zi+1)+' / '+vis.length+' de l’aperçu';lb.hidden=false;lb.scrollTop=0;lb.querySelector('.lb-p').onclick=function(e){e.stopPropagation();show(zi-1)};lb.querySelector('.lb-n').onclick=function(e){e.stopPropagation();show(zi+1)}}
if(!lb.querySelector('.lb-p')){lb.insertAdjacentHTML('beforeend','<span class="lb-c"></span><button class="lb-nav lb-p" aria-label="Précédente">‹</button><button class="lb-nav lb-n" aria-label="Suivante">›</button>');}
lb.querySelector('.lb-p').onclick=function(e){e.stopPropagation();show(zi-1)};lb.querySelector('.lb-n').onclick=function(e){e.stopPropagation();show(zi+1)};
lbi.onclick=function(e){e.stopPropagation()};
// Commander depuis l'aperçu : c'est la carte « Choisis ta formule » qui décide du produit.
// Formule pas encore touchée : on remonte à la carte (et Tome 2 → la carte passe sur le Tome 2). Formule choisie : on va droit à ce produit.
var fm=document.querySelector('.fm');
if(fm&&!fm._t){fm._t=1;fm.addEventListener('click',function(e){if(e.target.closest('button'))fm.dataset.touched=1})}
function toFm(e){var g=fm.querySelector('.lp-go');if(!g)return;var a=e&&e.target.closest('a');
 if(fm.dataset.touched){if(a){a.href=g.href;a.dataset.value=g.dataset.value||'';a.dataset.fm=g.dataset.fm||''}else g.click();return}
 if(e){e.preventDefault();e.stopPropagation()}
 var t2=fb.dataset.tome==='Tome 2'&&fm.querySelector('.fm-c button[data-v="t2"]');if(t2){t2.click();delete fm.dataset.touched}
 fm.scrollIntoView({behavior:'smooth',block:'center'});fm.classList.remove('flash');void fm.offsetWidth;fm.classList.add('flash')}
if(fm)fb.addEventListener('click',function(e){if(e.target.closest('.fb-cta a,.face.end a,.fb-unlock a'))toFm(e)});
leaves.forEach(function(l){l.querySelectorAll('.face').forEach(function(f){f.addEventListener('click',function(e){if(e.target.closest('a'))return;e.stopPropagation();
 if(f._p&&f._p.lock){if(fm){toFm(null);return}window.open(D.shop,'_blank');return}if(f._p&&f._p.src){show(vis.indexOf(f._p.src));return}})})});
var x0=null;book.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
book.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)go(dx<0?1:-1);x0=null});
fb.addEventListener('keydown',function(e){if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});fb.tabIndex=0;
fb.querySelector('.fb-zoom').onclick=function(){show(Math.min(Math.max(seen()-1,0),vis.length-1))};
if(lb&&!lb._b){lb._b=1;lb.addEventListener('click',function(){lb.hidden=true});document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')lb.hidden=true;if(e.key==='ArrowRight')lb.querySelector('.lb-n').click();if(e.key==='ArrowLeft')lb.querySelector('.lb-p').click()});
 var lx=null,ly=0;lb.addEventListener('touchstart',function(e){if(e.touches.length>1){lx=null;return}lx=e.touches[0].clientX;ly=e.touches[0].clientY},{passive:true});
 lb.addEventListener('touchend',function(e){if(lx===null)return;var dx=e.changedTouches[0].clientX-lx,dy=e.changedTouches[0].clientY-ly;lx=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3)lb.querySelector(dx<0?'.lb-n':'.lb-p').click()})}
if('IntersectionObserver'in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){fb.classList.add('fb-peek');io.disconnect()}},{threshold:.5});io.observe(fb)}
render();
document.querySelectorAll('.open-book').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();if(fb.hidden)return;fb.closest('section').scrollIntoView({behavior:'smooth'});setTimeout(function(){if(cur===0)go(1)},700)})});
});})();

// Invitation « Ne rate aucun live » : 2 fois max pendant la navigation, plus jamais après inscription
(()=>{
  const wa=document.querySelector('.notif-wa'),box=document.querySelector('.notif');if(!wa||!box||document.querySelector('main.lp'))return;
  const ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const g=k=>{try{return +localStorage.getItem(k)||0}catch(e){return 99}},s=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const views=g('sh-v')+1;s('sh-v',views);
  const shown=g('sh-inv'),done=g('sh-joined');
  wa.addEventListener('click',()=>s('sh-joined',1));
  if(done||shown>=2)return;
  // 1re fois : à la 2e page vue (ou après 25 s sur la 1re) ; 2e fois : au moins 2 pages plus tard
  const last=g('sh-inv-at');
  if(shown===1&&views-last<2)return;
  const delay=(shown===0&&views===1)?25000:9000;
  const subbed=()=>{try{return window.__os&&window.__os.User.PushSubscription.optedIn}catch(e){return false}};
  const canPush=!ios||standalone;
  const open=()=>{
    if(subbed()){s('sh-joined',1);return}
    const other=document.getElementById('sheet');if(other&&!other.hidden){setTimeout(open,8000);return}
    if(document.querySelector('.chat.on')){setTimeout(open,15000);return}
    s('sh-inv',shown+1);s('sh-inv-at',views);
    const el=document.createElement('div');el.className='invite';el.innerHTML=
      '<div class="inv-card" role="dialog" aria-label="Ne rate aucun live"><button class="x" aria-label="Fermer">✕</button>'+
      '<div class="inv-ico">🔔</div><b>Ne rate aucun live ni nouvelle fiche</b>'+
      '<p>Rejoins les élèves Sahalha : tu es prévenu(e) avant chaque live, gratuitement.</p>'+
      '<a class="btn inv-wa" href="'+wa.href+'" target="_blank" rel="noopener">💬 Rejoindre la communauté WhatsApp</a>'+
      (document.getElementById('fiches')?'<a class="inv-fiches" href="#fiches">📄 Voir les fiches PDF gratuites</a>':'')+
      (canPush?'<button class="btn inv-push">🔔 Activer les notifications</button>':'')+
      '<button class="inv-later">Plus tard</button></div>';
    document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'));
    const close=()=>{el.classList.remove('on');setTimeout(()=>el.remove(),300)};
    el.querySelector('.x').onclick=close;el.querySelector('.inv-later').onclick=close;el.onclick=e=>{if(e.target===el)close()};
    {const f=el.querySelector('.inv-fiches');if(f)f.onclick=()=>close()}
    el.querySelector('.inv-wa').onclick=()=>{s('sh-joined',1);try{window.fbq&&fbq('track','Lead');window.ttq&&ttq.track('Contact')}catch(e){}close()};
    const p=el.querySelector('.inv-push');if(p)p.onclick=()=>{close();box.scrollIntoView({behavior:'smooth',block:'center'});box.classList.add('pulse');setTimeout(()=>box.classList.remove('pulse'),2400);
      if(box.querySelector('.chips .on'))setTimeout(()=>box.querySelector('.notif-go').click(),700);
      else box.querySelector('.notif-msg').textContent='👆 Choisis ta classe puis appuie sur « Activer ».'};
    try{window.fbq&&fbq('trackCustom','InviteShown')}catch(e){}
  };
  setTimeout(open,delay);
})();

/* Parcours : classe mémorisée (sh-fcls, la même que le filtre de l'accueil), chapitres lus (sh-done), fin de chapitre */
(()=>{
  const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const done=()=>{try{return JSON.parse(get('sh-done')||'[]')}catch(e){return []}};
  const cp=document.querySelector('.cpath');
  if(cp){
    set('sh-fcls',cp.dataset.cls);
    const d=done(),cards=[...cp.querySelectorAll('.pc')];let n=0,first=null;
    cards.forEach(c=>{if(d.includes(c.dataset.slug)){n++;c.classList.add('done');c.querySelector('.pc-go').textContent='✓'}else if(!first)first=c});
    const tot=cards.length,go=cp.querySelector('.cp-go');
    cp.querySelector('.cp-prog i').style.width=(n/tot*100)+'%';
    cp.querySelector('.cp-txt').textContent=n+' / '+tot+' cours lus';
    if(n===tot){go.href='#livre';go.textContent='🏆 Parcours terminé : passe aux séries du livre'}
    else if(n&&first){go.href=first.href;go.textContent='▶ Continuer : '+first.querySelector('b').textContent}
  }
  const nb=document.querySelector('.ch-next');
  if(nb){
    const vs=[...nb.querySelectorAll('.nx-v')],chips=[...nb.querySelectorAll('.nx-pick .fchip')];
    const pick=(k,save)=>{if(!vs.some(v=>v.dataset.cls===k))return;vs.forEach(v=>v.hidden=v.dataset.cls!==k);chips.forEach(c=>{const on=c.dataset.f===k;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});if(save)set('sh-fcls',k)};
    chips.forEach(c=>c.addEventListener('click',()=>pick(c.dataset.f,true)));
    const s=get('sh-fcls');if(s)pick(s,false);
    const slug=location.pathname.split('/').filter(Boolean).pop();
    const mark=()=>{const d=done();if(!d.includes(slug)){d.push(slug);set('sh-done',JSON.stringify(d))}};
    if('IntersectionObserver' in window){const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){mark();io.disconnect()}},{threshold:.3});io.observe(nb)}else mark();
    /* moment fort : l'élève vient d'ouvrir la correction de l'exercice */
    document.querySelectorAll('.ch-body details').forEach(dt=>dt.addEventListener('toggle',()=>{
      if(!dt.open||(dt.nextElementSibling&&dt.nextElementSibling.classList.contains('ch-upsell')))return;
      const v=vs.find(x=>!x.hidden)||vs[0];if(!v)return;
      const p=document.createElement('p'),a=document.createElement('a');p.className='ch-upsell';
      p.textContent="💪 D'autres exercices comme celui-ci, avec leur correction : ";
      a.href=v.dataset.voir;a.textContent=v.dataset.book+' →';p.append(a);dt.after(p);
    }));
  }
})();

/* Livre en 2 tomes : choix du tome à feuilleter */
(function(){document.querySelectorAll('.fb-tomes').forEach(function(t){var sec=t.parentNode;
 t.addEventListener('click',function(e){var b=e.target.closest('button[data-t]');if(!b)return;
  t.querySelectorAll('button').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});
  sec.querySelectorAll('.fb[data-tome]').forEach(function(f){f.hidden=f.dataset.tome!=='Tome '+b.dataset.t;if(!f.hidden)f.classList.add('in')})})})})();
/* Barre d'achat téléphone : après le haut de page, sauf quand le livre est déjà à l'écran */
(function(){var b=document.querySelector('.sbar');if(b&&b.dataset.cls){try{localStorage.setItem('sh-last',b.dataset.cls)}catch(e){}}if(!b||b.classList.contains('ch-sb')||!document.querySelector('.phero')||!('IntersectionObserver'in window))return;
 var hero=document.querySelector('.phero'),zones=[...document.querySelectorAll('#livre,#apercu')],past=false,near=new Set();
 /* « Voir le livre » descend au livre ; une fois le livre vu, la barre devient « Commander » */
 var va=b.querySelector('a[data-voir]');
 function upd(){if(near.size&&va){va.href=va.dataset.voir;va.removeAttribute('data-voir');va.textContent='🛒 Commander';va=null}b.classList.toggle('on',past&&!near.size)}
 new IntersectionObserver(function(es){past=!es[0].isIntersecting;upd()}).observe(hero);
 var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?near.add(e.target):near.delete(e.target)});upd()},{threshold:.15});
 zones.forEach(function(z){io.observe(z)});})();
/* La promo s'efface seule après sa date de fin (même si le site n'a pas été reconstruit) */
document.querySelectorAll('.of-promo[data-until]').forEach(function(e){var d=e.dataset.until;if(d&&new Date()>new Date(d+'T23:59:59')){var s=e.nextSibling;if(s&&s.nodeType===3&&/^\s*·/.test(s.textContent))s.remove();e.remove()}});

/* Temps de chargement réel des visiteurs → pixel Meta (événement « Chargement »), une fois par page vue.
   Envoyé 5 s après le chargement, ou dès que le visiteur quitte la page (même s'il part avant l'affichage). */
(function(){
  if(!window.__px||!('performance' in window))return;
  var fcp=0,lcp=0,sent=0,t0=Date.now();
  try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.name==='first-contentful-paint')fcp=e.startTime})}).observe({type:'paint',buffered:true})}catch(e){}
  try{new PerformanceObserver(function(l){var e=l.getEntries();if(e.length)lcp=e[e.length-1].startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}
  var s=function(ms){return Math.round(ms/100)/10};
  function data(left){
    var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{};
    var shown=lcp||fcp, ua=navigator.userAgent, c=navigator.connection||{};
    var app=/Instagram/i.test(ua)?'Instagram':/FBAN|FBAV|FB_IAB/i.test(ua)?'Facebook':/Messenger/i.test(ua)?'Messenger':/TikTok|BytedanceWebview|musical_ly/i.test(ua)?'TikTok':'Navigateur';
    var p=location.pathname, page=p==='/'?'accueil':p.indexOf('/chapitres/')===0?'cours':p.split('/')[1]||'autre';
    var src=(location.search.match(/[?&]utm_source=([^&]+)/)||[])[1]||(document.referrer?'lien':'direct');
    var v=!shown?(left?'parti avant affichage':'pas mesuré'):shown<1000?'moins de 1 s':shown<2000?'1 à 2 s':shown<3000?'2 à 3 s':shown<5000?'3 à 5 s':'plus de 5 s';
    return {vitesse:v,affichage_s:s(shown),texte_s:s(fcp),serveur_s:s(nav.responseStart||0),temps_sur_page_s:s(Date.now()-t0+(nav.startTime||0)),
      app:app,reseau:c.effectiveType||'inconnu',visite:navigator.serviceWorker&&navigator.serviceWorker.controller?'retour':'1re visite',page:page,source:decodeURIComponent(src)};
  }
  function send(left){
    if(sent)return;sent=1;var d=data(left);
    try{
      if(!left&&window.fbq){fbq('trackCustom','Chargement',d);return}
      var q='https://www.facebook.com/tr?id='+window.__px+'&ev=Chargement&noscript=1&dl='+encodeURIComponent(location.href);
      for(var k in d)q+='&cd['+k+']='+encodeURIComponent(d[k]);
      if(!(navigator.sendBeacon&&navigator.sendBeacon(q)))new Image().src=q;
    }catch(e){}
  }
  addEventListener('load',function(){setTimeout(function(){send(false)},5000)});
  addEventListener('pagehide',function(){send(true)});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')send(true)});
})();

/* Cours : barre « Commander » fixe avec le livre de la classe de l'élève */
(function(){var b=document.querySelector('.ch-sb');if(!b)return;var D=JSON.parse(b.dataset.c),g=function(k){try{return localStorage.getItem(k)}catch(e){return null}};
function set(k){if(!D[k])return;b.querySelector('b').textContent='Livre '+D[k].n;b.querySelector('a').href=D[k].s;b.dataset.k=k}
var k=[g('sh-last'),g('sh-cls')].filter(function(x){return x&&D[x]})[0];
if(k){set(k);var chip=document.querySelector('.nx-pick .fchip[data-f="'+k+'"]');if(chip&&!chip.classList.contains('on'))chip.click()}else set(Object.keys(D)[0]);
document.querySelectorAll('.nx-pick .fchip').forEach(function(c){c.addEventListener('click',function(){set(c.dataset.f)})});
var end=document.querySelector('.ch-next'),near=false;
if(end&&'IntersectionObserver'in window)new IntersectionObserver(function(es){near=es[0].isIntersecting;upd()},{threshold:.05}).observe(end);
function upd(){b.classList.toggle('on',scrollY>500&&!near)}addEventListener('scroll',upd,{passive:true});upd()})();
