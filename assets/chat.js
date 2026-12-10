// Sahalha – assistant de révision (chat du site). Tout tourne dans le navigateur : pas de serveur, pas de Meta.
// Données : /assets/chat.json (généré par build.py à partir de content/site.json).
(()=>{
const fab=document.querySelector('.chat-fab');if(!fab)return;
const ls={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let D=null,box=null,log=null,inp=null,cls=null,lastQ='';

const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
// mot-clé trouvé dans le texte (mot entier, pluriel/suffixe court toléré)
const has=(t,k)=>new RegExp('(^| )'+k.replace(/ /g,' ')+(/[a-z]$/.test(k)?'[a-z]{0,2}':'')+'( |$)').test(t);
const any=(t,ks)=>ks.some(k=>has(t,k));

const LEVEL_KW={'2sc':['2eme sc','2eme sciences','2eme science','2 sc','2sc','2 eme sc','deuxieme sc','2eme scien'],
  '2info':['2eme info','2eme informatique','2 info','2info','2 eme info','deuxieme info'],
  '3sc':['3eme','3eme sc','3eme sciences','3 sc','3sc','3 eme','troisieme'],
  '3info':['3eme info','3eme informatique','3 info','3info','3 eme info','3eme si','3si','troisieme info','3eme sciences informatique','3eme sciences de l informatique'],
  'bac':['bac','4eme','4 eme','4eme sc','bac sc','terminale','quatrieme'],
  'baceco':['bac eco','baceco','4eme eco','4 eme eco','4eme economie','bac economie','eco gestion','economie et gestion','eco']};
// « 3ème info » contient aussi « 3ème », « bac éco » contient aussi « bac » : la classe la plus précise gagne
const MORE_PRECISE={'3info':'3sc','baceco':'bac'};
const KW={
  fiches:['fiche','pdf','resume','rappel','telecharger','download','document','cours','gratuit'],
  exos:['exercice','exo','serie','correction','corrige','devoir','entrainement','feuillete','apercu'],
  livre:['prix','9adech','kadech','bkadech','b9adech','soum','tarif','livre','ktab','kteb','ebook','book','pack','offre','promo'],
  commander:['commande','commander','nechri','nchri','acheter','achat','order','paiement','livraison'],
  formation:['formation','particulier','prive','coaching','seance','wa7di'],
  videos:['video','youtube','live','tiktok','vid'],
  groupe:['groupe','group','communaute','community','rejoindre','join','channel'],
  akram:['akram','humain','aide','help','contact','mochkla','probleme','sou2el','question','whatsapp','numero','tel'],
  hello:['aslema','asslema','salam','salem','ahla','bonjour','bonsoir','slt','salut','hello','hi','cc','coucou','marhba'],
  merci:['merci','mercii','y3aychek','ya3tik','chokran','thanks','barcha']};
const STOP=new Set(['fiche','de','des','du','la','le','les','et','a','par','pour','structures','structure','algorithme','programmation','sciences','eme','complet']);

// ---------- rendu
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function scroll(){requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight})}
function say(text,{links=[],chips=[],cards=[]}={}){
  const m=el('div','cm bot');
  text.split('\n').forEach((l,i)=>{if(i)m.appendChild(document.createElement('br'));m.appendChild(document.createTextNode(l))});
  if(cards.length){const w=el('div','cc');cards.forEach(c=>{const a=el('a','ccard');a.href=c.href;a.target='_blank';a.rel='noopener';
    a.appendChild(el('span','ci','📄'));const t=el('span','ct');t.appendChild(el('b',null,c.t));t.appendChild(el('small',null,c.s));a.appendChild(t);w.appendChild(a)});m.appendChild(w)}
  if(links.length){const w=el('div','cl');links.forEach(l=>{const a=el('a','clink',l.t);a.href=l.href;if(!l.same){a.target='_blank';a.rel='noopener'}if(l.on)a.addEventListener('click',l.on);w.appendChild(a)});m.appendChild(w)}
  typing(()=>{log.appendChild(m);if(chips.length)chipRow(chips);scroll()});
}
function me(text){log.querySelectorAll('.chips').forEach(c=>c.remove());const m=el('div','cm me',text);log.appendChild(m);scroll()}
function chipRow(chips){log.querySelectorAll('.chips').forEach(c=>c.remove());const w=el('div','chips');
  chips.forEach(([t,fn])=>{const b=el('button','chip',t);b.type='button';b.onclick=()=>{me(t);fn()};w.appendChild(b)});log.appendChild(w)}
let q=Promise.resolve();
function typing(done){q=q.then(()=>new Promise(r=>{const t=el('div','cm bot typing');t.append(el('i'),el('i'),el('i'));log.appendChild(t);scroll();
  setTimeout(()=>{t.remove();done();r()},380)}))}

// ---------- contenu
const C=()=>D.classes.find(c=>c.k===cls);
const levelChips=()=>D.classes.map(c=>[c.short,()=>pick(c.k)]);
const wa=txt=>D.wa+'?text='+encodeURIComponent(txt);
function menu(){const c=C();return [
  ['📥 Fiches gratuites',fiches],['👀 Feuillette le livre',exos],['📘 Livre & offres',livre],['🎥 Vidéos & lives',videos],
  ['🎓 Formation perso',formation],['📢 Groupe WhatsApp',groupe],['🙋 Parler à Akram',akram],['🔄 '+(c?'Changer de classe':'Ma classe'),change]]}
function welcome(){
  say("Ahla bik fi Sahalha Teshel 👋📘\nEna m3ak bech n3awnek fel révision mta3 l'informatique 💪\n9olli, chnoua ta9ra el 3am hedha ? 👇",{chips:levelChips()});
}
function pick(k){cls=k;ls.s('sh-cls',k);const c=C();
  try{window.fbq&&fbq('trackCustom','ChatClasse',{classe:c.short})}catch(e){}
  say(`Mriguel, ${c.short} ✅\nChnowa t7eb ? Ekhtar 👇`,{chips:menu()})}
function need(fn){if(cls)return fn();say("9olli 9bal, f anahi classe ? 👇",{chips:D.classes.map(c=>[c.short,()=>{cls=c.k;ls.s('sh-cls',c.k);fn()}])})}
function after(){ // invitation WhatsApp : 1 fois par jour max, comme le bot Instagram
  const t=+ls.g('sh-chat-cta')||0;
  if(Date.now()-t>864e5&&ls.g('sh-joined')!=='1'){ls.s('sh-chat-cta',Date.now());
    say("📢 Bech ma yfoutek 7atta chay : fiches jdod, lives w annonces yousslou l'communauté WhatsApp 9bal ay blasa 👇",{links:[{t:'💬 Rejoindre la communauté',href:D.wa_comm,on:()=>ls.s('sh-joined','1')}],chips:menu()});
  }else q=q.then(()=>{chipRow(menu());scroll()});
}
function fiches(){need(()=>{const c=C();
  say(`📥 El fiches gratuites mta3 ${c.short} (PDF) 👇\nIkliki 3al fiche bech t7allha wala tsajjelha.`,{cards:c.fiches.map(f=>({t:f.t,s:'PDF gratuit'+(f.p?` · ${f.p} pages`:''),href:f.pdf}))});
  after()})}
function exos(){need(()=>{const c=C();const here=location.pathname.startsWith(c.url)&&document.getElementById('apercu');
  say(`✍️ Feuillette el ktab mta3 ${c.short} : rappel du cours, série kemla + correction mte3ha 👇\nKol les séries w les corrections mawjoudin fel ktab 📘`,
    {links:[{t:'👀 Feuilleter le livre',href:c.url+'#apercu',same:true,on:here?(e=>{e.preventDefault();close();document.getElementById('apercu').scrollIntoView({behavior:'smooth'})}):null},{t:'🙋 Sou2el 3la exercice ? Ab3ath l\'Akram',href:wa(`Ahla Akram 👋 (${c.short}) ${lastQ}`.trim())}]});
  after()})}
function livre(){need(()=>{const c=C();
  say(`📘 Les offres mta3 ${c.short} (livres, packs, vidéos) — dima à jour.\nLes prix el kol mawjoudin fel boutique 👇\nFel ktab : Rappel du cours + Séries d'exercices + Corrections détaillées ✅`,
    {links:[{t:'🛒 Offres '+c.short,href:c.shop},{t:'📦 Pack réussite (Livre + Vidéos)',href:D.pack}]});
  after()})}
function videos(){say("🎥 Cours w lives gratuits 3al YouTube, w kol nhar vidéos jdod 3al TikTok 🔥",{links:[{t:'▶️ YouTube',href:D.yt},{t:'🎵 TikTok',href:D.tiktok}]});after()}
function formation(){const c=C();
  say("🎓 T7eb formation perso (wa7dek, m3a Akram) ?\nAb3athlou message 3al WhatsApp w yetfehmou m3ak 3al niveau, el wa9t w el prix 👇",
    {links:[{t:'💬 Écrire à Akram',href:wa(`Ahla Akram 👋 N7eb formation perso${c?' – '+c.short:''}.`)}],chips:menu()})}
function groupe(){ls.s('sh-joined','1');say("👥 Odkhol lel communauté WhatsApp mte3na : alertes 9bal les lives w les fiches jdod 👇",{links:[{t:'💬 Rejoindre la communauté',href:D.wa_comm}],chips:menu()})}
function akram(){const c=C();
  say("🙋 Ab3ath sou2alek l'Akram 3al WhatsApp, yjewbek houwa fi a9rab wa9t 👇",
    {links:[{t:'💬 Écrire à Akram',href:wa(`Ahla Akram 👋${c?' ('+c.short+')':''} ${lastQ}`.trim())}],chips:menu()})}
function change(){say("F anahi classe ? 👇",{chips:levelChips()})}

// ---------- texte libre
function answer(raw){const t=norm(raw);if(!t)return;lastQ=raw.trim().slice(0,300);
  // classe
  let lv=Object.keys(LEVEL_KW).filter(k=>any(t,LEVEL_KW[k]));
  lv=lv.filter(k=>!lv.some(p=>MORE_PRECISE[p]===k));
  // fiche précise ?
  const num=(t.match(/fiche (\d{1,2})/)||[])[1];
  let best=null,score=0;
  const ck=lv.length===1?lv[0]:cls,pool=(D.classes.find(x=>x.k===ck)||{}).fiches||D.fiches;  // « fiche 3 » = numéro dans la classe
  pool.forEach(f=>{let s=0;if(num&&f.n===+num)s=5;
    norm(f.t).split(' ').filter(w=>w.length>2&&!STOP.has(w)&&!/^\d+$/.test(w)).forEach(w=>{if(has(t,w))s++});
    if(s>score){score=s;best=f}});
  if(lv.length===1&&!any(t,KW.fiches)&&!any(t,KW.livre)&&score<2&&!num)return pick(lv[0]);
  if(lv.length===1){cls=lv[0];ls.s('sh-cls',cls)}
  if(best&&(score>=2||num)){
    const forMe=!cls||best.c.includes(cls);
    say(`📄 Haw el fiche eli t7ebha 👇${forMe?'':`\n(Rod belek : hedhi mech fel programme mta3 ${C().short}.)`}`,{cards:[{t:best.t,s:'PDF gratuit'+(best.p?` · ${best.p} pages`:''),href:best.pdf}]});return after()}
  if(any(t,KW.formation))return formation();
  if(any(t,KW.commander)||any(t,KW.livre))return livre();
  if(any(t,KW.exos))return exos();
  if(any(t,KW.fiches))return fiches();
  if(any(t,KW.videos))return videos();
  if(any(t,KW.groupe))return groupe();
  if(any(t,KW.akram))return akram();
  if(any(t,KW.merci))return say("Bla jmil 🙏 Bel twafi9 fel 9raya 💪",{chips:menu()});
  if(any(t,KW.hello))return cls?say(`Ahla bik 👋 (${C().short})\nChnowa t7eb ? Ekhtar 👇`,{chips:menu()}):welcome();
  say("Ma fhemtekch mlih 😅\nEkhtar mel menu, wala ekteb esm el fiche (ex : « boucle pour », « tri à bulles »), wala ab3ath sou2alek l'Akram 👇",
    {links:[{t:'💬 Demander à Akram',href:wa(`Ahla Akram 👋${cls?' ('+C().short+')':''} ${lastQ}`.trim())}],chips:cls?menu():levelChips()});
}

// ---------- fenêtre
function build(){
  box=el('div','chat');box.setAttribute('role','dialog');box.setAttribute('aria-label','Discuter avec Sahalha');box.hidden=true;
  const h=el('div','ch');const av=el('span','cav');av.innerHTML=fab.dataset.hat||'';const ti=el('div','cti');ti.appendChild(el('b',null,'Sahalha Teshel'));ti.appendChild(el('small',null,'Répond tout de suite · gratuit'));
  const x=el('button','cx','×');x.type='button';x.setAttribute('aria-label','Fermer');x.onclick=close;h.append(av,ti,x);
  log=el('div','clog');log.setAttribute('aria-live','polite');
  const f=el('form','cf');inp=el('input');inp.type='text';inp.placeholder='Ekteb houni… (ex : boucle pour)';inp.setAttribute('aria-label','Ton message');inp.maxLength=300;inp.autocomplete='off';
  const s=el('button','cs','➤');s.type='submit';s.setAttribute('aria-label','Envoyer');f.append(inp,s);
  f.onsubmit=e=>{e.preventDefault();const v=inp.value.trim();if(!v)return;inp.value='';me(v);answer(v)};
  box.append(h,log,f);document.body.appendChild(box);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden)close()});
}
async function open(){
  if(!box)build();
  box.hidden=false;requestAnimationFrame(()=>box.classList.add('on'));fab.classList.add('open');fab.setAttribute('aria-expanded','true');
  if(!D){try{D=await (await fetch('/assets/chat.json?v='+(fab.dataset.v||''))).json()}catch(e){say("Mochkla fel connexion 😅 Ab3athli 3al WhatsApp 👇",{links:[{t:'💬 WhatsApp',href:fab.dataset.wa}]});return}
    const saved=ls.g('sh-cls');const pageCls=(D.classes.find(c=>location.pathname.startsWith(c.url))||{}).k;
    cls=D.classes.some(c=>c.k===saved)?saved:null;
    if(cls)say(`Ahla bik men jdid 👋\nChnowa t7eb ? Ekhtar 👇`,{chips:menu()});
    else if(pageCls){welcome()}
    else welcome();
    try{window.fbq&&fbq('trackCustom','ChatOpen')}catch(e){}
  }
  if(matchMedia('(min-width:700px)').matches)setTimeout(()=>inp.focus(),250);
}
function close(){box.classList.remove('on');fab.classList.remove('open');fab.setAttribute('aria-expanded','false');setTimeout(()=>{box.hidden=true},250);fab.focus()}
fab.addEventListener('click',()=>{box&&!box.hidden?close():open()});
})();
