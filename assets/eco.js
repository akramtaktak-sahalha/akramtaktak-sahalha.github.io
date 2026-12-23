/* Sujet blanc Bac Eco : requetes Access + Pandas, tout dans le navigateur (aucun envoi). ECO.acc = Access, ECO.py = Pandas, ECO.mount = page */
(function(){"use strict";
var ECO=window.ECO={};
/* ---------- outils ---------- */
function E(m){this.m=m}                       // erreur expliquee a l'eleve
function fail(m){throw new E(m)}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function quotes(s){return String(s).replace(/[\u201c\u201d\u201e\u00ab\u00bb\u2033]/g,'"').replace(/[\u2018\u2019\u2032]/g,"'").replace(/[\u00a0\u202f]/g," ")}
function iso(s){var m=/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2}|\d{4})$/.exec(String(s).trim());if(!m)return null;var y=+m[3];if(m[3].length==2)y+=2000;var d=new Date(Date.UTC(y,+m[2]-1,+m[1]));
 if(d.getUTCMonth()!=+m[2]-1||d.getUTCDate()!=+m[1])return null;return d.toISOString().slice(0,10)}
function fr(d){return d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4)}
function day(d,k){var x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)}
function rnd(x){return Math.round(x*1e9)/1e9}
function show(v,t){if(v==null)return "";if(t=="D")return fr(v);if(typeof v=="number")return String(rnd(v)).replace(".",",");return String(v)}
function near(a,b){return typeof a=="number"&&typeof b=="number"?Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a),Math.abs(b)):a===b}
function low(s){return String(s).toLowerCase()}
function lev(a,b){a=low(a);b=low(b);var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){var q=[i];for(j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]==b[j-1]?0:1));p=q}return p[b.length]}
function closest(x,L){var b=null,n=String(x).length<4?2:3;L.forEach(function(l){var d=lev(x,l);if(d<n){n=d;b=l}});return b}
/* ---------- Access : criteres ---------- */
var KW={et:"ET",and:"ET",ou:"OU",or:"OU",entre:"ENTRE",between:"ENTRE",comme:"COMME",like:"COMME",est:"EST",is:"EST",pas:"PAS",not:"PAS",null:"NULL",dans:"IN","in":"IN"};
var TN={T:"du texte",N:"un nombre",D:"une date"};
function critTok(s){var i=0,o=[],m;while(i<s.length){var r=s.slice(i);
  if(m=/^\s+/.exec(r)){}
  else if(r[0]=='"'){m=/^"([^"]*)"/.exec(r);if(!m)fail("Il manque un guillemet : un texte s'écrit \"comme ça\".");o.push({k:"str",v:m[1]})}
  else if(m=/^'([^']*)'/.exec(r))o.push({k:"str",v:m[1]});
  else if(r[0]=="#"){m=/^#([^#]*)#/.exec(r);if(!m)fail("Il manque un dièse : une date s'écrit #jj/mm/aaaa#.");var d=iso(m[1]);if(!d)fail("« "+m[1]+" » n'est pas une date correcte. Écris #jj/mm/aaaa#, par exemple #15/03/2026#.");o.push({k:"date",v:d})}
  else if(r[0]=="["){m=/^\[([^\[\]]*)\]/.exec(r);if(!m)fail("Il manque un crochet : un paramètre s'écrit [Ta question :].");if(!m[1].trim())fail("Écris une question entre les crochets, par exemple [Donner le numéro :].");o.push({k:"par",v:m[1].trim()})}
  else if(r[0]=="]")fail("Il manque le crochet ouvrant [.");
  else if(m=/^(<=|>=|<>|=<|=>|!=|==|<|>|=)/.exec(r)){var p={"=<":"<=","=>":">=","!=":"<>","==":"="}[m[1]];if(p)fail("Dans Access, « "+m[1]+" » s'écrit « "+p+" ».");o.push({k:"op",v:m[1]})}
  else if(m=/^[();]/.exec(r))o.push({k:m[0]});
  else if(m=/^[^\s"#\[\]()<>=;]+/.exec(r)){var w=m[0],k=KW[low(w)];
    if(k)o.push({k:k,w:w});else if(/^-?\d+([.,]\d+)?$/.test(w))o.push({k:"num",v:parseFloat(w.replace(",",".")),w:w});else if(iso(w))o.push({k:"date",v:iso(w),bare:1,w:w});else o.push({k:"bare",w:w})}
  else fail("Je ne comprends pas « "+r[0]+" » ici.");
  i+=m[0].length}
 return o}
function conv(x,t){if(x==null)return null;x=String(x).trim();if(t=="T")return x;if(t=="N"){var n=parseFloat(x.replace(",","."));return isNaN(n)?null:n}return iso(x)}
function cmp(a,b){if(typeof a=="string"&&typeof b=="string"){a=low(a);b=low(b)}return a<b?-1:a>b?1:0}
/* t : type du champ (T, N, D) ; champs : noms des champs des tables ajoutees */
function parseCrit(src,t,champs){src=quotes(src).trim();if(!src)return null;var T=critTok(src),i=0,pars=[],consts=[],notes={};
 function pk(){return T[i]||{}}
 function val(){var x=T[i++];if(!x)fail("Il manque une valeur à la fin du critère.");
  if(x.k=="par"){if(champs.some(function(c){return low(c)==low(x.v)}))fail("["+x.v+"] est le nom d'un champ : Access ne posera pas de question. Écris une vraie question, par exemple [Donner "+x.v+" :].");
   if(pars.indexOf(x.v)<0)pars.push(x.v);return {g:function(P){return conv(P[x.v],t)},s:"["+x.v+"]"}}
  var v;
  if(t=="T"){if(x.k=="str"){consts.push(x.v);return {g:function(){return x.v},s:'"'+x.v+'"'}}
   if(x.k=="bare"||x.k=="num"||x.k=="date"&&x.bare){var w=x.w;while(pk().k=="bare"||pk().k=="num")w+=" "+T[i++].w;notes.q=1;consts.push(w);return {g:function(){return w},s:'"'+w+'"',b:1}}
   fail("Ici il faut un texte entre guillemets.")}
  if(t=="N"){if(x.k=="num"){v=x.v;consts.push(v);return {g:function(){return v},s:show(v)}}
   if(x.k=="str")fail("Type de données incompatible : ce champ contient un nombre. Un nombre s'écrit sans guillemets.");
   fail(x.k=="date"?"Ce champ contient un nombre, pas une date.":"« "+(x.w||x.k)+" » n'est pas un nombre.")}
  if(x.k=="date"){v=x.v;consts.push(v);if(x.bare)notes.d=1;return {g:function(){return v},s:"#"+fr(v)+"#"}}
  if(x.k=="str")fail("Type de données incompatible : une date s'écrit entre dièses, #jj/mm/aaaa#, pas entre guillemets.");
  fail("Ce champ contient une date : écris #jj/mm/aaaa#, par exemple #15/03/2026#.")}
 function rel(o,v){return function(x,P){var y=v.g(P);if(x==null||y==null)return false;var c=near(x,y)?0:cmp(x,y);return o=="="?c==0:o=="<>"?c!=0:o=="<"?c<0:o==">"?c>0:o=="<="?c<=0:c>=0}}
 function like(p){return function(x){if(x==null)return false;var re="^"+p.replace(/[.+^${}()|\\]/g,"\\$&").replace(/\*/g,".*").replace(/\?/g,".")+"$";return new RegExp(re,"i").test(show(x,t))}}
 function term(){var x=pk(),v,w;
  if(x.k=="PAS"){i++;v=term();return {f:function(a,P){return a!=null&&!v.f(a,P)},s:"Pas "+v.s}}
  if(x.k=="("){i++;v=or();if(pk().k!=")")fail("Il manque une parenthèse fermante.");i++;return {f:v.f,s:"("+v.s+")"}}
  if(x.k=="ENTRE"){i++;v=val();if(pk().k!="ET")fail("Après Entre, il faut deux valeurs séparées par Et : Entre … Et …");i++;w=val();
   return {f:function(a,P){var p=v.g(P),q=w.g(P);if(a==null||p==null||q==null)return false;if(cmp(p,q)>0){var z=p;p=q;q=z}return cmp(a,p)>=0&&cmp(a,q)<=0},s:"Entre "+v.s+" Et "+w.s}}
  if(x.k=="COMME"){i++;var y=T[i++];if(y&&y.k=="par"){i--;var pv=val();return {f:function(a,P){var z=pv.g(P);return z!=null&&like(String(z))(a)},s:"Comme "+pv.s}}if(!y||y.k!="str"&&y.k!="bare")fail("Après Comme, il faut un modèle entre guillemets, par exemple Comme \"A*\".");var p=y.k=="str"?y.v:y.w;consts.push(p.replace(/[*?]/g,""));return {f:like(p),s:'Comme "'+p+'"'}}
  if(x.k=="EST"){i++;var n=0;if(pk().k=="PAS"){n=1;i++}if(pk().k!="NULL")fail("Écris Est Null ou Est Pas Null.");i++;return {f:function(a){return (a==null||a==="")==!n},s:n?"Est Pas Null":"Est Null"}}
  if(x.k=="NULL"){i++;return {f:function(a){return a==null},s:"Est Null"}}
  if(x.k=="IN"){i++;if(pk().k!="(")fail("Écris In (\"valeur1\";\"valeur2\").");i++;var L=[];for(;;){L.push(val());if(pk().k==";"){i++;continue}break}if(pk().k!=")")fail("Il manque une parenthèse fermante.");i++;return {f:function(a,P){return L.some(function(l){return rel("=",l)(a,P)})},s:"In ("+L.map(function(l){return l.s}).join(";")+")"}}
  if(x.k=="op"){i++;v=val();return {f:rel(x.v,v),s:x.v+v.s}}
  if(x.k=="bare"&&t=="T"&&/[*?]/.test(x.w)){i++;return {f:like(x.w),s:'Comme "'+x.w+'"'}}
  if(!x.k||x.k=="ET"||x.k=="OU")fail("Il manque une condition "+(i?"après":"avant")+" « "+((i?T[i-1].w:x.w)||"")+" ».");
  v=val();return {f:rel("=",v),s:v.s}}
 function and(){var a=term();while(pk().k=="ET"){i++;(function(p,q){a={f:function(x,P){return p.f(x,P)&&q.f(x,P)},s:p.s+" Et "+q.s}})(a,term())}return a}
 function or(){var a=and();while(pk().k=="OU"){i++;(function(p,q){a={f:function(x,P){return p.f(x,P)||q.f(x,P)},s:p.s+" Ou "+q.s}})(a,and())}return a}
 var r=or();if(i<T.length)fail("Je ne comprends pas la fin du critère : « "+(T[i].w||T[i].v||T[i].k)+" ». Il manque peut-être Et ou Ou.");
 return {f:r.f,s:r.s,pars:pars,consts:consts,note:notes.q?"Access ajoute les guillemets tout seul. Sur une copie écrite, mets-les toi-même.":notes.d?"Access ajoute les dièses tout seul. Sur une copie écrite, mets-les toi-même.":""}}
/* ---------- Access : expressions (champ calcule, mise a jour) ---------- */
var FN={"année":["Année",function(d){return +d.slice(0,4)}],mois:["Mois",function(d){return +d.slice(5,7)}],jour:["Jour",function(d){return +d.slice(8,10)}]};FN.annee=FN.year=FN["année"];FN.month=FN.mois;FN.day=FN.jour;
/* champs : [{k:"TABLE.f", n:"f", t:"N"}] */
function parseExpr(src,champs){src=quotes(src).trim();var alias="",m=/^\s*([^:\[\]"'*+\/()=]+?)\s*:\s*(.+)$/.exec(src);if(m){alias=m[1];src=m[2]}src=src.replace(/^=\s*/,"").replace(/(\[[^\]]*\]|[A-Za-zÀ-ÿ_][\wÀ-ÿ]*)\s*[!.]\s*(\[[^\]]*\]|[A-Za-zÀ-ÿ_][\wÀ-ÿ]*)/g,function(z,a,b){return "["+(a+"."+b).replace(/[\[\]]/g,"")+"]"});
 var i=0,deps=[];function ws(){while(src[i]==" ")i++}
 function fld(n){var c=champs.filter(function(c){return low(c.n)==low(n)||low(c.k)==low(n)})[0];if(!c){var s=closest(n,champs.map(function(c){return c.n}));fail("Aucun champ ne s'appelle « "+n+" » dans les tables ajoutées : Access demanderait sa valeur."+(s?" Tu voulais écrire ["+s+"] ?":""))}
  if(deps.indexOf(c.k)<0)deps.push(c.k);return {g:function(r){return r[c.k]},t:c.t,s:"["+c.n+"]",k:c.k}}
 function atom(){ws();var r=src.slice(i),m;if(!r)fail("L'expression n'est pas finie : il manque une valeur.");
  if(r[0]=="("){i++;var a=sum();ws();if(src[i]!=")")fail("Il manque une parenthèse fermante.");i++;return {g:a.g,t:a.t,s:"("+a.s+")"}}
  if(r[0]=="-"){i++;var b=atom();return {g:function(x){return -b.g(x)},t:"N",s:"-"+b.s}}
  if(m=/^\d+([.,]\d+)?/.exec(r)){i+=m[0].length;ws();if(src[i]=="%")fail("Access ne connaît pas le signe % ici. Augmenter de 10 %, c'est multiplier par 1,1.");var v=parseFloat(m[0].replace(",","."));return {g:function(){return v},t:"N",s:show(v)}}
  if(m=/^\[([^\]]*)\]/.exec(r)){i+=m[0].length;return fld(m[1].trim())}
  if(m=/^"([^"]*)"|^'([^']*)'/.exec(r)){i+=m[0].length;return {g:function(){return m[1]!=null?m[1]:m[2]},t:"T",s:m[0]}}
  if(m=/^[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*/.exec(r)){i+=m[0].length;ws();var f=FN[low(m[0])];if(src[i]=="("){if(!f)fail("Je ne connais pas la fonction « "+m[0]+" ». Fonctions acceptées ici : Année, Mois, Jour.");i++;var a2=sum();ws();if(src[i]!=")")fail("Il manque une parenthèse fermante.");i++;if(a2.t!="D")fail(f[0]+" a besoin d'une date : "+f[0]+"([ChampDate]).");return {g:function(x){return f[1](a2.g(x))},t:"N",s:f[0]+"("+a2.s+")"}}return fld(m[0])}
  fail("Je ne comprends pas « "+r[0]+" » dans l'expression.")}
 function num(a,b){if(a.t!="N"||b.t!="N")fail("On ne peut calculer qu'avec des nombres.")}
 function prod(){var a=atom();for(;;){ws();var o=src[i];if(o!="*"&&o!="/")return a;i++;a=(function(p,q,o){num(p,q);return {g:function(r){return o=="*"?p.g(r)*q.g(r):p.g(r)/q.g(r)},t:"N",s:p.s+o+q.s}})(a,atom(),o)}}
 function sum(){var a=prod();for(;;){ws();var o=src[i];if(o!="+"&&o!="-")return a;i++;a=(function(p,q,o){num(p,q);return {g:function(r){return o=="+"?p.g(r)+q.g(r):p.g(r)-q.g(r)},t:"N",s:p.s+o+q.s}})(a,prod(),o)}}
 var r=sum();ws();if(i<src.length)fail("Je ne comprends pas la fin de l'expression : « "+src.slice(i)+" ».");
 return {g:r.g,t:r.t,k:r.k||null,s:(alias?alias+": ":"")+r.s,alias:alias,deps:deps}}
/* ---------- Access : execution ---------- */
var OPN={G:"Regroupement",S:"Somme",M:"Moyenne",N:"Compte",X:"Max",I:"Min",W:"Où"},OPL={S:"SommeDe",M:"MoyenneDe",N:"CompteDe",X:"MaxDe",I:"MinDe"};
function champsDe(S,tables){var o=[];S.tables.forEach(function(t){if(tables.indexOf(t.n)>=0)t.champs.forEach(function(c){o.push({k:t.n+"."+c[0],n:c[0],t:c[1],tb:t.n})})});return o}
function db(S,alt){var o={};S.tables.forEach(function(t){o[t.n]=(alt?S.alt:S.data)[t.n].map(function(r){return r.map(function(v,j){return t.champs[j][1]=="D"?iso(v):v})})});return o}
/* prepare(q) : lit la grille et explique la premiere erreur. q={type,tables,tot,cols:[{f,x,show,tri,crit,ou,op,maj}]} ; x = expression */
function prepare(S,q){if(!q.tables.length)fail("Ajoute d'abord une table : touche son nom au-dessus de la grille.");
 var F=champsDe(S,q.tables),names=F.map(function(f){return f.n}),pars=[],cols=[];
 q.cols.forEach(function(c,j){if(!c.f&&!c.x)return;var o={j:j,show:c.show!==0&&c.show!==false,tri:c.tri||"",op:q.tot&&q.type!="maj"?(c.op||"G"):""};
  try{if(c.f=="*x"||c.x){if(!c.x)fail("Écris l'expression, par exemple Mois([DateX]).");o.e=parseExpr(c.x,F);o.t=o.e.t;o.g=o.e.g;o.al=o.e.alias||"";o.k=o.e.k;o.n=o.k?o.k.split(".")[1]:o.al||"Expr"+(j+1)}
   else{var f=F.filter(function(f){return f.k==c.f})[0];if(!f)fail("La table "+c.f.split(".")[0]+" n'est plus ajoutée.");o.t=f.t;o.k=f.k;o.n=f.n;o.g=function(r){return r[f.k]}}
   if((o.op=="S"||o.op=="M")&&o.t!="N")fail(OPN[o.op]+" a besoin d'un nombre : « "+o.n+" » contient "+TN[o.t]+".");
   if(o.op=="W")o.show=false;
   var ct=o.op=="N"?"N":o.t;o.c=[parseCrit(c.crit||"",ct,names),parseCrit(c.ou||"",ct,names)];
   o.c.forEach(function(x){if(x)x.pars.forEach(function(p){if(pars.indexOf(p)<0)pars.push(p)})});
   if(q.type=="maj"&&c.maj&&c.maj.trim()){if(!o.k)fail("On met à jour un champ de la table, pas une expression.");o.maj=parseExpr(c.maj,F);if(o.maj.t!=o.t)fail("Le champ « "+o.n+" » contient "+TN[o.t]+" : la nouvelle valeur doit l'être aussi.")}
  }catch(e){if(e instanceof E)e.col=j;throw e}
  cols.push(o)});
 if(!cols.length)fail("La grille est vide : choisis un champ dans la première colonne.");
 if(q.type=="maj"){if(!cols.some(function(c){return c.maj}))fail("La ligne « Mise à jour » est vide : écris la nouvelle valeur sous le champ à changer.")}
 else if(!cols.some(function(c){return c.show}))fail("Aucun champ n'est affiché : coche au moins une case « Afficher ».");
 return {cols:cols,pars:pars}}
function joint(S,D,tables){var R=[{}];S.tables.forEach(function(t){if(tables.indexOf(t.n)<0)return;var N=[];R.forEach(function(r){D[t.n].forEach(function(v,i){var o={};for(var k in r)o[k]=r[k];t.champs.forEach(function(c,j){o[t.n+"."+c[0]]=v[j]});o["#"+t.n]=i;
   if(S.rel.every(function(l){return tables.indexOf(l[0])<0||tables.indexOf(l[1])<0||o[l[0]+"."+l[2]]===undefined||o[l[1]+"."+l[2]]===undefined||o[l[0]+"."+l[2]]===o[l[1]+"."+l[2]]}))N.push(o)})});R=N});var z=S.tables.filter(function(t){return tables.indexOf(t.n)>=0}).pop();if(z)R.sort(function(a,b){return a["#"+z.n]-b["#"+z.n]});return R}
function filtre(cols,get,P){var A=[0,1].map(function(l){return cols.filter(function(c){return c.c[l]})});if(!A[0].length&&!A[1].length)return function(){return true};
 return function(r){return A.some(function(cs,l){return cs.length&&cs.every(function(c){return c.c[l].f(get(c,r),P)})})}}
function run(S,q,D,P){P=P||{};var p=prepare(S,q),C=p.cols,R=joint(S,D,q.tables);
 if(q.type=="maj"){var ok=filtre(C,function(c,r){return c.g(r)},P),mj=C.filter(function(c){return c.maj}),tb=mj[0].k.split(".")[0],T=S.tables.filter(function(t){return t.n==tb})[0],rows=D[tb].map(function(r){return r.slice()}),ch={};
  R.filter(ok).forEach(function(r){mj.forEach(function(c){var a=c.k.split(".");if(a[0]!=tb)return;var j=T.champs.map(function(x){return x[0]}).indexOf(a[1]);rows[r["#"+tb]][j]=c.maj.g(r);ch[r["#"+tb]+","+j]=1})});
  var n={};for(var k in ch)n[k.split(",")[0]]=1;return {maj:1,n:Object.keys(n).length,tb:tb,cols:T.champs.map(function(c){return {n:c[0],t:c[1]}}),rows:rows,ch:ch}}
 var out;
 if(!q.tot)out=R.filter(filtre(C,function(c,r){return c.g(r)},P)).map(function(r){return C.map(function(c){return c.g(r)})});
 else{var W=C.filter(function(c){return c.op=="W"}),O=C.filter(function(c){return c.op!="W"}),G=O.filter(function(c){return c.op=="G"}),M={},keys=[];
  R.filter(filtre(W,function(c,r){return c.g(r)},P)).forEach(function(r){var k=JSON.stringify(G.map(function(c){return c.g(r)}));if(!M[k]){M[k]=[];keys.push(k)}M[k].push(r)});
  if(!G.length&&!keys.length){M["[]"]=[];keys=["[]"]}
  keys.sort(function(a,b){a=JSON.parse(a);b=JSON.parse(b);for(var i=0;i<a.length;i++){var d=cmp(a[i],b[i]);if(d)return d}return 0});
  out=keys.map(function(k){var L=M[k];return C.map(function(c){if(c.op=="W")return null;if(c.op=="G")return c.g(L[0]);var v=L.map(c.g).filter(function(x){return x!=null}),s=0;if(c.op=="N")return v.length;if(!v.length)return null;if(c.op=="S"||c.op=="M"){v.forEach(function(x){s+=x});return c.op=="S"?s:s/v.length}
    return v.reduce(function(a,b){return (cmp(b,a)>0)==(c.op=="X")?b:a})})});
  out=out.filter(filtre(O,function(c,r){return r[C.indexOf(c)]},P))}
 var T2=C.map(function(c,i){return [i,c.tri]}).filter(function(x){return x[1]});
 if(T2.length)out=out.map(function(r,i){return [r,i]}).sort(function(a,b){for(var k=0;k<T2.length;k++){var i=T2[k][0],x=a[0][i],y=b[0][i],d=typeof x=="string"&&C[i].t=="T"?x.localeCompare(y,"fr"):cmp(x,y);if(d)return T2[k][1]=="D"?-d:d}return a[1]-b[1]}).map(function(x){return x[0]});
 var V=C.map(function(c,i){return i}).filter(function(i){return C[i].show});
 return {cols:V.map(function(i){var c=C[i];return {n:c.al||(OPL[c.op]||"")+c.n,t:c.op=="N"?"N":c.t,j:c.j,i:i}}),rows:out.map(function(r){return V.map(function(i){return r[i]})}),all:out,C:C}}
/* ---------- Access : correction ---------- */
function canon(S,k){if(!k)return k;var a=k.split(".");return S.rel.some(function(l){return l[2]==a[1]&&(l[0]==a[0]||l[1]==a[0])})?"~."+a[1]:k}
function refQ(q){return {type:q.type||"sel",tables:q.tables,tot:q.tot||0,cols:q.cols.map(function(c){return {f:c.f,show:c.show===0?0:1,tri:c.tri||"",crit:c.crit||"",ou:c.ou||"",op:c.op||"",maj:c.maj||""}})}}
function setsOf(q){return [[0,q.params||[]]].concat((q.altparams||[[]]).map(function(p){return [1,p]}))}
function parOf(p,v){var o={};p.pars.forEach(function(n,i){o[n]=v[i]!=null?v[i]:v[0]});return o}
function nomOf(k){return k.split(".")[1]}
/* valeurs d'essai pour comparer deux criteres sur un champ */
function probes(S,k,cs){var a=k.split("."),T=S.tables.filter(function(t){return t.n==a[0]})[0],j=T.champs.map(function(c){return c[0]}).indexOf(a[1]),t=T.champs[j][1],L=[],B=[];
 [S.data,S.alt].forEach(function(d){d[a[0]].forEach(function(r){L.push(t=="D"?iso(r[j]):r[j])})});
 cs.forEach(function(c){if(t=="N"&&typeof c=="number")B.push(c,c-1,c+1);else if(t=="D"&&/^\d{4}-/.test(c))B.push(c,day(c,-1),day(c,1));else if(t=="T"&&typeof c=="string")B.push(c)});
 var o=[];B.concat(L).forEach(function(v){if(o.indexOf(v)<0)o.push(v)});return {t:t,v:o}}
function check(S,q,st,deep){var ref=refQ(q),R,P,marks=[],tot=0,bad=0;
 function mk(j,l,m){marks.push({j:j,l:l,m:m})}
 try{P=prepare(S,st)}catch(e){if(!(e instanceof E))throw e;var fr0=0;if(e.col!=null&&!deep){var s2=JSON.parse(JSON.stringify(st)),b=s2.cols[e.col];b.crit=b.ou=b.maj="";if(b.x){b.x="";b.f=""}fr0=Math.min(.5,check(S,q,s2,1).frac)}return {ok:false,err:e.m,marks:[{j:e.col==null?-1:e.col,l:"",m:e.m}],frac:fr0}}
 R=prepare(S,ref);var needPar=R.pars.length>0;
 if((st.type||"sel")!=ref.type){var m=ref.type=="maj"?"L'énoncé demande de changer les données : choisis « Mise à jour » en haut de la grille.":"L'énoncé demande d'afficher, pas de changer les données : choisis « Sélection » en haut de la grille.";return {ok:false,marks:[{j:-1,l:"type",m:m}],frac:0}}
 var sc=P.cols,rc=R.cols;
 function cn(c){return c.k?canon(S,c.k):null}
 function same(a,b){if(a.op!=b.op)return false;return b.op=="N"?!!(a.k):cn(a)==cn(b)}
 /* predicat de l'eleve sur un champ : toutes ses colonnes qui portent sur ce champ (direct ou Annee/Mois) */
 function pred(cols,key,par){var mine=cols.filter(function(c){return (c.c[0]||c.c[1])&&(c.k?canon(S,c.k)==key:c.e.deps.length&&c.e.deps.every(function(d){return canon(S,d)==key}))&&c.op!="N"&&c.op!="S"});
  if(!mine.length)return null;var other=cols.filter(function(c){return c.c[1]}).length;
  return {cols:mine,f:function(v){var r={};champsDe(S,S.tables.map(function(t){return t.n})).forEach(function(f){if(canon(S,f.k)==key)r[f.k]=v});
   return [0,1].some(function(l){if(l&&!other)return false;var cs=mine.filter(function(c){return c.c[l]});return cs.length?cs.every(function(c){return c.c[l].f(c.g(r),par)}):false})}}}
 var isMaj=ref.type=="maj",good=false;
 /* 1) meme resultat sur toutes les donnees ? */
 function sortsOf(cols){return cols.filter(function(c){return c.tri}).map(function(c){return [cn(c)||c.n,c.op,c.tri]})}
 var rs=sortsOf(rc),ss=sortsOf(sc),sortOk=isMaj||rs.every(function(r,i){return ss[i]&&ss[i].join()==r.join()});
 var critKeys=rc.filter(function(c){return c.c[0]||c.c[1]}).map(cn),map=[],miss=[],used=[];
 if(!isMaj){rc.filter(function(c){return c.show}).forEach(function(r){var k=-1;sc.forEach(function(c,i){if(k<0&&c.show&&used.indexOf(i)<0&&same(c,r))k=i});if(k<0)miss.push(r);else{used.push(k);map.push([rc.indexOf(r),k])}});}
 var extra=isMaj?[]:sc.filter(function(c,i){return c.show&&used.indexOf(i)<0&&!(critKeys.indexOf(cn(c))>=0&&(c.op==""||c.op=="G"))});
 function eq(){return setsOf(q).every(function(s){var D=db(S,s[0]),A=run(S,ref,D,parOf(R,s[1])),B=run(S,st,D,parOf(P,s[1]));
   if(isMaj)return A.tb==B.tb&&A.rows.every(function(r,i){return r.every(function(v,j){return near(v,B.rows[i][j])})});
   function pr(X,w){return X.all.map(function(r){return JSON.stringify(map.map(function(m){var v=r[m[w]];return typeof v=="number"?rnd(v):v}))}).sort().join("|")}
   return A.all.length==B.all.length&&pr(A,0)==pr(B,1)})}
 var parOk=!needPar||P.pars.length>0;
 var res=!miss.length&&!extra.length&&parOk&&eq();
 good=res&&sortOk;
 tot=rc.filter(function(c){return c.show&&!isMaj}).length+critKeys.length+rs.length+(ref.tot?1:0)+(isMaj?2:0);
 if(good){var nt=[];sc.forEach(function(c){if(c.show&&!isMaj&&used.indexOf(sc.indexOf(c))<0)nt.push("« "+c.n+" » sert seulement de condition : tu peux décocher sa case Afficher.")});return {ok:true,marks:[],frac:1,notes:nt}}
 /* 2) sinon, on cherche la case fausse */
 var F=st.tables;
 if(ref.tot&&!st.tot){mk(-1,"tot","« Pour chaque… » : il faut regrouper. Touche le bouton Totaux Σ, puis remplis la ligne Opération.");bad++}
 if(!ref.tot&&st.tot&&!isMaj){mk(-1,"tot","L'énoncé ne demande ni total ni nombre : enlève Totaux Σ.");bad++}
 miss.forEach(function(r){if(ref.tot&&!st.tot&&sc.some(function(c){return cn(c)==cn(r)}))return;bad++;var tb=r.k.split(".")[0],alt=sc.filter(function(c){return cn(c)==cn(r)||r.op=="N"&&c.op&&c.op!="G"&&c.op!="W"})[0],inT=champsDe(S,F).some(function(f){return canon(S,f.k)==cn(r)});
  if(alt&&ref.tot&&st.tot&&alt.op!=r.op)mk(alt.j,"op",opMsg(r.op,alt.op,alt.n));
  else if(alt&&!alt.show&&alt.op==r.op)mk(alt.j,"show","« "+r.n+" » doit être affiché : coche sa case Afficher.");
  else if(alt)return;
  else if(r.op=="N"){if(st.tot)mk(-1,"f","Il manque la colonne qui compte. « Le nombre de… » : ajoute un champ avec l'opération Compte.")}
  else if(!inT)mk(-1,"tables","« "+r.n+" » est dans la table "+tb+" : ajoute cette table.");
  else mk(-1,"f","Il manque le champ « "+r.n+" ».")});
 extra.forEach(function(c){if(marks.some(function(m){return m.j==c.j})||ref.tot&&!st.tot)return;bad++;
  if(ref.tot&&c.op=="G"&&miss.some(function(r){return cn(r)==cn(c)}))return;
  mk(c.j,"f",ref.tot&&c.op=="G"?"« "+c.n+" » n'est pas demandé. En plus, il crée d'autres groupes et change les totaux : enlève cette colonne.":"« "+c.n+" » n'est pas demandé dans l'énoncé : enlève cette colonne ou décoche Afficher.")});
 rc.forEach(function(r){if(!r.c[0]&&!r.c[1])return;var key=cn(r),par=parOf(R,q.params||[]),p1=pred(rc,key,par),p2=pred(sc,key,parOf(P,q.params||[]));
  if(!p2){bad++;var h=sc.filter(function(c){return cn(c)==key})[0];mk(h?h.j:-1,"crit",h?"Il manque la condition sous « "+r.n+" ».":"Une condition porte sur « "+r.n+" » : ajoute ce champ et écris son critère.");return}
  var c0=p2.cols[0];
  if(needPar&&!P.pars.length){bad++;mk(c0.j,"crit","L'énoncé dit « donné » : c'est l'utilisateur qui tape la valeur. Écris une question entre crochets : [Donner … :].");return}
  if(r.op=="W"&&c0.op!="W"){bad++;mk(c0.j,"op","« "+r.n+" » sert seulement de condition : choisis l'opération « Où ». Avec « "+OPN[c0.op]+" », le résultat change.")}
  var cs=(r.c[0]?r.c[0].consts:[]).concat(r.c[1]?r.c[1].consts:[]);p2.cols.forEach(function(c){c.c.forEach(function(x){if(x&&c.k)cs=cs.concat(x.consts)})});
  var pb=probes(S,r.k,cs),w=null;pb.v.some(function(v){if(!!p1.f(v)!=!!p2.f(v)){w=v;return true}return false});
  if(w!=null){bad++;if(!pb.v.some(p2.f)&&/ Et /.test((c0.c[0]||{}).s||"")){mk(c0.j,"crit","Avec « Et », aucune ligne ne peut passer : une valeur ne peut pas être les deux à la fois. Utilise « Ou ».");return}var s=pb.t=="T"?"« "+w+" »":show(w,pb.t);mk(c0.j,"crit",p2.f(w)?"Avec ton critère, "+s+" passe, mais l'énoncé ne le veut pas.":"Avec ton critère, "+s+" ne passe pas, mais l'énoncé le demande.")}});
 sc.forEach(function(c){if(!c.c[0]&&!c.c[1])return;var ks=c.k?[cn(c)]:c.e.deps.map(function(d){return canon(S,d)});if(!ks.some(function(k){return critKeys.indexOf(k)>=0})){bad++;mk(c.j,"crit","L'énoncé ne donne pas de condition sur « "+c.n+" » : vide cette case.")}});
 if(isMaj){var rm=rc.filter(function(c){return c.maj})[0],sm=sc.filter(function(c){return c.maj}),z=sm.filter(function(c){return cn(c)==cn(rm)})[0];
  sm.forEach(function(c){if(cn(c)!=cn(rm)){bad++;mk(c.j,"maj","L'énoncé change « "+rm.n+" », pas « "+c.n+" ».")}});
  if(z){var x={},bv=null;joint(S,db(S,0),S.tables.map(function(t){return t.n})).some(function(r){if(!near(rm.maj.g(r),z.maj.g(r))){bv=r;return true}return false});
   if(bv){bad++;mk(z.j,"maj","Le calcul n'est pas bon : un prix de "+show(bv[rm.k])+" devient "+show(z.maj.g(bv))+", alors qu'il doit devenir "+show(rm.maj.g(bv))+".")}}}
 if(!sortOk){bad++;var r0=null;rs.some(function(r,i){if(!ss[i]||ss[i].join()!=r.join()){r0=[r,ss[i]];return true}return false});
  var rcx=rc.filter(function(c){return c.tri==r0[0][2]&&(cn(c)||c.n)==r0[0][0]})[0],hs=sc.filter(function(c){return cn(c)==r0[0][0]&&c.op==r0[0][1]})[0];
  mk(hs?hs.j:-1,"tri",hs&&hs.tri&&hs.tri!=r0[0][2]?"Le sens du tri est inversé sous « "+rcx.n+" ».":r0[1]&&hs&&hs.tri?"Access trie de gauche à droite : le premier tri doit être sous « "+rcx.n+" ».":"Il manque le tri "+(r0[0][2]=="C"?"croissant":"décroissant")+" sous « "+rcx.n+" ».")}
 else if(!isMaj&&!rs.length){}
 if(!marks.length){var ex=F.filter(function(t){return ref.tables.indexOf(t)<0}),mt=ref.tables.filter(function(t){return F.indexOf(t)<0});bad++;
  if(ex.length)mk(-1,"tables","La table "+ex.join(", ")+" est en trop : elle change le nombre de lignes ou les totaux. Enlève-la.");
  else if(mt.length)mk(-1,"tables","Il manque la table "+mt.join(", ")+" : sans elle, le résultat est faux.");
  else mk(-1,"","Le résultat n'est pas celui demandé. Relis l'énoncé et compare chaque condition avec les lignes affichées.")}
 return {ok:false,marks:marks,frac:Math.max(0,(tot-bad)/tot)*.75}}
function opMsg(r,s,n){var a={S:"« Total » veut dire additionner les valeurs : choisis Somme.",N:"« Le nombre de… » veut dire compter les lignes : choisis Compte.",G:"« Pour chaque » porte sur « "+n+" » : choisis Regroupement.",M:"« La moyenne » : choisis Moyenne.",X:"« Le plus grand » : choisis Max.",I:"« Le plus petit » : choisis Min."};return a[r]+(r=="S"&&s=="N"?" Compte donne seulement le nombre de lignes.":r=="N"&&s=="S"?" Somme additionne des valeurs.":"")}
ECO.acc={parseCrit:parseCrit,parseExpr:parseExpr,prepare:prepare,run:run,check:check,db:db,refQ:refQ,champsDe:champsDe,parOf:parOf,OPN:OPN,show:show,E:E};
ECO._={E:E,iso:iso,fail:fail,esc:esc,quotes:quotes,near:near,closest:closest,rnd:rnd,show:show,low:low};
})();
/* ---------- Pandas : petit interprete, methodes de l'annexe officielle + les autres ecritures courantes ---------- */
(function(){"use strict";
var U=ECO._,quotes=U.quotes,near=U.near,closest=U.closest;
function PE(m,l){this.m=m;this.l=l}
var LN=0;function fail(m){throw new PE(m,LN)}
/* lexique */
function low(s){return String(s).toLowerCase()}
function echap(s){return s.replace(/\\(.)/g,function(z,c){if("nt\\\"'".indexOf(c)>=0)return {n:"\n",t:"\t"}[c]||c;if(/[0-7abfrvxuUN]/.test(c))fail("En Python, « \\"+c+" » a un sens spécial dans un texte. Écris le chemin avec des / : C:/Bac2027/…");return z})}
function lex(src){src=quotes(src).replace(/\r/g,"").replace(/\t/g,"    ");var o=[],i=0,ln=1,dep=[],m,bol=true;
 while(i<src.length){LN=ln;var r=src.slice(i);
  if(bol&&(m=/^( +)(\S)/.exec(r))&&m[2]!="#"&&!dep.length)fail(/^(for|while|if|def)\b/m.test(src)?"Pas besoin de for, while ou if : une seule instruction Pandas de l'annexe suffit.":"Il y a un espace au début de la ligne : en Python, enlève-le.");
  if(m=/^\n/.exec(r)){if(!dep.length)o.push({k:"nl",l:ln});ln++;i++;bol=true;continue}
  bol=false;
  if(m=/^ +/.exec(r)){i+=m[0].length;continue}
  if(m=/^#[^\n]*/.exec(r)){i+=m[0].length;continue}
  if(m=/^[rRfF]?("""|''')/.exec(r))fail("Pas besoin de triple guillemets ici.");
  if(m=/^([rRfF]?)(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)')/.exec(r)){var sv=m[2]!=null?m[2]:m[3],pf=low(m[1]);o.push({k:pf=="f"?"fstr":"str",v:pf=="r"?sv:echap(sv),l:ln});i+=m[0].length;continue}
  if(m=/^[rRfF]?(["'])/.exec(r))fail("Il manque un guillemet fermant."+(/^.[^"'\n]*\\["']/.test(r)?" Le signe \\ à la fin annule le guillemet : écris le chemin avec /.":""));
  if(r[0]=='"'||r[0]=="'")fail("Il manque un guillemet fermant.");
  if(m=/^\d+(\.\d*)?|^\.\d+/.exec(r)){o.push({k:"num",v:parseFloat(m[0]),f:m[0].indexOf(".")>=0?1:0,l:ln});i+=m[0].length;continue}
  if(m=/^[A-Za-z_À-ÿ][\wÀ-ÿ]*/.exec(r)){o.push({k:"id",v:m[0],l:ln});i+=m[0].length;continue}
  if(m=/^(==|!=|<=|>=|\/\/|\*\*|\+=|-=|\*=|\/=|[-+*\/%<>=()\[\]{},:.&|~;])/.exec(r)){var c=m[0];
   if("([{".indexOf(c)>=0&&c.length==1)dep.push([c,ln]);
   if(")]}".indexOf(c)>=0&&c.length==1){var d=dep.pop();if(!d)fail("Il y a un « "+c+" » en trop.");if({"(":")","[":"]","{":"}"}[d[0]]!=c)fail("Tu as ouvert « "+d[0]+" » mais tu fermes avec « "+c+" ».")}
   o.push({k:c==";"?"nl":c,l:ln});i+=c.length;continue}
  fail("Je ne comprends pas le caractère « "+r[0]+" ».")}
 if(dep.length){LN=dep[0][1];fail("Il manque « "+{"(":")","[":"]","{":"}"}[dep[dep.length-1][0]]+" » pour fermer « "+dep[dep.length-1][0]+" ».")}
 o.push({k:"nl",l:ln});return o}
/* syntaxe */
function parse(src){var T=lex(src),i=0,P=[];
 function pk(){return T[i]||{k:"nl"}}function is(k,v){var t=pk();return t.k==k&&(v==null||t.v==v)}
 function eat(k,m){if(pk().k!=k){LN=pk().l||LN;fail(m||"Il manque « "+k+" ».")}return T[i++]}
 function bin(ops,next){return function(){var a=next();while(ops.indexOf(pk().k)>=0){var o=T[i++];a={k:"bin",o:o.k,a:a,b:next(),l:o.l}}return a}}
 function word(w,next){return function(){var a=next();while(is("id",w)){var o=T[i++];a={k:"bool",o:w,a:a,b:next(),l:o.l}}return a}}
 function atom(){var t=pk();LN=t.l||LN;
  if(t.k=="num"){i++;return {k:"num",v:t.v,f:t.f,l:t.l}}
  if(t.k=="str"){i++;return {k:"str",v:t.v,l:t.l}}
  if(t.k=="fstr"){i++;var FP=[],fs=t.v.split(/(\{\{|\}\}|\{[^{}]*\})/),fl=t.l;fs.forEach(function(z){if(z=="{{"||z=="}}"){FP.push({k:"str",v:z[0]});return}if(z[0]!="{"||z.length<2){if(/[{}]/.test(z))fail("Dans f\"…\", il manque une accolade.");if(z)FP.push({k:"str",v:z});return}var fm=/^\{(.*?)(?::\.(\d)f)?\}$/.exec(z),pe=parse(fm[1]);if(pe.length!=1||pe[0].k!="ex")fail("Dans f\"…\", écris une valeur entre les accolades.");FP.push({k:"fmt",e:pe[0].e,p:fm[2]})});return {k:"fstr",v:FP,l:fl}}
  if(t.k=="id"){i++;return {k:"name",v:t.v,l:t.l}}
  if(t.k=="("){i++;if(is(")")){i++;return {k:"tuple",v:[]}}var e=expr();if(is(",")){var L=[e];while(is(",")){i++;if(is(")"))break;L.push(expr())}eat(")");return {k:"tuple",v:L,l:t.l}}eat(")","Il manque « ) » ou une virgule.");e.par=1;return e}
  if(t.k=="["){i++;var L2=[];while(!is("]")){L2.push(expr());if(is(",")){i++;continue}if(!is("]"))fail("Il manque une virgule entre deux éléments de la liste, ou un « ] ».")}i++;return {k:"list",v:L2,l:t.l}}
  if(t.k=="{"){i++;var K=[],V=[];while(!is("}")){K.push(expr());eat(":","Dans les accolades, écris \"ancien\": \"nouveau\", avec deux-points.");V.push(expr());if(is(",")){i++;continue}if(!is("}"))fail("Il manque une virgule entre deux paires, ou une accolade « } ».")}i++;return {k:"dict",K:K,V:V,l:t.l}}
  if(t.k=="nl")fail("La ligne n'est pas finie : il manque quelque chose à la fin.");
  if(t.k=="=")fail("Pour comparer, on écrit == (deux fois égal).");
  fail("Je ne comprends pas « "+t.k+" » ici.")}
 function sl(){var a=null,b=null;if(!is(":"))a=expr();if(is(":")){i++;if(!is("]")&&!is(","))b=expr();return {k:"slice",a:a,b:b}}return a}
 function post(){var a=atom();for(;;){var t=pk();
   if(t.k=="."){i++;var n=pk();if(n.k!="id")fail("Après le point, il manque un nom.");i++;a={k:"attr",o:a,n:n.v,l:n.l}}
   else if(t.k=="("){i++;var A=[],KW={};while(!is(")")){if(pk().k=="id"&&T[i+1]&&T[i+1].k=="="){var kn=T[i].v;i+=2;KW[kn]=expr()}else A.push(expr());if(is(",")){i++;continue}if(!is(")")){LN=pk().l||LN;fail("Il manque une virgule entre deux éléments, ou une parenthèse « ) ».")}}i++;a={k:"call",f:a,a:A,kw:KW,l:t.l}}
   else if(t.k=="["){i++;if(is("]"))fail("Les crochets sont vides.");var S=[sl()],tp=0;while(is(",")){i++;tp=1;S.push(sl())}if(!is("]")){LN=pk().l||LN;fail(is("=")?"Pour comparer, on écrit == (deux fois égal).":"Il manque une virgule ou un « ] ».")}i++;a={k:"sub",o:a,i:tp?{k:"tuple",v:S}:S[0],l:t.l}}
   else return a}}
 function pow(){var a=post();if(is("**")){var o=T[i++];return {k:"bin",o:"**",a:a,b:un(),l:o.l}}return a}
 function un(){if(is("-")||is("~")||is("+")){var o=T[i++];return {k:"un",o:o.k,a:un(),l:o.l}}return pow()}
 var mul=bin(["*","/","//","%"],un),add=bin(["+","-"],mul),band=bin(["&"],add),bor=bin(["|"],band);
 function cmp(){var a=bor();while(["==","!=","<",">","<=",">="].indexOf(pk().k)>=0){var o=T[i++];a={k:"cmp",o:o.k,a:a,b:bor(),l:o.l,sym:1}}return a}
 function not(){if(is("id","not")){var o=T[i++];return {k:"not",a:not(),l:o.l}}return cmp()}
 var expr=word("or",word("and",not));
 while(i<T.length){if(is("nl")){i++;continue}var l=pk().l;LN=l;if(pk().k=="id"&&/^(import|from)$/i.test(pk().v)&&pk().v!=U.low(pk().v))fail("« "+U.low(pk().v)+" » s'écrit en minuscules.");
  if(is("id","import")){do{i++;var m=eat("id","Après import, il manque le nom de la bibliothèque.").v;while(is(".")){i++;m+="."+eat("id").v}var as=null;if(is("id","as")){i++;as=eat("id","Après as, il manque le petit nom, par exemple pd.").v}P.push({k:"imp",m:m,as:as,l:l})}while(is(","))}
  else if(is("id","from")){i++;var m2=eat("id").v;while(is(".")){i++;m2+="."+eat("id").v}if(!is("id","import"))fail("Écris : from pandas import *");do{i++;if(!is("*")&&pk().k!="id")fail("Écris : from pandas import *");var nm=is("*")?"*":pk().v,na=null;i++;if(is("id","as")){i++;na=eat("id").v}P.push({k:"from",m:m2,n:nm,as:na,l:l})}while(is(","))}
  else if(["for","while","if","def","class","lambda"].indexOf(pk().v)>=0&&pk().k=="id")fail("« "+pk().v+" » n'est pas utile ici : une seule instruction Pandas de l'annexe suffit.");
  else{var e=expr();if(is(",")){var tl=[e];while(is(",")){i++;if(is("nl")||is("="))break;tl.push(expr())}e={k:"tuple",v:tl,l:l}}if(["=","+=","-=","*=","/="].indexOf(pk().k)>=0){var op=T[i++].k,v=expr();if(is(",")){var tr=[v];while(is(",")){i++;if(is("nl"))break;tr.push(expr())}v={k:"tuple",v:tr,l:l}}if(e.k!="name"&&e.k!="tuple"&&e.k!="sub"&&e.k!="attr"){LN=l;fail(e.k=="cmp"?"Pour mettre une valeur, un seul = suffit.":"À gauche du =, il faut un nom de variable ou une colonne.")}P.push({k:"set",t:e,v:op=="="?v:{k:"bin",o:op[0],a:e,b:v,l:l},l:l})}else P.push({k:"ex",e:e,l:l})}
  if(!is("nl")){LN=pk().l||l;fail("Une instruction par ligne : je ne comprends pas « "+(pk().v!=null?pk().v:pk().k)+" » à cet endroit.")}}
 return P}
/* valeurs */
function N(v,f){return {t:"n",v:v,f:f?1:0}}
function dt(v,old){var nn=v.filter(function(x){return x!=null});if(nn.length&&nn.every(function(x){return typeof x=="number"}))return nn.length<v.length||old=="float"||nn.some(function(x){return x%1})?"float":"int";if(v.length&&v.every(function(x){return typeof x=="boolean"}))return "bool";return nn.length?"object":old||"object"}
function ser(n,v,ix,d){return {t:"s",n:n,v:v,ix:ix,d:d||dt(v)}}
function DF(cols,ix){return {t:"df",cols:cols,ix:ix}}
function cp(x){if(!x||typeof x!="object")return x;if(x.t=="df")return DF(x.cols.map(function(c){return {n:c.n,d:c.d,v:c.v.slice()}}),x.ix.slice());if(x.t=="s")return ser(x.n,x.v.slice(),x.ix.slice(),x.d);if(x.t=="l"||x.t=="t")return {t:x.t,v:x.v.map(cp)};return x}
function col(d,n){if(typeof n!="string")fail("Le nom d'une colonne s'écrit entre guillemets.");var c=d.cols.filter(function(c){return c.n===n})[0];if(!c){var L=d.cols.map(function(c){return c.n}),s=closest(n,L);
  if(L.length==1&&L[0].indexOf(";")>=0)fail("Le DataFrame a une seule colonne : le séparateur est faux. Ajoute sep=\";\" dans read_csv.");
  fail("La colonne « "+n+" » n'existe pas."+(s?" Tu voulais écrire « "+s+" » ?":" Colonnes : "+L.join(", ")+"."))}return c}
function take(d,p){return DF(d.cols.map(function(c){return {n:c.n,d:c.d,v:p.map(function(i){return c.v[i]})}}),p.map(function(i){return d.ix[i]}))}
function takeS(s,p){return ser(s.n,p.map(function(i){return s.v[i]}),p.map(function(i){return s.ix[i]}),s.d)}
function rng(n){var o=[];for(var i=0;i<n;i++)o.push(i);return o}
function raw(x){if(x&&x.t=="n")return x.v;if(typeof x=="string"||typeof x=="boolean"||x==null)return x;fail("Ici il faut une valeur simple (un nombre ou un texte).")}
function wrap(v,d){return typeof v=="number"?N(v,d=="float"||v%1!=0):v}
function strs(x,w){if(typeof x=="string")return [x];if(x&&(x.t=="l"||x.t=="t"))return x.v.map(function(y){if(typeof y!="string")fail(w+" attend des noms de colonnes entre guillemets.");return y});fail(w+" attend un nom de colonne, ou une liste entre crochets.")}
function isMask(x){return x&&x.t=="s"&&x.d=="bool"}
function mask(x){return rng(x.v.length).filter(function(i){return x.v[i]===true})}
function slice(s,n){var a=s.a?s.a.v:0,b=s.b?s.b.v:n;if(a<0)a+=n;if(b<0)b+=n;return rng(n).filter(function(i){return i>=a&&i<b})}
function arith(o,a,b){if(o=="%"&&typeof a=="string"&&/%[dsif.]/.test(a)){var pv=b&&b.t=="t"?b.v:[b],pj=0,pr=a.replace(/%(?:\.(\d))?([dsif])/g,function(z,p,c){if(pj>=pv.length)fail("Il manque une valeur après %.");var x=pv[pj++];return c=="s"?txt(x):c=="f"?raw(x).toFixed(p==null?6:+p):String(Math.trunc(raw(x)))});return pr}var S=a&&a.t=="s"?a:b&&b.t=="s"?b:null;
 function f(x,y){if(x==null||y==null)return null;if(typeof x=="boolean")x=+x;if(typeof y=="boolean")y=+y;
  if(o=="+"&&typeof x=="string"&&typeof y=="string")return x+y;
  if(typeof x!="number"||typeof y!="number")fail("On ne peut pas faire « "+o+" » entre "+(typeof x=="string"?"le texte « "+x+" »":"un nombre")+" et "+(typeof y=="string"?"le texte « "+y+" »":"un nombre")+"."+(typeof x=="string"||typeof y=="string"?" Un nom de colonne seul est un texte : écris df[\"colonne\"].":""));
  return o=="+"?x+y:o=="-"?x-y:o=="*"?x*y:o=="/"?x/y:o=="//"?Math.floor(x/y):o=="%"?((x%y)+y)%y:Math.pow(x,y)}
 if(a&&a.t=="df"||b&&b.t=="df")fail("Choisis la colonne à calculer : df[\"colonne\"].");
 if(!S){var x=raw(a),y=raw(b),r=f(x,y);return typeof r=="string"?r:N(r,(a.f||b.f||o=="/")?1:0)}
 var n=S.v.length,av=a&&a.t=="s"?a.v:null,bv=b&&b.t=="s"?b.v:null;if(av&&bv&&av.length!=bv.length)fail("Les deux colonnes n'ont pas le même nombre de lignes.");
 var ra=av?null:raw(a),rb=bv?null:raw(b),v=rng(n).map(function(i){return f(av?av[i]:ra,bv?bv[i]:rb)}),fl=o=="/"||(a.d=="float"||b.d=="float"||a.f||b.f);
 return ser(av&&bv&&a.n!==b.n?null:S.n,v,S.ix,dt(v,fl?"float":""))}
function ixs(x){return x&&(x.t=="ix"||x.t=="cl")?ser(null,x.v.slice(),rng(x.v.length)):x}
function compar(o,a,b){a=ixs(a);b=ixs(b);function f(x,y){if(o=="==")return near(x,y)&&x!=null;if(o=="!=")return !(near(x,y)&&x!=null);if(x==null||y==null)return false;if(typeof x!=typeof y&&!(typeof x!="string"&&typeof y!="string"))fail("On ne peut pas comparer "+(typeof x=="string"?"un texte":"un nombre")+" avec "+(typeof y=="string"?"un texte":"un nombre")+". "+(typeof y=="string"?"Enlève les guillemets autour du nombre.":"Mets le texte entre guillemets."));return o=="<"?x<y:o==">"?x>y:o=="<="?x<=y:x>=y}
 if(a&&a.t=="df"||b&&b.t=="df")fail("Choisis la colonne à comparer : df[\"colonne\"].");
 var S=a&&a.t=="s"?a:b&&b.t=="s"?b:null;if(!S)return f(raw(a),raw(b));
 var av=a&&a.t=="s"?a.v:null,bv=b&&b.t=="s"?b.v:null,ra=av?null:raw(a),rb=bv?null:raw(b);
 return ser(S.n,S.v.map(function(_,i){return f(av?av[i]:ra,bv?bv[i]:rb)}),S.ix,"bool")}
function stat(n,s){var v=s.v.filter(function(x){return x!=null});if(n=="count")return N(v.length);
 if((n=="mean"||n=="sum"&&v.some(function(x){return typeof x=="string"}))&&s.d=="object")fail("« "+n+" » a besoin de nombres : la colonne « "+s.n+" » contient du texte.");
 if(n=="sum"){var t=0;v.forEach(function(x){t+=+x});return N(t,s.d=="float")}
 if(n=="mean"){var u=0;v.forEach(function(x){u+=+x});return N(u/v.length,1)}
 var m=v.reduce(function(a,b){return n=="max"?(b>a?b:a):(b<a?b:a)});return wrap(m,s.d)}
function cmpV(x,y){return x===y?0:x==null?1:y==null?-1:x<y?-1:1}
function sortIx(cols,asc,n){return rng(n).sort(function(a,b){for(var k=0;k<cols.length;k++){var x=cols[k].v[a],y=cols[k].v[b];if(x==null||y==null){if(x!==y)return x==null?1:-1;continue}var d=cmpV(x,y);if(d)return asc[k]?d:-d}return a-b})}
function bool(x,w){if(x&&x.t=="n"&&(x.v===0||x.v===1))return x.v===1;if(typeof x!="boolean")fail(w+" attend True ou False (avec une majuscule).");return x}
var DM=["head","tail","info","copy","query","assign","describe","rename","drop","drop_duplicates","dropna","groupby","sort_values","sort_index","count","mean","min","max","sum"],SM=["mean","min","max","sum","count","isin","head","tail","drop_duplicates","dropna","sort_values","sort_index","describe","round"];
function noKw(kw,ok,f){for(var k in kw)if(ok.indexOf(k)<0){var s=closest(k,ok);fail("« "+k+" » n'est pas une option de "+f+"."+(s?" Tu voulais écrire « "+s+" » ?":""))}}
function Interp(files){var env={},out=[],pend=null,pd={t:"m",n:"pandas"},plt={t:"m",n:"pyplot"};
 function rd(a,kw){noKw(kw,["sep","delimiter","filepath_or_buffer","encoding","decimal","header","engine"],"read_csv");if(kw.encoding!=null&&!/^utf[-_]?8([-_]sig)?$/i.test(kw.encoding))fail("Ici le fichier est en utf-8 : enlève encoding.");if(kw.decimal!=null&&kw.decimal!==".")fail("Dans ce fichier, les nombres sont écrits avec un point : enlève decimal.");if("header" in kw&&kw.header!=="infer"&&raw(kw.header)!==0)fail("La première ligne du fichier contient les noms des colonnes : enlève header.");var fn=a[0]!=null?a[0]:kw.filepath_or_buffer;if(typeof fn!="string")fail("read_csv attend le nom du fichier entre guillemets.");
  var base=fn.replace(/\\/g,"/").split("/").pop(),F=files[base];if(!F){var L=Object.keys(files),s=closest(base,L);fail("Le fichier « "+fn+" » est introuvable."+(s?" Le vrai nom est « "+s+" ».":" Fichier disponible : « "+L[0]+" »."))}
  var sep=a[1]!=null?a[1]:kw.sep!=null?kw.sep:kw.delimiter!=null?kw.delimiter:",";if(a.length>1)fail("Écris le nom de l'option : sep=\";\".");
  if(sep!==";")return DF([{n:F.cols.join(";"),d:"object",v:F.rows.map(function(r){return r.map(function(x,j){return F.fl[j]?x.toFixed(2):x}).join(";")})}],rng(F.rows.length));
  return DF(F.cols.map(function(c,j){var v=F.rows.map(function(r){return r[j]});return {n:c,v:v,d:F.fl[j]?"float":dt(v)}}),rng(F.rows.length))}
 function mk(a){var d=a[0];if(d&&d.t=="df")return cp(d);if(!d||d.t!="d")fail("DataFrame attend un dictionnaire entre accolades.");var n=d.V[0]&&d.V[0].v.length;return DF(d.K.map(function(k,j){var v=d.V[j].v.map(raw);if(v.length!=n)fail("Toutes les colonnes doivent avoir le même nombre de valeurs.");return {n:k,v:v,d:dt(v)}}),rng(n))}
 function plot(d,kind){return function(a,kw){if(kind=="?"){kind=kw.kind==null?"line":kw.kind;if(a.length)fail("Écris les noms des options : kind=\"bar\", x=\"…\", y=\"…\".");if(["bar","line","barh","pie","hist","box","area","scatter"].indexOf(kind)<0)fail("kind=\""+kind+"\" n'existe pas : pour un diagramme en barres, écris kind=\"bar\".")}noKw(kw,["x","y","title","color","kind","legend","rot","figsize","grid","xlabel","ylabel","fontsize","width","edgecolor","alpha"],"plot."+kind);if(a.length>2)fail("Écris les noms des options : x=\"…\", y=\"…\", title=\"…\", color=\"…\".");["x","y"].forEach(function(k,j){if(a[j]!=null)kw[k]=a[j]});
   if(d.t!="df")fail("Fais le graphique sur le DataFrame : df.plot."+kind+"(x=…, y=…).");
   ["x","y"].forEach(function(k){if(kw[k]==null)fail("Il manque "+k+"= (la colonne de l'axe "+k+").")});var x=col(d,kw.x),ys=strs(kw.y,"y");var y=col(d,ys[0]);if(y.d=="object")fail("L'axe y doit être une colonne de nombres : « "+y.n+" » contient du texte.");
   pend={t:"plot",kind:kind,x:x.n,y:y.n,xs:x.v.slice(),ys:y.v.slice(),title:kw.title==null?"":String(kw.title),color:couleur(kw.color)};return pend}}
 function meth(o,n){var F;
  if(o.t=="s"&&{mul:1,add:1,sub:1,div:1,gt:1,ge:1,lt:1,le:1,eq:1,ne:1}[n]){var OP={mul:"*",add:"+",sub:"-",div:"/",gt:">",ge:">=",lt:"<",le:"<=",eq:"==",ne:"!="}[n];return appliq(o,n,function(a,b){return /[<>!]|==/.test(OP)?compar(OP,a,b):arith(OP,a,b)})}
  if((o.t=="s"||o.t=="g")&&(n=="agg"||n=="aggregate"))return appliq(o,n,function(o,f){if(["count","mean","min","max","sum"].indexOf(f)<0)fail("agg attend le nom du calcul entre guillemets, par exemple agg(\"sum\").");return meth(o,f).c([],{})});
  if((o.t=="df"||o.t=="s")&&(n=="copy"||n=="to_string"))return {t:"f",n:n,c:function(){return Object.assign(cp(o),n=="copy"?{}:{str:1})}};
  if(o.t=="df"){
   if(n=="assign")F=function(a,kw){var r=cp(o);for(var k in kw)put(r,k,kw[k]);return r};
   if(n=="query")F=function(a){if(typeof a[0]!="string")fail("query attend la condition entre guillemets.");var P=parse(a[0]),sv=env,z;if(P.length!=1||P[0].k!="ex")fail("query attend une condition, par exemple \"NbJours > 5\".");env={};o.cols.forEach(function(c){env[c.n]=ser(c.n,c.v,o.ix,c.d)});try{z=ev(et(P[0].e))}finally{env=sv}if(!isMask(z))fail("query attend une condition, par exemple \"NbJours > 5\".");return take(o,mask(z))};
   if(n=="head"||n=="tail")F=function(a){var k=a[0]?raw(a[0]):5,L=o.ix.length;return take(o,rng(L).filter(function(i){return n=="head"?i<k:i>=L-k}))};
   if(n=="info")F=function(){out.push({t:"tx",v:"RangeIndex: "+o.ix.length+" entries\nColonnes : "+o.cols.length+"\n"+o.cols.map(function(c){return c.n+"  "+c.v.filter(function(x){return x!=null}).length+" non-null  "+dtn(c.d)}).join("\n")});return null};
   if(n=="describe")F=function(){var C=o.cols.filter(function(c){return c.d=="int"||c.d=="float"});return DF(C.map(function(c){return {n:c.n,d:"float",v:desc(c.v)}}),DX.slice())};
   if(n=="rename")F=function(a,kw){noKw(kw,["columns","inplace","axis"],"rename");var d=kw.columns;if(d==null&&kw.axis!=null&&(kw.axis==="columns"||kw.axis.v===1))d=a[0];if(!d||d.t!="d")fail("rename attend columns={\"ancien\": \"nouveau\"}.");var r=cp(o);d.K.forEach(function(k,j){r.cols.forEach(function(c,i){if(c.n===k)r.cols[i].n=d.V[j]})});return inp(o,r,kw)};
   if(n=="drop")F=function(a,kw){noKw(kw,["columns","index","axis","inplace"],"drop");var r;if(kw.columns!=null||kw.axis&&(raw(kw.axis)==1||kw.axis==="columns")){var L=strs(kw.columns!=null?kw.columns:a[0],"drop");L.forEach(function(x){col(o,x)});r=cp(o);r.cols=r.cols.filter(function(c){return L.indexOf(c.n)<0})}
     else{var x=kw.index!=null?kw.index:a[0];if(x==null)fail("drop attend les numéros des lignes, ou columns=[\"…\"].");var I=x.t=="l"||x.t=="ix"?x.v.map(raw2):[raw(x)];I.forEach(function(k){if(o.ix.indexOf(k)<0)fail(typeof k=="string"?"Pour supprimer une colonne, écris columns=[\""+k+"\"].":"La ligne "+k+" n'existe pas.")});r=take(o,rng(o.ix.length).filter(function(i){return I.indexOf(o.ix[i])<0}))}return inp(o,r,kw)};
   if(n=="drop_duplicates")F=function(a,kw){noKw(kw,["inplace"],n);var S={};return inp(o,take(o,rng(o.ix.length).filter(function(i){var k=JSON.stringify(o.cols.map(function(c){return c.v[i]}));if(S[k])return false;return S[k]=1})),kw)};
   if(n=="dropna")F=function(a,kw){noKw(kw,["axis","inplace"],n);var ax=kw.axis?raw(kw.axis):0;if(ax==1){var r=cp(o);r.cols=r.cols.filter(function(c){return c.v.every(function(x){return x!=null})});return inp(o,r,kw)}return inp(o,take(o,rng(o.ix.length).filter(function(i){return o.cols.every(function(c){return c.v[i]!=null})})),kw)};
   if(n=="groupby")F=function(a,kw){noKw(kw,["by"],n);var b=strs(a[0]!=null?a[0]:kw.by,"groupby");b.forEach(function(x){col(o,x)});return {t:"g",d:o,by:b}};
   if(n=="sort_values")F=function(a,kw){noKw(kw,["by","ascending","inplace","axis","kind","na_position"],n);if(kw.axis!=null&&kw.axis!=="index"&&raw(kw.axis)!==0)fail("Pour trier les lignes, enlève axis.");var b=a[0]!=null?a[0]:kw.by;if(b==null)fail("sort_values attend by=[\"colonne\"].");b=strs(b,"by");var s=kw.ascending,A;if(s===undefined)A=b.map(function(){return true});else if(s&&(s.t=="l"||s.t=="t")){A=s.v.map(function(x){return bool(x,"ascending")});if(A.length!=b.length)fail("by a "+b.length+" colonne"+(b.length>1?"s":"")+" mais ascending a "+A.length+" valeur"+(A.length>1?"s":"")+" : il en faut autant.")}else{bool(s,"ascending");A=b.map(function(){return s})}
     return inp(o,take(o,sortIx(b.map(function(x){return col(o,x)}),A,o.ix.length)),kw)};
   if(n=="sort_index")F=function(a,kw){noKw(kw,["ascending","axis","inplace"],n);if(kw.axis&&raw(kw.axis)==1){var r=cp(o);r.cols.sort(function(x,y){return cmpV(x.n,y.n)});return inp(o,r,kw)}return inp(o,take(o,sortIx([{v:o.ix}],[kw.ascending!==false],o.ix.length)),kw)};
   if(["count","mean","min","max","sum"].indexOf(n)>=0)F=function(){if(n!="count"&&o.cols.some(function(c){return c.d=="object"}))fail("Choisis d'abord la colonne : df[\"colonne\"]."+n+"().");return ser(null,o.cols.map(function(c){return stat(n,c).v}),o.cols.map(function(c){return c.n}))};
  }else if(o.t=="s"){
   if(["count","mean","min","max","sum"].indexOf(n)>=0)F=function(){return stat(n,o)};
   if(n=="isin")F=function(a){if(!a[0]||a[0].t!="l")fail("isin attend une liste entre crochets.");var L=a[0].v.map(raw);return ser(o.n,o.v.map(function(x){return L.some(function(y){return near(x,y)})}),o.ix,"bool")};
   if(n=="head"||n=="tail")F=function(a){var k=a[0]?raw(a[0]):5,L=o.v.length;return takeS(o,rng(L).filter(function(i){return n=="head"?i<k:i>=L-k}))};
   if(n=="drop_duplicates")F=function(){return takeS(o,rng(o.v.length).filter(function(i){return o.v.indexOf(o.v[i])==i}))};
   if(n=="dropna")F=function(){return takeS(o,rng(o.v.length).filter(function(i){return o.v[i]!=null}))};
   if(n=="sort_values")F=function(a,kw){noKw(kw,["ascending"],"sort_values sur une colonne");return takeS(o,sortIx([o],[kw.ascending!==false],o.v.length))};
   if(n=="sort_index")F=function(){return takeS(o,sortIx([{v:o.ix}],[true],o.v.length))};
   if(n=="describe")F=function(){return ser(o.n,desc(o.v),DX.slice(),"float")};
   if(n=="round")F=function(a){var p=Math.pow(10,a[0]?raw(a[0]):0);return ser(o.n,o.v.map(function(x){return x==null?x:Math.round(x*p)/p}),o.ix,o.d)};
  }else if(o.t=="g"){
   if(["count","mean","min","max","sum"].indexOf(n)>=0)F=function(){if(!o.c)fail("Choisis la colonne à calculer : df.groupby(\"…\")[\"colonne\"]."+n+"().");var d=o.d,M={},K=[],b=o.by.map(function(x){return col(d,x)}),v=col(d,o.c);rng(d.ix.length).forEach(function(i){var k=b.map(function(c){return c.v[i]});if(k.some(function(x){return x==null}))return;var j=JSON.stringify(k);if(!M[j]){M[j]=[];K.push(k)}M[j].push(v.v[i])});K.sort(function(x,y){for(var i=0;i<x.length;i++){var c=cmpV(x[i],y[i]);if(c)return c}return 0});
     var r=ser(v.n,K.map(function(k){return raw(stat(n,ser(v.n,M[JSON.stringify(k)],[],v.d)))}),K.map(function(k){return k.join(" / ")}),n=="mean"?"float":n=="count"?"int":v.d);r.in=o.by.join(" / ");if(o.dbl){var z=DF([{n:r.n,d:r.d,v:r.v}],r.ix);z.in=r.in;return z}return r};
  }
  if(!F)return null;return {t:"f",n:n,c:F}}
 function couleur(c){if(c==null)return "";if(c.t=="l"||c.t=="t"){var L=c.v.map(couleur);return L.length&&L.every(function(x){return x==L[0]})?L[0]:L.join(", ")}if(typeof c!="string")fail("La couleur s'écrit entre guillemets.");var n=low(c).trim();return {g:"green","#008000":"green"}[n]||n}
 function appliq(o,c,b){return {t:"f",n:c,c:function(a){if(a[0]==null)fail(c+" attend une valeur entre parenthèses.");return b(o,a[0])}}}
 function et(e){if(!e||typeof e!="object")return e;if(e.k=="bool")return {k:"bin",o:e.o=="and"?"&":"|",a:et(e.a),b:et(e.b),l:e.l};if(e.k=="not")return {k:"un",o:"~",a:et(e.a),l:e.l};return e}
 function raw2(x){return x&&x.t=="n"?x.v:x}
 function inp(o,r,kw){if(kw.inplace===true){o.cols=r.cols;o.ix=r.ix;return null}return r}
 function dtn(d){return {int:"int64",float:"float64",object:"object",bool:"bool"}[d]}
 function desc(v){v=v.filter(function(x){return x!=null}).sort(function(a,b){return a-b});var n=v.length,m=0,s=0;v.forEach(function(x){m+=x/n});v.forEach(function(x){s+=(x-m)*(x-m)});function q(p){var i=p*(n-1),a=Math.floor(i);return v[a]+(v[Math.min(a+1,n-1)]-v[a])*(i-a)}return [n,m,Math.sqrt(s/(n-1)),v[0],q(.25),q(.5),q(.75),v[n-1]]}
 var DX=["count","mean","std","min","25%","50%","75%","max"];
 function attr(o,n){
  if(o==null)fail("Cette instruction ne renvoie rien : on ne peut pas ajouter « ."+n+" ».");
  if(o.t=="m"){if(o.n=="pandas"){if(n=="read_csv")return {t:"f",n:n,c:rd};if(n=="DataFrame")return {t:"f",n:n,c:mk};if(n=="read_excel")fail("Ici le fichier est un .csv : utilise read_csv.");var s=closest(n,["read_csv","DataFrame"]);fail("pandas ne connaît pas « "+n+" »."+(s?" Tu voulais écrire « "+s+" » ?":""))}
   if(o.n=="matplotlib"){if(n=="pyplot")return plt;fail("Écris : import matplotlib.pyplot as plt")}
   if(["title","xlabel","ylabel","xticks","yticks","legend","grid","tight_layout","figure"].indexOf(n)>=0)return {t:"f",n:n,c:function(a){if(n=="title"){if(!pend)fail("Écris plt.title(…) après le graphique, sinon le titre est perdu.");pend.title=txt(a[0])}return null}};
   if(["bar","plot","barh"].indexOf(n)>=0)fail("Comme dans l'annexe, fais le graphique à partir du DataFrame : df.plot.bar(x=…, y=…).");
   if(n=="show")return {t:"f",n:n,c:function(){if(!pend)fail("Il n'y a pas de graphique à afficher : fais d'abord plot.bar(…).");out.push(pend);pend=null;return null}};fail("« plt."+n+" » n'est pas dans l'annexe. Pour afficher le graphique : plt.show().")}
  if(o.t=="plot"&&/^set_(title|xlabel|ylabel)$/.test(n))return {t:"f",n:n,c:function(a){if(n=="set_title")o.title=txt(a[0]);return null}};
  if(typeof o=="string"&&n=="format")return {t:"f",n:n,c:function(a){var j=0;return o.replace(/\{\}/g,function(){if(j>=a.length)fail("Il y a plus d'accolades que de valeurs.");return txt(a[j++])})}};
  if(o.t=="df"||o.t=="s"){var L=o.t=="df"?o.ix.length:o.v.length;
   if(n=="shape")return {t:"t",v:o.t=="df"?[N(L),N(o.cols.length)]:[N(L)]};if(n=="size")return N(o.t=="df"?L*o.cols.length:L);
   if(n=="columns"&&o.t=="df")return {t:"cl",v:o.cols.map(function(c){return c.n})};if(n=="index")return {t:"ix",v:o.ix.slice()};
   if(n=="loc"||n=="iloc")return {t:n,o:o};if(n=="at"||n=="iat")return {t:n=="at"?"loc":"iloc",o:o,at:1};if(n=="plot")return {t:"pl",o:o,n:"plot",c:plot(o,"?")};if(n=="values")return {t:"l",v:o.v?o.v.map(function(x){return wrap(x,o.d)}):[]}}
  if(o.t=="pl"){if(n=="bar"||n=="line")return {t:"f",n:n,c:plot(o.o,n)};fail("L'annexe donne plot.bar et plot.line. « "+n+" » n'y est pas.")}
  var m=meth(o,n);if(m)return m;
  if(o.t=="df"){if(o.cols.some(function(c){return c.n===n})){var c=col(o,n);return ser(c.n,c.v.slice(),o.ix.slice(),c.d)}var K=DM.concat(["shape","size","columns","loc","iloc","plot"],o.cols.map(function(c){return c.n})),s2=closest(n,K);fail(s2?"Un DataFrame ne connaît pas « "+n+" ». Tu voulais écrire « "+s2+" » ?":hors(n))}
  if(o.t=="s"){var s3=closest(n,SM);fail(s3?"Une colonne ne connaît pas « "+n+" ». Tu voulais écrire « "+s3+" » ?":hors(n))}
  if(o.t=="g"&&o.d.cols.some(function(c){return c.n===n}))return {t:"g",d:o.d,by:o.by,c:n};
  fail("« ."+n+" » n'est pas possible ici.")}
 function sub(o,i){
  if(o&&o.t=="f")fail("Après « "+o.n+" », il faut des parenthèses ( ), pas des crochets.");
  if(o&&o.t=="df"){if(isMask(i)){if(i.v.length!=o.ix.length)fail("La condition ne porte pas sur le même DataFrame.");return take(o,mask(i))}if(typeof i=="string"){var c=col(o,i);return ser(c.n,c.v.slice(),o.ix.slice(),c.d)}
   if(i&&i.t=="l"){if(!i.v.length)fail("La liste des colonnes est vide.");return DF(strs(i,"Le double crochet").map(function(n){var c=col(o,n);return {n:c.n,d:c.d,v:c.v.slice()}}),o.ix.slice())}
   if(i&&i.t=="t")fail("Pour plusieurs colonnes, il faut un double crochet : df[[\"A\", \"B\"]].");
   if(i&&i.t=="sl")return take(o,slice(i,o.ix.length));
   if(i&&i.t=="n")fail("Pour choisir une ligne par son numéro, écris df.loc["+i.v+"].");fail("Entre crochets, il faut un nom de colonne entre guillemets, ou une condition.")}
  if(o&&o.t=="s"){if(isMask(i))return takeS(o,mask(i));if(i&&i.t=="sl")return takeS(o,slice(i,o.v.length));var k=raw2(i),p=o.ix.indexOf(k);if(p<0)fail("« "+k+" » n'existe pas dans cette colonne.");return wrap(o.v[p],o.d)}
  if(o&&o.t=="g"){if(typeof i=="string"||i.t=="l"&&i.v.length==1){var nm=typeof i=="string"?i:i.v[0];col(o.d,nm);return {t:"g",d:o.d,by:o.by,c:nm,dbl:typeof i!="string"}}fail("Choisis une seule colonne à calculer.")}
  if(o&&(o.t=="loc"||o.t=="iloc")){var d=o.o,r=i,c2=null;if(i&&i.t=="t"){r=i.v[0];c2=i.v[1];if(c2&&c2.t=="sl"&&d.t=="df"){if(c2.a||c2.b){var CN=d.cols.map(function(c){return c.n});c2={t:"l",v:(o.t=="iloc"?slice(c2,CN.length):lcol(d,CN,c2)).map(function(j){return CN[j]})};if(o.t=="iloc")c2.done=1}}}var P=lines(o,r);
   if(d.t=="s"){return P.one?wrap(d.v[P.p[0]],d.d):takeS(d,P.p)}
   if(c2!=null&&!(c2.t=="sl")){var cn=o.t=="iloc"&&!c2.done?(c2.t=="l"?{t:"l",v:c2.v.map(function(x){return nth(d,raw(x))})}:nth(d,raw(c2))):c2;if(typeof cn=="string"){var c3=col(d,cn);if(P.one)return wrap(c3.v[P.p[0]],c3.d);return takeS(ser(c3.n,c3.v,d.ix,c3.d),P.p)}var D=sub(take(d,P.p),cn);return D}
   if(P.one)return ser(P.l,d.cols.map(function(c){return c.v[P.p[0]]}),d.cols.map(function(c){return c.n}));return take(d,P.p)}
  if(o&&(o.t=="l"||o.t=="t"||o.t=="cl"||o.t=="ix")){if(i&&i.t=="sl")return {t:o.t,v:slice(i,o.v.length).map(function(k){return o.v[k]})};var q=raw(i);if(q<0)q+=o.v.length;if(q>=o.v.length)fail("Il n'y a pas d'élément numéro "+q+".");return o.v[q]}
  fail("Les crochets ne sont pas possibles ici.")}
 function lcol(d,CN,s){[s.a,s.b].forEach(function(x){if(x)col(d,x)});var a=s.a?CN.indexOf(s.a):0,b=s.b?CN.indexOf(s.b):CN.length-1;return rng(CN.length).filter(function(j){return j>=a&&j<=b})}
 function nth(d,j){if(typeof j!="number")fail("iloc attend des numéros. Avec un nom de colonne, utilise loc.");if(j<0)j+=d.cols.length;if(!d.cols[j])fail("Il n'y a pas de colonne numéro "+j+".");return d.cols[j].n}
 function lines(o,r){var ix=o.o.ix,n=ix.length;if(isMask(r))return {p:mask(r)};
  if(r&&r.t=="sl"){if(o.t=="iloc")return {p:slice(r,n)};var a=r.a?ix.indexOf(raw2(r.a)):0,b=r.b?ix.indexOf(raw2(r.b)):n-1;if(b<0&&r.b&&r.b.v>=n)b=n-1;if(a<0)a=0;return {p:rng(n).filter(function(i){return i>=a&&i<=b})}}
  var L=r&&r.t=="l"?r.v.map(raw):[raw(r)],p=L.map(function(k){if(o.t=="iloc"){if(typeof k!="number")fail("iloc attend des numéros.");if(k<0)k+=n;if(k>=n)fail("Il n'y a pas de ligne "+k+".");return k}var q=ix.indexOf(k);if(q<0)fail(typeof k=="string"?"loc attend d'abord le numéro de la ligne, puis la colonne : df.loc[2, \""+k+"\"].":"La ligne "+k+" n'existe pas : les lignes vont de "+ix[0]+" à "+ix[n-1]+".");return q});
  return {p:p,one:!(r&&r.t=="l"),l:L[0]}}
 function vals(x,w){if(x&&x.t=="s")return ser(x.n,x.v.slice(),x.ix,x.d);if(x&&(x.t=="l"||x.t=="t")){var v=x.v.map(raw);return ser(null,v,rng(v.length),dt(v,x.v.some(function(y){return y&&y.f})?"float":""))}fail(w+" attend une colonne ou une liste.")}
 var BI={len:function(a){var x=a[0];if(typeof x=="string")return N(x.length);if(x&&x.t=="df")return N(x.ix.length);if(x&&x.v&&x.v.length!=null)return N(x.v.length);fail("len attend un DataFrame, une colonne ou une liste.")},
  sum:function(a){return stat("sum",vals(a[0],"sum"))},max:function(a){return stat("max",vals(a.length>1?{t:"l",v:a}:a[0],"max"))},min:function(a){return stat("min",vals(a.length>1?{t:"l",v:a}:a[0],"min"))},
  str:function(a){var x=a[0];return x&&(x.t=="df"||x.t=="s")?Object.assign(cp(x),{str:1}):txt(x)},int:function(a){var x=a[0]&&a[0].t=="s"&&a[0].v.length==1?a[0].v[0]:raw(a[0]),n=typeof x=="string"?(/^\s*-?\d+\s*$/.test(x)?+x:NaN):+x;if(isNaN(n))fail("int attend un nombre.");return N(Math.trunc(n))},float:function(a){var n=+raw(a[0]);if(isNaN(n))fail("float attend un nombre.");return N(n,1)},
  abs:function(a){return N(Math.abs(raw(a[0])),a[0].f)},list:function(a){var x=a[0];if(x&&x.t=="df")return {t:"l",v:x.cols.map(function(c){return c.n})};if(x&&x.t=="cl")return {t:"l",v:x.v.slice()};var s=vals(x,"list");return {t:"l",v:s.v.map(function(y){return wrap(y,s.d)})}}};
 function ev(e){LN=e.l||LN;var a,b;switch(e.k){
  case "num":return N(e.v,e.f);case "str":return e.v;
  case "fstr":return e.v.map(ev).map(txt).join("");case "fmt":a=ev(e.e);return e.p==null?a:raw(a).toFixed(+e.p);
  case "name":if(e.v=="True")return true;if(e.v=="False")return false;if(e.v=="None")return null;if(e.v in env)return env[e.v];if(e.v=="print")return {t:"f",n:"print",c:function(A){A.forEach(function(x){if(x&&x.t=="f")fail("Il manque les parenthèses après « "+x.n+" ».")});if(A.length==1){out.push(A[0]==null?{t:"tx",v:"None"}:cp(A[0]));return null}var bf=[];function vide(){if(bf.length)out.push({t:"tx",v:bf.join(" ").trim()});bf=[]}A.forEach(function(x){if(x&&(x.t=="df"||x.t=="s")){vide();out.push(cp(x))}else bf.push(txt(x))});vide();return null}};if(BI[e.v])return {t:"f",n:e.v,c:BI[e.v]};
   if(e.v=="round")return {t:"f",n:"round",c:function(A){var p=Math.pow(10,A[1]?raw(A[1]):0);return N(Math.round(raw(A[0])*p)/p,A[1]?1:0)}};
   if(e.v=="true"||e.v=="false")fail("En Python, on écrit "+(e.v=="true"?"True":"False")+" avec une majuscule.");
   if(e.v=="pd"||e.v=="plt"||e.v=="pandas")fail("« "+e.v+" » n'est pas défini : il manque la ligne « import "+(e.v=="plt"?"matplotlib.pyplot as plt":e.v=="pd"?"pandas as pd":"pandas")+" ».");
   if(e.v=="Print"||e.v=="PRINT")fail("print s'écrit en minuscules.");
   var s=closest(e.v,Object.keys(env).concat(["print"]));fail("« "+e.v+" » n'est pas défini."+(s?" Tu voulais écrire « "+s+" » ?":" Si c'est un texte ou un nom de colonne, mets-le entre guillemets."));
  case "list":return {t:"l",v:e.v.map(ev)};case "tuple":return {t:"t",v:e.v.map(ev)};case "dict":return {t:"d",K:e.K.map(ev),V:e.V.map(ev)};
  case "slice":a=e.a?ev(e.a):null;b=e.b?ev(e.b):null;return {t:"sl",a:a,b:b};
  case "attr":return attr(ev(e.o),e.n);
  case "sub":a=ev(e.o);return sub(a,ev(e.i));
  case "call":a=ev(e.f);var A=e.a.map(ev),K={};for(var k in e.kw)K[k]=ev(e.kw[k]);LN=e.l;if(!a||a.t!="f"&&a.t!="pl"){if(e.f.k=="attr"&&["shape","size","columns","index"].indexOf(e.f.n)>=0)fail("« "+e.f.n+" » est une propriété : pas de parenthèses après.");if(e.f.k=="attr"&&(e.f.n=="loc"||e.f.n=="iloc"))fail(e.f.n+" s'utilise avec des crochets [ ], pas des parenthèses.");fail("On ne peut pas mettre de parenthèses ici.")}return a.c(A,K);
  case "un":a=ev(e.a);if(e.o=="~"){if(!isMask(a))fail("~ s'utilise devant une condition.");return ser(a.n,a.v.map(function(x){return !x}),a.ix,"bool")}if(e.o=="+")return a;return arith("*",a,N(-1));
  case "bin":a=ev(e.a);b=ev(e.b);LN=e.l;if(e.o=="&"||e.o=="|"){if(!isMask(a)||!isMask(b))fail("Avec "+e.o+", mets chaque condition entre parenthèses : (condition 1) "+e.o+" (condition 2).");return ser(null,a.v.map(function(x,i){return e.o=="&"?x&&b.v[i]:x||b.v[i]}),a.ix,"bool")}
   [a,b].forEach(function(x){if(x&&x.t=="f")fail("Il manque les parenthèses après « "+x.n+" ».")});return arith(e.o,a,b);
  case "cmp":a=ev(e.a);b=ev(e.b);LN=e.l;[a,b].forEach(function(x){if(x&&x.t=="f")fail("Il manque les parenthèses après « "+x.n+" ».")});return compar(e.o,a,b);
  case "bool":a=ev(e.a);b=ev(e.b);if(a&&a.t=="s"||b&&b.t=="s")fail("Avec Pandas, « "+e.o+" » s'écrit "+(e.o=="and"?"&":"|")+", avec des parenthèses autour de chaque condition.");return e.o=="and"?a&&b:a||b;
  case "not":a=ev(e.a);if(a&&a.t=="s")fail("Avec Pandas, utilise != ou ~ à la place de not.");return !a}
  fail("Instruction non reconnue.")}
 function put(o,i,v){if(v==null)fail("La partie à droite du = ne renvoie rien.");var n=o.ix.length,w=v&&v.t=="s"?v.v.slice():v&&v.t=="l"?v.v.map(raw):null;if(v&&v.t=="df")fail("À droite du =, il faut une seule colonne ou un calcul.");
     if(!w){var x=raw(v);w=rng(n).map(function(){return x})}else if(w.length!=n)fail("Il faut "+n+" valeurs (une par ligne), tu en as donné "+w.length+".");
     var c=o.cols.filter(function(c){return c.n===i})[0],d=v&&v.t=="s"?v.d:dt(w,v&&v.f?"float":"");if(c){c.v=w;c.d=d}else o.cols.push({n:i,v:w,d:d})}
 function set(t,v){
  if(v&&v.t=="f")fail("Il manque les parenthèses après « "+v.n+" ».");
  if(t.k=="name"){env[t.v]=v;return}
  if(t.k=="tuple"){if(!v||["t","l"].indexOf(v.t)<0||v.v.length!=t.v.length)fail("Il faut autant de noms à gauche du = que de valeurs à droite.");t.v.forEach(function(x,j){set(x,v.v[j])});return}
  if(t.k=="attr"){var ob=ev(t.o);if(ob&&ob.t=="df"&&t.n=="columns"){var NC=strs(v,"columns");if(NC.length!=ob.cols.length)fail("Il faut "+ob.cols.length+" noms de colonnes, tu en as donné "+NC.length+".");ob.cols.forEach(function(c,j){c.n=NC[j]});return}if(ob&&ob.t=="df"&&ob.cols.some(function(c){return c.n===t.n})){put(ob,t.n,v);return}}
  if(t.k=="attr")fail("Pour créer ou modifier une colonne, écris df[\""+t.n+"\"] = …");
  if(t.k!="sub")fail("On ne peut pas mettre de valeur ici.");
  var cx=t.o,cd=cx.k=="sub"||cx.k=="attr"?ev(cx.o):null,cc=cd&&cd.t=="df"?(cx.k=="attr"?cx.n:ev(cx.i)):null;
  if(typeof cc=="string"&&cd.cols.some(function(c){return c.n===cc})){t={k:"sub",o:{k:"attr",o:cx.o,n:"loc"},i:{k:"tuple",v:[t.i,{k:"str",v:cc}]}}}
  /* df["col"].loc[6] = … : meme chose que df.loc[6, "col"] = … */
  if(cx.k=="attr"&&/^(loc|iloc|at|iat)$/.test(cx.n)&&(cx.o.k=="sub"||cx.o.k=="attr")){var d2=ev(cx.o.o),c2=d2&&d2.t=="df"?(cx.o.k=="attr"?cx.o.n:ev(cx.o.i)):null;if(typeof c2=="string"&&d2.cols.some(function(c){return c.n===c2})){var il=/^i/.test(cx.n),jc=d2.cols.map(function(c){return c.n}).indexOf(c2);t={k:"sub",o:{k:"attr",o:cx.o.o,n:cx.n},i:{k:"tuple",v:[t.i,il?{k:"num",v:jc}:{k:"str",v:c2}]}}}}
  var o=ev(t.o),i=ev(t.i);
  if(o&&o.t=="df"){if(i&&i.t=="l"&&i.v.length==1)i=i.v[0];if(typeof i=="string"){put(o,i,v);return}
   if(i&&i.t=="n")fail("Pour ajouter ou modifier une ligne, écris df.loc["+i.v+"] = [ … ].");fail("À gauche du =, il faut un nom de colonne entre guillemets.")}
  if(o&&(o.t=="loc"||o.t=="iloc")){var D=o.o,r=i,cn=null;if(i&&i.t=="t"){r=i.v[0];cn=i.v[1];if(o.t=="iloc")cn=nth(D,raw(cn))}
   if(cn!=null){if(typeof cn!="string"){if(cn.t=="l"&&cn.v.length==1)cn=cn.v[0];else fail("Après la virgule, il faut un nom de colonne entre guillemets.")}var C=D.cols.filter(function(c){return c.n===cn})[0];if(!C&&r&&r.t=="sl"&&!r.a&&!r.b){put(D,cn,v);return}if(!C){col(D,cn)}
     var P;if(r&&r.t=="n"&&o.t=="loc"&&D.ix.indexOf(r.v)<0)fail("La ligne "+r.v+" n'existe pas : les lignes vont de "+D.ix[0]+" à "+D.ix[D.ix.length-1]+".");P=lines(o,r).p;var y=v&&v.t=="s"?null:raw(v);P.forEach(function(p,k){C.v[p]=y===null&&v&&v.t=="s"?(v.v.length==D.ix.length?v.v[p]:v.v[k]):y});C.d=dt(C.v,C.d=="float"?"float":"");return}
   if(!v||v.t!="l")fail("Pour une ligne entière, donne une liste entre crochets : df.loc[8] = [ … ].");if(v.v.length!=D.cols.length)fail("Une ligne a "+D.cols.length+" valeurs (une par colonne), tu en as donné "+v.v.length+".");
   var kx=raw(r),q=o.t=="iloc"?kx:D.ix.indexOf(kx);if(q<0||q>=D.ix.length){if(o.t=="iloc")fail("Pour ajouter une ligne, utilise loc.");q=D.ix.length;D.ix.push(kx)}D.cols.forEach(function(c,j){c.v[q]=raw(v.v[j]);c.d=dt(c.v,c.d=="float"?"float":"")});return}
  fail("On ne peut pas mettre de valeur ici.")}
 function exec(src,g){var P=parse(src);P.forEach(function(s){LN=s.l;
   if(s.k=="imp"){if(s.m=="pandas")env[s.as||"pandas"]=pd;else if(s.m=="matplotlib.pyplot"){if(s.as)env[s.as]=plt;else env.matplotlib={t:"m",n:"matplotlib"}}else if(s.m=="numpy"){env[s.as||"numpy"]={t:"m",n:"numpy"}}else fail("Bibliothèque inconnue : « "+s.m+" ». Au programme : pandas et matplotlib.pyplot.");return}
   if(s.k=="from"){if(s.m=="matplotlib"&&s.n=="pyplot"){env[s.as||"pyplot"]=plt;return}if(s.m=="matplotlib.pyplot"&&(s.n=="show"||s.n=="*")){env[s.as||"show"]=attr(plt,"show");return}if(s.m=="pandas"){if(s.n=="*"||s.n=="read_csv")env[s.as||"read_csv"]={t:"f",n:"read_csv",c:rd};if(s.n=="*"||s.n=="DataFrame")env[s.as||"DataFrame"]={t:"f",n:"DataFrame",c:mk};if(["*","read_csv","DataFrame"].indexOf(s.n)<0)fail("Écris : import pandas as pd");return}fail("Écris : import pandas as pd")}
   if(s.k=="set"){var v=ev(s.v);LN=s.l;set(s.t,v);if(v===null&&s.t.k=="name"&&g)g.nul=s.t.v;return}
   var r=ev(s.e);if(s.e.k=="cmp"&&g)g.cmp=1;if(r&&r.t=="t"&&s.e.k=="tuple"&&r.v.every(function(x){return x==null}))return;if(r!=null&&r.t!="plot"&&r.t!="f"&&r.t!="m"){if(s.e.k=="call"&&s.e.f.k=="attr"&&["rename","drop","sort_values","drop_duplicates","dropna","assign"].indexOf(s.e.f.n)>=0&&g)g.lost=s.e.f.n;out.push(Object.assign(cp(r),{bare:1}))}
   if(r&&r.t=="f")fail("Il manque les parenthèses après « "+r.n+" ».")});if(pend&&g)g.noshow=pend}
 return {env:env,out:out,exec:exec,pend:function(){return pend}}}
function hors(n){return "« "+n+" » n'est pas dans l'annexe du Bac, et je ne sais pas le corriger ici. Utilise une méthode de l'annexe."}
function pyNum(x){if(x.f&&x.v%1==0&&Math.abs(x.v)<1e16)return x.v.toFixed(1);return String(x.v)}
function txt(x){if(x==null)return "None";if(x===true)return "True";if(x===false)return "False";if(typeof x=="string")return x;if(x.t=="n")return pyNum(x);if(x.t=="t")return "("+x.v.map(txt).join(", ")+(x.v.length==1?",":"")+")";if(x.t=="l")return "["+x.v.map(function(y){return typeof y=="string"?"'"+y+"'":txt(y)}).join(", ")+"]";if(x.t=="cl")return "Index(["+x.v.map(function(y){return "'"+y+"'"}).join(", ")+"], dtype='object')";if(x.t=="tx")return x.v;return "…"}
function cells(v,d){if(d!="float")return v.map(function(x){return x==null?"NaN":x===true?"True":x===false?"False":String(x)});var k=1;v.forEach(function(x){if(x!=null){var s=String(parseFloat(x.toFixed(6))).split(".")[1];if(s)k=Math.max(k,s.length)}});return v.map(function(x){return x==null?"NaN":x.toFixed(k)})}
/* egalite de deux resultats (une colonne seule = une Series) */
function norm(x){if(x==null)return x;if(x.t=="s")return {c:[x.n],v:[x.v],ix:x.ix};if(x.t=="df")return {c:x.cols.map(function(c){return c.n}),v:x.cols.map(function(c){return c.v}),ix:x.ix};return null}
function eq(a,b){var A=norm(a),B=norm(b);if(A&&B&&a.t&&b.t)return A.c.join("\u0001")==B.c.join("\u0001")&&A.ix.join()==B.ix.join()&&A.v.every(function(v,j){return v.every(function(x,i){return near(x,B.v[j][i])})});if(A&&b&&b.t=="n"&&A.v.length==1&&A.v[0].length==1&&typeof A.ix[0]=="string")return near(A.v[0][0],b.v);if(A||B)return false;
 if(a&&b&&a.t=="n"&&b.t=="n")return near(a.v,b.v);return txt(a)===txt(b)}
function why(st,rf){var A=norm(st),B=norm(rf);
 if(A&&B){var m=B.c.filter(function(c){return A.c.indexOf(c)<0}),x=A.c.filter(function(c){return B.c.indexOf(c)<0});
  if(m.length&&x.length)return "Il manque "+q(m)+", et "+q(x)+" n'est pas demandé.";if(m.length)return "Il manque "+(m.length>1?"les colonnes ":"la colonne ")+q(m)+".";if(x.length)return x.length>1?"Ces colonnes ne sont pas demandées : "+q(x)+".":"La colonne "+q(x)+" n'est pas demandée.";
  if(A.ix.length!=B.ix.length)return "Tu obtiens "+A.ix.length+" ligne"+(A.ix.length>1?"s":"")+", il en faut "+B.ix.length+". Vérifie la condition.";
  if(A.ix.slice().sort().join()!=B.ix.slice().sort().join())return "Ce ne sont pas les bonnes lignes : vérifie la condition.";
  if(A.ix.join()!=B.ix.join())return "Les lignes sont bonnes, mais pas dans le bon ordre : vérifie by et ascending.";
  if(A.c.join()!=B.c.join())return "Les colonnes sont bonnes, mais pas dans l'ordre demandé.";
  for(var j=0;j<A.c.length;j++)for(var i=0;i<A.ix.length;i++){var p=B.v[j][i],s=A.v[j][i];if(!near(p,s))return "Dans la colonne « "+A.c[j]+" », ligne "+A.ix[i]+" : tu obtiens "+(s==null?"rien":s)+", il faut "+p+"."}}
 if(!A&&B)return "L'énoncé demande d'afficher des lignes du DataFrame, pas une seule valeur.";
 if(A&&!B)return "L'énoncé demande une seule valeur, pas "+(st.t=="s"?"toute la colonne":"tout le DataFrame")+".";
 return "Tu obtiens "+txt(st)+", ce n'est pas la bonne valeur."}
function nums(o){return (txt(o).match(/-?\d+(?:\.\d+)?/g)||[]).map(Number)}
/* une valeur demandee : acceptee seule, avec un texte devant, ou en plusieurs print */
function vaut(L,r){if(norm(r))return false;var W=nums(r);L=L.filter(function(o){return !norm(o)});if(!W.length)return false;function ok(N){return N.length==W.length&&N.every(function(x,i){return near(x,W[i])})}return L.some(function(o){return ok(nums(o))})||W.length>1&&ok([].concat.apply([],L.map(nums)))}
/* memes colonnes dans un autre ordre : juste aussi */
function range(x,y){var a=norm(x),b=norm(y);if(!a||!b||x.t!="df"||y.t!="df"||a.c.length!=b.c.length)return x;var L=b.c.map(function(n){return x.cols.filter(function(c){return c.n===n})[0]});return L.every(Boolean)?DF(L,x.ix):x}
function eqc(x,y){return eq(range(x,y),y)}
function q(L){return L.map(function(x){return "« "+x+" »"}).join(", ")}
function reels(S){return S.csv.cols.map(function(n){return S.tables.some(function(t){return t.champs.some(function(c){return c[0]==n&&/^Réel/.test(c[2])})})})}
function files(S,alt){var o={};o[S.csv.nom]={cols:S.csv.cols,rows:alt?S.csv.alt:S.csv.rows,fl:reels(S)};return o}
/* run : les questions precedentes sont faites avec la bonne reponse, puis le code de l'eleve */
function run(S,k,code,alt){var I=Interp(files(S,alt)),g={};I.exec(S.pd.slice(0,k).map(function(p){return p.py}).join("\n"));if(k)I.exec("import pandas\nimport matplotlib.pyplot as plt");var n=I.out.length;I.g=g;I.env0=Object.assign({},I.env);
 try{I.exec(code,g)}catch(e){if(!(e instanceof PE))throw e;I.err=e}I.my=I.out.slice(n);return I}
function check(S,k,code){var p=S.pd[k];if(!code.replace(/#[^\n]*/g,"").trim())return {ok:false,m:"Écris d'abord ton code.",frac:0,empty:1};
 var R=null,frac=1;
 /* « la ligne d'indice 6 » : le numero et la valeur sont donnes, pas de deuxieme fichier */
 var fixe=/^\w+\.loc\[\d/.test(p.py)?1:2;for(var a=0;a<fixe&&!R;a++)R=one(a);
 return R||{ok:true,frac:1,m:""};
 function one(alt){var I=run(S,k,code,alt),J=run(S,k,p.py,alt),pre=alt?"Avec ce fichier c'est juste, mais avec un autre fichier ta réponse serait fausse : n'écris pas la valeur ou les numéros de lignes toi-même, laisse Pandas les trouver.":"";
  if(I.err)return {ok:false,err:1,l:I.err.l,m:(p.vars||[]).some(function(v){return !(v in J.env0)&&I.err.m.indexOf("« "+v+" » n'est pas défini")==0})?I.err.m.split(" » ")[0]+" » n'existe pas encore : garde ton résultat dedans, avec "+p.vars[0]+" = …":I.err.m,frac:0};
  var vs=p.vars||[],i,parts=vs.length+(p.out?1:0)+(p.plot?1:0),good=0,msg="";
  for(i=0;i<vs.length;i++){var v=vs[i],x=I.env[v],y=J.env[v];
   if(I.g.nul==v){msg=msg||"Avec inplace=True, l'instruction ne renvoie rien : écris-la sans « "+v+" = »."}
   else if(I.g.lost&&!eq(x,y))msg=msg||"« "+I.g.lost+" » donne un nouveau DataFrame, mais tu ne l'as pas gardé. Écris : "+v+" = … ";
   else if(!x||x.t!="df"||x.str){var o=Object.keys(I.env).filter(function(n){return I.env[n]&&I.env[n].t=="df"&&!(n in J.env)})[0];msg=msg||(o?"Tu l'as nommé « "+o+" », mais l'énoncé demande « "+v+" ».":x?"« "+v+" » doit être un DataFrame.":"Il manque le DataFrame « "+v+" ».")}
   else if(!eqc(x,y)){msg=msg||(x.cols.length==1&&x.cols[0].n.indexOf(";")>=0?"Le DataFrame a une seule colonne : le séparateur est faux. Ajoute sep=\";\".":eq(x,run(S,k,"",alt).env[v])?(I.g.cmp?"== compare, il ne change rien. Pour mettre une valeur, écris un seul =.":"« "+v+" » n'a pas changé : relis la question."):why(x,y))}
   else good++}
  if(p.out){var ro=J.my[J.my.length-1],so=I.my.filter(function(o){return o.t!="plot"}),hit=so.some(function(o){return eqc(o,ro)})||vaut(so,ro);
   if(hit)good++;else if(!msg||good==vs.length&&vs.length)msg=so.length?(vs.length&&good==vs.length?"Le calcul est bon, mais tu n'affiches pas le bon résultat. ":"")+why(so[so.length-1],ro):(vs.length?"Le calcul est bon. Il manque":"Il manque")+" l'affichage : utilise print(…).";
}
  if(p.plot){var w=J.my.filter(function(o){return o.t=="plot"})[0],z=I.my.filter(function(o){return o.t=="plot"})[0];
   if(!z)msg=I.g.noshow?"Le graphique est prêt, mais il manque plt.show() pour l'afficher.":"Il manque le graphique : utilise plot.bar(…).";
   else if(z.kind!=w.kind)msg="L'énoncé demande un diagramme en barres : plot.bar.";else if(z.x!=w.x)msg="L'axe x doit être « "+w.x+" ».";else if(z.y!=w.y)msg="L'axe y doit être « "+w.y+" ».";
   else if(U.low(z.title).trim().replace(/\s+/g," ")!=U.low(w.title))msg=z.title?"Le titre demandé est « "+w.title+" ».":"Il manque le titre : title=\""+w.title+"\".";else if(z.color!=w.color)msg=z.color?"La couleur demandée est « "+w.color+" ».":"Il manque la couleur : color=\""+w.color+"\".";else good++;
   if(z&&good<parts)good+=.5}
  if(good==parts)return null;
  if(/^(Les lignes sont bonnes|Les colonnes sont bonnes|Ces colonnes ne sont pas|La colonne .* n'est pas demand|Le graphique est prêt)/.test(msg))good=Math.max(good,parts/2);
  return {ok:false,m:pre||msg,frac:alt?.25:Math.min(.75,good/parts)}}}
ECO.py={reels:reels,run:run,check:check,Interp:Interp,txt:txt,cells:cells,eq:eq,files:files,PE:PE};
})();
/* ---------- Access : creer la base, les tables, les relations, saisir, exporter ; Python : creer le fichier ---------- */
(function(){"use strict";
var A=ECO.acc,U=ECO._,esc=U.esc,low=U.low,DOS="C:\\Bac2027\\123456",DS=["Documents","Bureau","Téléchargements",DOS],TY=["Texte court","Texte long","Numérique","Date/Heure","Monétaire","NuméroAuto","Oui/Non"],TN={T:"Texte court",N:"Numérique",D:"Date/Heure"},SZ=["Octet","Entier","Entier long","Réel simple","Réel double"],FM=["Date, général","Date, complet","Date, réduit","Date, abrégé","Heure, complet","Heure, réduit","Heure, abrégé"];
function tb(S,n){return S.tables.filter(function(t){return t.n==n})[0]}
function init(S,it){var k=it.k0;if(k=="base")return {n:"Database1",d:DS[0]};if(k=="fic")return {n:"sans titre",d:DS[0]};if(k=="exp")return {o:"",n:"",s:";",h:0,p:",",c:"win"};if(k=="rel")return {L:[],s:""};var o={t:S.tables[0].n};S.tables.forEach(function(t){o[t.n]=k=="sai"?S.miss[t.n].map(function(){return t.champs.map(function(){return ""})}):[]});return o}
function filled(S,it,v){if(!v)return false;var k=it.k0,i=init(S,it);if(k=="rel")return v.L.length>0;if(k=="tab")return S.tables.some(function(t){return v[t.n].length});if(k=="sai")return S.tables.some(function(t){return v[t.n].some(function(r){return r.some(function(x){return x.trim()})})});return JSON.stringify(v)!=JSON.stringify(i)}
/* ----- correction : m = message, w = case a colorer, t = table a ouvrir ----- */
function out(tot,bad,M){return {ok:!M.length,frac:Math.max(0,(tot-bad)/tot),marks:M}}
function fich(v,nom,ext){var M=[],n=v.n.trim(),b=0,r=new RegExp("\\.("+ext+")$","i"),x=n.replace(r,"");if(low(x)!=low(nom)){b++;M.push({w:"n",m:"Le nom demandé est « "+nom+" », écrit exactement comme dans l'énoncé."})}if(v.d!=DOS){b++;M.push({w:"d",m:"Le fichier doit être dans ton dossier de travail : "+DOS+"."})}return out(2,b,M)}
function vs(e,r,t,ent){var f=A.parseCrit(e,t,[]),g=A.parseCrit(r,t,[]),x;if(!f)return "vide";for(x=-5;x<=40;x+=ent?1:.5)if(!!f.f(x,{})!=!!g.f(x,{}))return x;return null}
function tables(S,v){var M=[],bad=0;S.tables.forEach(function(t){var R=v[t.n],F=R.filter(function(x){return x.n.trim()}),find=function(n){return F.filter(function(x){return low(x.n.trim())==low(n)})[0]};
  function m(w,s){M.push({t:t.n,w:w,m:t.n+" : "+s})}
  if(!F.length){bad+=4;m("add","la table est vide. Ajoute ses champs.");return}
  var miss=t.champs.filter(function(c){return !find(c[0])}).map(function(c){return c[0]}),ex=[];R.forEach(function(x,i){var c=t.champs.some(function(c){return low(c[0])==low(x.n.trim())}),dup=R.some(function(y,j){return j<i&&low(y.n.trim())==low(x.n.trim())});if(!c||dup)ex.push([i,x.n.trim()])});
  if(miss.length||ex.length){bad++;if(miss.length)m("add","il manque "+(miss.length>1?"les champs ":"le champ ")+miss.join(", ")+".");ex.forEach(function(e){m(e[0]+".n",e[1]?"« "+e[1]+" » n'est pas un champ de cette table, ou il est en double.":"un champ n'a pas de nom.")})}
  var bt=0,bp=0;t.champs.forEach(function(c){var x=find(c[0]);if(!x){bp=bp||miss.length>t.champs.length/2;return}var i=R.indexOf(x);
   if(x.t!=TN[c[1]]){bt=1;m(i+".t","« "+c[0]+" » est de type "+TN[c[1]]+" dans la description.");return}
   if(c[1]!="D"&&String(x.s).trim()!=c[2]){bp=1;m(i+".s","la taille de « "+c[0]+" » est "+c[2]+".")}
   if(c[3]&&x.f!=c[3]){bp=1;m(i+".f","le format de « "+c[0]+" » est « "+c[3]+" ».")}
   if(c[5]){var z;try{z=vs(x.v,c[5],c[1],/^(Entier|Octet)/.test(c[2]))}catch(e){if(!(e instanceof U.E))throw e;bp=1;m(i+".v","« Valide si » de « "+c[0]+" » : "+e.m);return}
     if(z=="vide"){bp=1;m(i+".v","« "+c[0]+" » a une contrainte ("+low(c[4])+") : écris-la dans « Valide si ».")}else if(z!=null){bp=1;m(i+".v","avec ton « Valide si », "+String(z).replace(".",",")+(A.parseCrit(x.v,c[1],[]).f(z,{})?" est accepté":" est refusé")+" pour « "+c[0]+" ». La contrainte dit : "+low(c[4])+".")}}
   else if(x.v.trim()){bp=1;m(i+".v","la description ne donne pas de contrainte pour « "+c[0]+" » : vide « Valide si ».")}});
  bad+=(bt?1:0)+(bp?1:0);
  var pk=F.filter(function(x){return x.k}).map(function(x){return low(x.n.trim())}).sort().join(),rp=t.pk.map(low).sort().join();
  if(pk!=rp){bad++;m("pk",!pk?"il manque la clé primaire. Dans l'énoncé, elle est soulignée.":t.pk.length>1?"la clé primaire est formée de "+t.pk.length+" champs ensemble : "+t.pk.join(", ")+".":"la clé primaire est seulement « "+t.pk[0]+" » (souligné dans l'énoncé).")}});
 return out(S.tables.length*4,bad,M)}
function same(l,r){var a=r[0]+"."+r[2],b=r[1]+"."+r[2];return l.a==a&&l.b==b||l.a==b&&l.b==a}
function rels(S,v){var M=[],bad=0,all=true;S.rel.forEach(function(r){var l=v.L.filter(function(l){return same(l,r)})[0];if(!l){bad++;M.push({w:"add",m:"Il manque la relation entre "+r[0]+" et "+r[1]+". Cherche la clé étrangère (#) de "+r[1]+"."})}else if(!l.i)all=false});
 v.L.forEach(function(l,i){if(!S.rel.some(function(r){return same(l,r)})){bad++;var a=l.a.split("."),b=l.b.split(".");M.push({w:"r"+i,m:a[1]!=b[1]?"« "+a[1]+" » et « "+b[1]+" » ne représentent pas la même chose : lie deux champs qui contiennent les mêmes codes.":"Il n'y a pas de relation directe entre "+a[0]+" et "+b[0]+"."})}});
 if(!all||!v.L.length){bad++;v.L.forEach(function(l,i){if(!l.i&&S.rel.some(function(r){return same(l,r)}))M.push({w:"i"+i,m:"Relation "+l.a.split(".")[0]+" – "+l.b.split(".")[0]+" : coche « Appliquer l'intégrité référentielle »."})})}
 return out(S.rel.length+1,bad,M)}
function cell(x,c){x=U.quotes(x).trim();if(c[1]=="N"){if(!/^-?\d+([.,]\d+)?$/.test(x))return {e:"« "+x+" » n'est pas un nombre."};if(x.indexOf(".")>=0)return {e:"dans une table Access en français, la virgule sépare les décimales : écris "+x.replace(".",",")+"."};return {v:parseFloat(x.replace(",","."))}}
 if(c[1]=="D"){var d=U.iso(x);return d?{v:d}:{e:"« "+x+" » n'est pas une date valide. Écris jour/mois/année."}}return {v:low(x.replace(/\s+/g," "))}}
function ref(x,c){return c[1]=="D"?U.iso(x):c[1]=="T"?low(x):x}
/* lignes rangees par leur meilleure ressemblance : l'eleve peut les saisir dans un autre ordre */
function saisie(S,v){var M=[],bad=0,tot=0;S.tables.forEach(function(t){var W=S.miss[t.n].map(function(i){return S.data[t.n][i]}),R=v[t.n],pr=[],ur={},uw={};
  R.forEach(function(r,i){W.forEach(function(w,j){var n=0;t.champs.forEach(function(c,k){var z=cell(r[k],c);if(z.v!=null&&z.v===ref(w[k],c))n+=t.pk.indexOf(c[0])>=0?1.5:1});pr.push([n,i==j?1:0,i,j])})});
  pr.sort(function(a,b){return b[0]-a[0]||b[1]-a[1]||a[2]-b[2]||a[3]-b[3]});var P=[];pr.forEach(function(p){if(ur[p[2]]||uw[p[3]])return;ur[p[2]]=uw[p[3]]=1;P.push([p[2],p[3]])});P.sort(function(a,b){return a[0]-b[0]});
  P.forEach(function(p){var r=R[p[0]],w=W[p[1]],vide=r.every(function(x){return !x.trim()});tot+=r.length;if(vide){bad+=r.length;M.push({t:t.n,w:p[0]+"",m:t.n+" : une ligne n'est pas saisie."});return}
   t.champs.forEach(function(c,k){var z=r[k].trim()?cell(r[k],c):{e:"la case est vide."};if(z.e||z.v!==ref(w[k],c)){bad++;M.push({t:t.n,w:p[0]+"."+k,m:t.n+", « "+c[0]+" » : "+(z.e||"« "+r[k].trim()+" » n'est pas la valeur de l'énoncé.")})}})})});return out(tot,bad,M)}
/* message d'Access quand la ligne liee n'existe pas encore */
function orphan(S,v,n,i){var t=tb(S,n),r=v[n][i],m="";if(r.some(function(x){return !x.trim()}))return "";S.rel.forEach(function(l){if(l[1]!=n||m)return;var j=t.champs.map(function(c){return c[0]}).indexOf(l[2]),p=tb(S,l[0]),k=p.champs.map(function(c){return c[0]}).indexOf(l[2]),x=low(r[j].trim());
  if(!S.data[l[0]].some(function(d,q){return S.miss[l[0]].indexOf(q)<0&&low(d[k])==x})&&!v[l[0]].some(function(d){return low(d[k].trim())==x}))m="Access refuse cette ligne : il n'y a pas encore de "+l[2]+" « "+r[j].trim()+" » dans la table "+l[0]+". Remplis d'abord "+l[0]+"."});return m}
function exporte(S,v){var M=[];if(v.o!="R1")M.push({w:"o",m:"L'énoncé demande d'exporter le résultat de la requête R1."});var n=v.n.trim();if(low(n)!=low(S.csv.nom))M.push({w:"n",m:/\.txt$/i.test(n)?"Access propose .txt : change l'extension en .csv.":"Le nom demandé est « "+S.csv.nom+" », avec l'extension .csv."});
 if(v.s!=";")M.push({w:"s",m:"Le séparateur de champs demandé est le point-virgule."});if(!v.h)M.push({w:"h",m:"Coche « Inclure les noms des champs sur la première ligne ». Sinon, Pandas prend la première ligne de données pour les titres."});
 var a=v.p!=".",b=v.c!="utf";if(a)M.push({w:"p",m:"Dans Avancé, le symbole décimal demandé est le point."});if(b)M.push({w:"c",m:"Dans Avancé, la page de codes demandée est Unicode (UTF-8). Sinon, les accents sont mal lus."});return out(5,M.length-(a&&b?1:0),M)}
function check(S,it,v){v=v||init(S,it);var k=it.k0;return k=="base"?fich(v,S.base,"accdb|mdb"):k=="fic"?fich(v,S.pyn,"py"):k=="tab"?tables(S,v):k=="rel"?rels(S,v):k=="sai"?saisie(S,v):exporte(S,v)}
/* bonne reponse, sous la forme d'une reponse d'eleve */
function good(S,it){var k=it.k0,o;if(k=="base")return {n:S.base,d:DOS};if(k=="fic")return {n:S.pyn,d:DOS};if(k=="exp")return {o:"R1",n:S.csv.nom,s:";",h:1,p:".",c:"utf"};if(k=="rel")return {s:"",L:S.rel.map(function(r){return {a:r[0]+"."+r[2],b:r[1]+"."+r[2],i:1}})};
 o={t:S.tables[0].n};S.tables.forEach(function(t){o[t.n]=k=="tab"?t.champs.map(function(c){return {n:c[0],t:TN[c[1]],s:c[2],f:c[3],v:c[5],k:t.pk.indexOf(c[0])>=0?1:0}}):S.miss[t.n].map(function(i){return S.data[t.n][i].map(function(x){return String(x).replace(".",",")})})});return o}
/* ----- ecran ----- */
function opt(L,v){return L.map(function(x){var a=x.push?x:[x,x];return '<option value="'+esc(a[0])+'"'+(a[0]==v?" selected":"")+">"+esc(a[1])+"</option>"}).join("")}
function lab(l,h,w,c){return '<label class="ec-ch'+(c?" "+c:"")+'" data-w="'+w+'"><span>'+l+"</span>"+h+"</label>"}
function inp(p,v,x){return '<input data-e="'+p+'" value="'+esc(v)+'" autocomplete="off" autocapitalize="off" spellcheck="false" '+(x||"")+">"}
function sel(p,L,v){return '<select data-e="'+p+'">'+opt(L,v)+"</select>"}
function onglets(S,v,ok){return '<div class="ec-ong" role="group" aria-label="Table">'+S.tables.map(function(t){return '<button type="button" data-et="t:'+t.n+'" aria-pressed="'+(v.t==t.n)+'">'+t.n+" ("+ok(t)+")</button>"}).join("")+"</div>"}
function noms(S){var o=[];S.tables.forEach(function(t){t.champs.forEach(function(c){if(o.indexOf(c[0])<0)o.push(c[0])})});return o.sort(function(a,b){return a.localeCompare(b)})}
function html(S,it,v){var k=it.k0;
 if(k=="base"||k=="fic")return '<div class="ec-win"><b class="ec-wt">'+(k=="base"?"Access · Base de données vide":"Python · Enregistrer sous")+'</b><div class="ec-fg">'+lab("Nom du fichier",inp("n",v.n),"n")+lab("Dossier",sel("d",DS,v.d),"d")+"</div></div>";
 if(k=="exp"){var ob=[["","Choisir…"]].concat(S.tables.map(function(t){return [t.n,"Table "+t.n]}),S.req.filter(function(q){return q.type!="maj"}).map(function(q){return [q.id,"Requête "+q.id]}));
  return '<div class="ec-win"><b class="ec-wt">Access · Exporter vers un fichier texte</b><div class="ec-fg">'+lab("Table ou requête à exporter",sel("o",ob,v.o),"o")+lab("Nom du fichier",inp("n",v.n,'placeholder="'+(v.o||"R1")+'.txt"'),"n")+lab("Séparateur de champs",sel("s",[["\t","Tabulation"],[";","Point-virgule ;"],[",","Virgule ,"],[" ","Espace"]],v.s),"s")+'<label class="ec-ck" data-w="h"><input type="checkbox" data-e="h"'+(v.h?" checked":"")+'> Inclure les noms des champs sur la première ligne</label></div><b class="ec-ws">Avancé…</b><div class="ec-fg">'+lab("Symbole décimal",sel("p",[[",","Virgule ,"],[".","Point ."]],v.p),"p")+lab("Page de codes",sel("c",[["win","Europe occidentale (Windows)"],["dos","OEM États-Unis"],["utf","Unicode (UTF-8)"]],v.c),"c")+"</div></div>"}
 if(k=="tab"){var R=v[v.t];return onglets(S,v,function(t){return v[t.n].length})+'<p class="ec-step"><b>1</b> Ajoute les champs de '+v.t+'</p><div class="ec-fs" data-w="add"><div>'+noms(S).map(function(n){var on=R.some(function(x){return low(x.n)==low(n)});return '<button type="button" class="f'+(on?" on":"")+'" data-et="f:'+n+'">'+(on?"✓ ":"")+n+"</button>"}).join("")+"</div></div>"+
   (R.length?'<p class="ec-step" data-w="pk"><b>2</b> Règle chaque champ. 🔑 = clé primaire</p>':"")+R.map(function(x,i){var p=i+".",z=x.t=="Texte court"?lab("Taille",inp(p+"s",x.s,'inputmode="numeric"'),p+"s"):x.t=="Numérique"?lab("Taille",sel(p+"s",SZ,x.s),p+"s"):x.t=="Date/Heure"?lab("Format",sel(p+"f",[["","(aucun)"]].concat(FM),x.f),p+"f"):"<i></i>";
    return '<div class="ec-ligne"><button type="button" class="ec-key" data-et="k:'+i+'" aria-pressed="'+!!x.k+'" aria-label="Clé primaire">🔑</button><b data-w="'+p+'n">'+esc(x.n)+"</b>"+lab("Type",sel(p+"t",TY,x.t),p+"t")+z+lab("Valide si",inp(p+"v",x.v),p+"v")+'<button type="button" class="ec-del" data-et="x:'+i+'" aria-label="Enlever '+esc(x.n)+'">✕</button></div>'}).join("")}
 if(k=="rel")return '<p class="ec-step"><b>1</b> Touche un champ, puis le champ lié dans l\'autre table</p><div class="ec-rl"><svg aria-hidden="true"></svg>'+S.tables.map(function(t){return '<div class="ec-rt"><b>'+t.n+"</b>"+t.champs.map(function(c){var f=t.n+"."+c[0];return '<button type="button" data-et="r:'+f+'" data-rf="'+f+'" aria-pressed="'+(v.s==f)+'">'+(t.pk.indexOf(c[0])>=0?"🔑 ":"")+c[0]+"</button>"}).join("")+"</div>"}).join("")+'</div><div data-w="add">'+(v.L.length?'<p class="ec-step"><b>2</b> Règle chaque relation</p>':"")+v.L.map(function(l,i){return '<div class="ec-lien" data-w="r'+i+'"><b>'+l.a+" <em>"+un(S,l.a)+" — "+un(S,l.b)+"</em> "+l.b+'</b><label data-w="i'+i+'"><input type="checkbox" data-e="i'+i+'"'+(l.i?" checked":"")+'> Appliquer l\'intégrité référentielle</label><button type="button" class="ec-del" data-et="d:'+i+'" aria-label="Supprimer la relation">✕</button></div>'}).join("")+"</div>";
 if(k=="sai"){var t=tb(S,v.t),ms=S.miss[t.n],D=S.data[t.n];return onglets(S,v,function(t){return v[t.n].filter(function(r){return r.every(function(x){return x.trim()})}).length+"/"+v[t.n].length})+'<p class="ec-in">Les autres lignes sont déjà saisies. Il reste '+(ms.length>1?"ces "+ms.length+" lignes":"cette ligne")+" à saisir dans "+t.n+' :</p><div class="ec-sc"><table class="ec-t"><thead><tr>'+t.champs.map(function(c){return "<th>"+c[0]+"</th>"}).join("")+"</tr></thead><tbody>"+ms.map(function(i){return "<tr>"+D[i].map(function(x){return "<td>"+esc(String(x).replace(".",","))+"</td>"}).join("")+"</tr>"}).join("")+"</tbody></table></div>"+
   v[t.n].map(function(r,i){var o=orphan(S,v,t.n,i);return '<fieldset class="ec-sa" data-w="'+i+'"><legend>Nouvelle ligne '+(i+1)+'</legend><div class="ec-fg">'+r.map(function(x,j){return lab((t.pk.indexOf(t.champs[j][0])>=0?"🔑 ":"")+t.champs[j][0],inp(i+"."+j,x,t.champs[j][1]=="N"?'inputmode="decimal"':""),i+"."+j)}).join("")+'</div><p class="ec-or2"'+(o?"":" hidden")+">"+esc(o)+"</p></fieldset>"}).join("")}
}
function un(S,f){var a=f.split("."),t=tb(S,a[0]);return t.pk.length==1&&t.pk[0]==a[1]?"1":"∞"}
/* touche : renvoie 1 si la reponse change, 0 si seul l'ecran change */
function act(S,it,v,c){var i=c.indexOf(":"),a=c.slice(0,i),x=c.slice(i+1),R=v[v.t];
 if(a=="t"){v.t=x;return 0}if(a=="f"){var j=-1;R.forEach(function(r,k){if(low(r.n)==low(x))j=k});if(j<0)R.push({n:x,t:"Texte court",s:"255",f:"",v:"",k:0});else R.splice(j,1);return 1}
 if(a=="k"){R[+x].k=R[+x].k?0:1;return 1}if(a=="x"){R.splice(+x,1);return 1}if(a=="d"){v.L.splice(+x,1);return 1}
 if(a=="r"){if(!v.s||v.s.split(".")[0]==x.split(".")[0]){v.s=v.s==x?"":x;return 0}var l={a:v.s,b:x,i:0};if(un(S,x)=="1"&&un(S,v.s)!="1"){l.a=x;l.b=v.s}v.s="";if(!v.L.some(function(y){return y.a==l.a&&y.b==l.b||y.a==l.b&&y.b==l.a}))v.L.push(l);return 1}}
/* saisie : renvoie 1 s'il faut redessiner */
function chg(S,it,v,p,t){var k=it.k0,a=p.split(".");if(k=="tab"){var r=v[v.t][+a[0]];r[a[1]]=t.value;if(a[1]=="t"){r.s=t.value=="Texte court"?"255":t.value=="Numérique"?"Entier long":"";r.f="";return 1}return 0}
 if(k=="rel"){v.L[+p.slice(1)].i=t.checked?1:0;return 0}if(k=="sai"){v[v.t][+a[0]][+a[1]]=t.value;return 0}v[p]=t.type=="checkbox"?(t.checked?1:0):t.value;return k=="exp"&&p=="o"?1:0}
function csv(S,v){var fl=ECO.py.reels(S),q=function(x,j){return typeof x=="string"?'"'+x+'"':(fl[j]?x.toFixed(2):String(x)).replace(".",v.p)};return (v.h?[S.csv.cols.map(q)]:[]).concat(S.csv.rows.map(function(r){return r.map(q)})).map(function(r){return r.join(v.s)}).join("\n")}
function lines(el,v){var s=el.querySelector(".ec-rl svg");if(!s)return;var b=s.parentNode.getBoundingClientRect();s.innerHTML=v.L.map(function(l){var p=[l.a,l.b].map(function(f){return el.querySelector('[data-rf="'+f+'"]').getBoundingClientRect()}),a=p[0],c=p[1],x1,x2;if(a.right<=c.left){x1=a.right;x2=c.left}else if(c.right<=a.left){x1=a.left;x2=c.right}else{x1=a.right-6;x2=c.right-6}
  var y1=a.top+a.height/2-b.top,y2=c.top+c.height/2-b.top,m=(x1+x2)/2;x1-=b.left;x2-=b.left;m-=b.left;if(Math.abs(x1-x2)<8)m=x1+14;return '<path d="M'+x1+" "+y1+"C"+m+" "+y1+" "+m+" "+y2+" "+x2+" "+y2+'"/><circle cx="'+x1+'" cy="'+y1+'" r="4"/><circle cx="'+x2+'" cy="'+y2+'" r="4"/>'}).join("")}
ECO.et={DOS:DOS,TN:TN,init:init,filled:filled,check:check,good:good,html:html,act:act,chg:chg,csv:csv,orphan:orphan,lines:lines,tb:tb};
})();
/* ---------- Page ---------- */
(function(){"use strict";
var A=ECO.acc,P=ECO.py,X=ECO.et,U=ECO._,esc=U.esc,DUREE=60,root,DATA,S,st,tick,wait=null;
function $(s,e){return (e||root).querySelector(s)}
function pts(x){return String(x).replace(".",",")+(x>=2?" pts":" pt")}
function T(n){return S.tables.filter(function(t){return t.n==n})[0]}
function K(){return "sh-eco20-"+S.id+"-"+st.mode}
function save(){try{localStorage.setItem(K(),JSON.stringify(st))}catch(e){}}
function load(id,mode){try{return JSON.parse(localStorage.getItem("sh-eco20-"+id+"-"+mode))}catch(e){return null}}
function drop(id,mode){try{localStorage.removeItem("sh-eco20-"+id+"-"+mode)}catch(e){}}
/* amene le resultat sous les yeux : en haut de l'ecran au telephone, sinon la barre du bas le cache */
function see(e){e.scrollIntoView({block:wide()?"nearest":"start",behavior:"smooth"})}
function big2(){return window.matchMedia("(min-width:1000px)").matches}
function wide(){return window.matchMedia("(min-width:721px)").matches}
function col(){return {f:"",x:"",show:1,tri:"",crit:"",ou:"",op:"",maj:""}}
function fresh(mode){return {v:1,mode:mode,cur:0,acc:{},py:{},et:{},res:{},seen:{}}}
function all(s){var A={base:"A) 1)",tab:"A) 2)",rel:"A) 2)",sai:"A) 3)",exp:"A) 5)",fic:"B) 1)"},g={base:1,tab:2,rel:2,sai:3,exp:5,fic:1},e=function(q){return {q:q,k0:q.k,id:q.id,lb:A[q.k],p:q.k=="fic"?"B":"A",g:g[q.k]}};
 return s.pre.map(e).concat(s.req.map(function(q){return {q:q,a:1,id:q.id,lb:"A) 4) "+q.id,p:"A",g:4}}),[e(s.exp),e(s.fic)],s.pd.map(function(q,k){return {q:q,k:k,id:q.id,lb:"B) 2) "+q.id+")",p:"B",g:"2."+q.id}}))}
function items(){return all(S)}
function et(it){return st.et[it.id]||(st.et[it.id]=X.init(S,it))}
function cur(){return items()[st.cur]}
function acc(id){return st.acc[id]||(st.acc[id]={type:"sel",tables:[],tot:0,cols:[]})}
/* ----- accueil ----- */
function focus(on){document.body.classList.toggle("ec-focus",on)}
function quit(){if(history.state&&history.state.eco)history.back();else{home();top()}}
function home(){clearInterval(tick);S=null;focus(false);root.innerHTML='<div class="ec-home"><h2>Choisis ton sujet</h2><div class="ec-cards">'+DATA.map(function(s,i){var e=load(s.id,"ex"),t=load(s.id,"tr"),n=t?Object.keys(t.best||{}).filter(function(k){return t.best[k].ok}).length:0;
  return '<article class="ec-card"><span class="ec-lv">'+esc(s.niveau)+'</span><h3>Sujet '+(i+1)+' : '+esc(s.titre)+'</h3><p>Le sujet complet : '+all(s).length+' questions, 20 points, '+DUREE/60+' heure.</p>'+(e&&e.done?'<p class="ec-last">Ta dernière note : <b>'+note(s,e)+' / 20</b></p>':"")+
   '<button type="button" class="btn btn-main" data-go="tr" data-s="'+i+'">'+(n?"Continuer l'entraînement ("+n+" / "+all(s).length+")":"✏️ S'entraîner")+'</button><button type="button" class="btn btn-light" data-go="ex" data-s="'+i+'">'+(e&&!e.done?"⏱ Reprendre l'examen":e&&e.done?"⏱ Refaire l'examen":"⏱ Passer l'examen")+'</button></article>'}).join("")+
  '</div><ul class="ec-rules"><li><b>S\'entraîner :</b> tu vérifies chaque réponse, avec un indice et la correction.</li><li><b>Passer l\'examen :</b> 1 heure, sans aide, comme le jour du Bac. Tu as ta note sur 20 et la correction à la fin.</li></ul>'+livre()+'</div>'}
/* livre du Bac Eco : meme lien et meme suivi que la barre « Commander » */
function livre(){var b=document.querySelector(".ch-sb"),o=b&&b.querySelector("small");return b?'<div class="ec-lv2"><span><b>📘 Livre Informatique Bac Éco</b><small>Cours, séries d\'exercices et toutes les corrections. '+(o?o.innerHTML:"")+'</small></span><button type="button" class="btn btn-main btn-sm" data-cmd>🛒 Commander</button></div>':""}
function note(s,x){var t=0;all(s).forEach(function(it){var r=x.res[it.id];if(r)t+=mark(r,it.q.pts)});return String(t).replace(".",",")}
function mark(r,p){return r.ok?p:Math.min(p-.25,Math.max(0,Math.round(r.frac*p*4)/4))}
function start(i,mode){S=DATA[i];var o=load(S.id,mode);if(mode=="ex"&&o&&o.done)o=null;st=o&&o.v==1?o:fresh(mode);if(mode=="ex"&&!st.end)return garde();go()}
function go(){save();hist();shell();top()}
function hist(){try{if(!(history.state&&history.state.eco))history.pushState({eco:1},"")}catch(e){}}
function top(){var y=root.getBoundingClientRect().top+window.pageYOffset-76;window.scrollTo({top:Math.max(0,y),behavior:"instant"})}
/* ----- le sujet, comme sur la feuille ----- */
function vir(x){return String(x).replace(".",",")}
function grille(n){var g=[],L=items();L.forEach(function(it){var z=g[g.length-1];if(!z||z.g!=it.g||z.p!=it.p)g.push(z={p:it.p,g:it.g,b:0,n:0});z.b+=it.q.pts;if(n)z.n+=mark(best(it),it.q.pts)});var c=function(p){return g.filter(function(x){return x.p==p})},sum=function(p,k){return vir(c(p).reduce(function(a,x){return a+x[k]},0))};
 return '<div class="ec-sc"><table class="ec-t ec-gr"><thead><tr><th>Partie</th><th colspan="'+c("A").length+'">A'+(n?" : "+sum("A","n"):"")+' / 13</th><th colspan="'+c("B").length+'">B'+(n?" : "+sum("B","n"):"")+' / 7</th></tr></thead><tbody><tr><th>Question</th>'+g.map(function(x){return "<td>"+x.g+"</td>"}).join("")+"</tr><tr><th>"+(n?"Barème":"Note")+"</th>"+g.map(function(x){return "<td>"+vir(x.b)+"</td>"}).join("")+"</tr>"+(n?"<tr><th>Ta note</th>"+g.map(function(x){return '<td class="'+(x.n>=x.b?"ok":x.n?"mi":"ko")+'">'+vir(x.n)+"</td>"}).join("")+"</tr>":"")+"</tbody></table></div>"}
function entete(){return '<header class="ec-ent"><div><b>Sahalha Teshel</b><span>Sujet blanc n° '+(DATA.indexOf(S)+1)+'</span></div><div><b>Épreuve pratique d\'informatique</b><span>Section : Économie et Gestion</span></div><div><span>Coefficient : 0,5</span><span>Durée : 1 heure</span></div></header>'}
function descr(c0){var V={};return '<div class="ec-sc"><table class="ec-t"><thead><tr><th>Nom</th>'+(c0?"":"<th>Description</th>")+'<th>Type</th><th>Taille</th><th>Format</th><th>Contrainte</th></tr></thead><tbody>'+S.tables.map(function(t){return t.champs.map(function(c){if(V[c[0]])return "";V[c[0]]=1;return "<tr><td><b>"+c[0]+"</b></td>"+(c0?"":"<td>"+esc(c[6])+"</td>")+"<td>"+X.TN[c[1]]+"</td><td>"+c[2]+"</td><td>"+c[3]+"</td><td>"+esc(c[4])+"</td></tr>"}).join("")}).join("")+"</tbody></table></div>"}
function rep(){return '<ul class="ec-rt2">'+S.tables.map(function(t){return "<li>"+sch(t)+"</li>"}).join("")+"</ul>"}
function sch(t){return "<b>"+t.n+"</b> ("+t.champs.map(function(c){var k=t.pk.indexOf(c[0])>=0,f=t.fk.indexOf(c[0])>=0;return (k?"<u>"+c[0]+"</u>":c[0])+(f?"#":"")}).join(", ")+")"}
function donnees(){return S.tables.map(function(t){var ms=S.miss[t.n];return '<div class="ec-tb"><p>Table : <b>'+t.n+"</b></p>"+tbl(t.champs.map(function(c){return c[0]}),S.data[t.n].map(function(r){return r.map(function(v){return esc(vir(v))})}))+"</div>"}).join("")}
function feuille(){var P=function(it){return "<li><b>"+it.lb+"</b> "+esc(it.q.txt)+" <i>("+pts(it.q.pts)+")</i></li>"},L=items(),F=function(p){return "<ul>"+L.filter(function(x){return x.p==p}).map(P).join("")+"</ul>"};
 return entete()+"<p>"+esc(S.intro)+" Voici sa représentation textuelle (clé primaire soulignée, clé étrangère suivie de #) :</p>"+rep()+"<p>Description des colonnes :</p>"+descr()+"<h3>Partie A : Access (13 points)</h3>"+F("A")+"<h3>Données à saisir</h3>"+donnees()+"<h3>Partie B : Python et Pandas (7 points)</h3>"+F("B")+"<h3>Grille d'évaluation</h3>"+grille()}
function garde(){hist();focus(true);clearInterval(tick);root.innerHTML='<div class="ec-top"><button type="button" class="ec-back" data-home>‹ Sujets</button><b class="ec-no">Sujet '+(DATA.indexOf(S)+1)+'</b></div><div class="ec-pap">'+entete()+'<h2>'+esc(S.titre)+'</h2><p><b>Important :</b> ton dossier de travail est '+esc(X.DOS)+'. Tous tes fichiers doivent y être.</p><ul><li>Tout se passe sur cette page : c\'est une simulation, rien n\'est créé sur ton appareil.</li><li>'+items().length+' questions : partie A avec Access, partie B avec Python et Pandas.</li><li>Pas d\'indice et pas de vérification. L\'annexe Pandas est autorisée.</li><li>Tu peux passer une question et y revenir. Le bouton « Sujet » ouvre l\'énoncé complet.</li><li>À la fin de l\'heure, ta copie est rendue toute seule.</li></ul><h3>Grille d\'évaluation</h3>'+grille()+'<button type="button" class="btn btn-main ec-go" data-ok>Commencer : le temps démarre</button><p class="ec-dim">Sujet original de Sahalha, sur le modèle de l\'épreuve pratique 2026. Ce n\'est pas un sujet officiel.</p></div>';top()}
function sujet(o){var d=$(".ec-sh");if(!o){if(!d)return;d.remove();document.body.style.overflow="";var b=$("[data-suj]");if(b)b.focus({preventScroll:true});return}root.insertAdjacentHTML("beforeend",'<div class="ec-sh" role="dialog" aria-modal="true" aria-label="L\'énoncé complet"><div class="ec-shb"><button type="button" class="btn btn-dark btn-sm" data-fer>✕ Fermer</button><div class="ec-pap">'+feuille()+"</div></div></div>");document.body.style.overflow="hidden";$("[data-fer]").focus()}
/* ----- cadre ----- */
function shell(){document.body.style.overflow="";var ex=st.mode=="ex"&&!st.done;clearInterval(tick);focus(true);
 root.innerHTML='<div class="ec-top"><button type="button" class="ec-back" data-home>‹ Sujets</button><b class="ec-no"><button type="button" class="ec-sj" data-suj>📄 Sujet '+(DATA.indexOf(S)+1)+'</button></b>'+(ex?'<span class="ec-time" role="timer"></span><button type="button" class="ec-send" data-send>Rendre<i> ma copie</i></button>':'<span class="ec-md" aria-live="polite"></span>')+(document.querySelector(".ch-sb")?'<button type="button" class="ec-cmd" data-cmd>🛒 Livre Bac Éco</button>':"")+'</div><div class="ec-ask" hidden></div><nav class="ec-tabs" aria-label="Questions"></nav><div class="ec-body"></div><div class="ec-mini" hidden></div>';
 tabs();ques();
 if(ex){var f=function(){var s=Math.max(0,Math.round((st.end-Date.now())/1e3)),t=$(".ec-time");if(!t)return clearInterval(tick);t.textContent=Math.floor(s/60)+":"+("0"+s%60).slice(-2);t.classList.toggle("low",s<300);if(!s)finish()};tick=setInterval(f,1000);f()}}
/* note cumulee : a l'entrainement on garde la meilleure reponse de chaque question */
function best(it){return (st.mode=="tr"&&st.best&&st.best[it.id])||st.res[it.id]||{ok:false,frac:0}}
function total(){var t=0;items().forEach(function(it){t+=mark(best(it),it.q.pts)});return String(t).replace(".",",")}
function step(d){var n=st.cur+d,L=items().length,ex=st.mode=="ex"&&!st.done;return n<0?'<button type="button" class="ec-pn" disabled>‹ Précédente</button>':n<L?'<button type="button" class="ec-pn'+(d>0?" nx":"")+'" data-q="'+n+'">'+(d>0?"Suivante ›":"‹ Précédente")+"</button>":'<button type="button" class="ec-pn nx" '+(ex?"data-send>Rendre":"data-bil>Mon bilan")+" ›</button>"}
function tabs(){var L=items().length,ex=st.mode=="ex"&&!st.done,m=$(".ec-md");if(m)m.innerHTML="Note : <b>"+total()+"</b> / 20";
 $(".ec-tabs").innerHTML=step(-1)+'<div class="ec-qn"><b><span>Question </span>'+(st.cur+1)+" / "+L+"</b><small>"+(cur().p=="A"?"Partie A<i> · Access</i>":cur().k0?"Partie B<i> · Python</i>":"Partie B<i> · Pandas</i>")+(ex?"<span> · note à la fin</span>":"")+"</small></div>"+step(1)+'<i class="ec-pg"><i style="width:'+Math.round((st.cur+1)/L*100)+'%"></i></i>'}
function filled(it){return it.k0?X.filled(S,it,st.et[it.id]):it.a?!!(st.acc[it.id]&&st.acc[it.id].cols.some(function(c){return c.f||c.x})):!!(st.py[it.id]||"").trim()}
/* ----- question ----- */
function ques(){var it=cur(),q=it.q,ex=st.mode=="ex"&&!st.done,n=items().length,open=big2();wait=null;
 $(".ec-body").innerHTML='<div class="ec-left"><div class="ec-q"><span class="ec-pt">'+it.lb+' · '+pts(q.pts)+'</span><p>'+esc(q.txt)+'</p></div>'+
  '<details class="ec-db"'+(open?" open":"")+'><summary>'+docT(it)+'</summary>'+doc(it)+'</details></div><div class="ec-right">'+
  (it.k0?deja(it)+'<div class="ec-et"></div>':it.a?'<div class="ec-acc"></div>':pyBox(it))+
  '<div class="ec-bar">'+(it.k0?it.k0=="exp"?'<button type="button" class="btn btn-dark" data-run>Voir l\'aperçu</button>':"":'<button type="button" class="btn btn-dark" data-run>▶ Exécuter</button>')+(ex?"":'<button type="button" class="btn btn-main" data-check>✓ Vérifier</button><button type="button" class="ec-lk" data-hint>💡 Indice</button><button type="button" class="ec-lk" data-sol>👁 Correction</button>')+'</div>'+
  '<div class="ec-fb" aria-live="polite"></div><div class="ec-out"></div><div class="ec-solu"></div>'+
  '<div class="ec-nav">'+step(-1)+step(1)+'</div></div>';
 mini(q.txt);if(it.k0)etap();else if(it.a)grid();else area();
 if(st.done){verify();sol()}}
function docT(it){return it.k0=="sai"?"📋 Les données à saisir":it.k0=="fic"||it.k0=="base"?"📋 Le contexte":it.k0=="tab"||it.k0=="rel"?"📋 La base et sa description":it.a||it.k0?"📋 Les tables et les données":"📋 Le fichier "+esc(S.csv.nom)}
function doc(it){var k=it.k0;return k=="base"||k=="fic"?'<p class="ec-in">'+esc(S.intro)+"</p>":k=="tab"||k=="rel"?'<p class="ec-in"><span>Clé primaire soulignée, clé étrangère suivie de #.</span></p>'+rep()+(k=="tab"?descr(1):""):k=="sai"?donnees():it.a||k?base():csv()}
function deja(it){var m={base:"C'est une simulation : choisis les réglages ici. Aucun fichier n'est créé sur ton appareil.",fic:"C'est une simulation : choisis les réglages ici. Aucun fichier n'est créé sur ton appareil.",rel:"Les tables sont déjà créées pour toi, avec la bonne réponse.",sai:"Les tables et les relations sont déjà créées pour toi, avec la bonne réponse.",exp:"Les requêtes sont déjà enregistrées pour toi, avec la bonne réponse. Choisis les réglages : c'est une simulation, aucun fichier n'est créé."}[it.k0];return m?'<p class="ec-dim ec-dj">'+m+"</p>":""}
function etap(){var it=cur(),e=$(".ec-et");e.innerHTML=X.html(S,it,et(it));if(it.k0=="rel")X.lines(e,et(it))}
function etapBad(M,go){var it=cur(),v=et(it),f=M.filter(function(m){return m.t})[0];if(f&&go&&!M.some(function(m){return m.t==v.t})){v.t=f.t;etap()}M.forEach(function(m){if(m.t&&m.t!=v.t)return;var e=$('.ec-et [data-w="'+m.w+'"]');if(e)e.classList.add("bad")})}
var io;
/* telephone : quand l'enonce sort de l'ecran, il reste resume en haut ; un tap l'ouvre en entier */
function mini(t){var m=$(".ec-mini");m.hidden=true;m.classList.remove("open");m.innerHTML='<button type="button" data-mini>'+esc(t)+'</button><button type="button" class="ec-sj" data-suj>📄 Sujet</button>';if(io)io.disconnect();if(!window.IntersectionObserver)return;io=new IntersectionObserver(function(e){var x=e[e.length-1];m.hidden=big2()||x.isIntersecting||x.boundingClientRect.top>0||!$(".ec-q");if(m.hidden)m.classList.remove("open")},{rootMargin:"-90px 0px 0px 0px"});io.observe($(".ec-q"))}
function tbl(heads,rows,cls,ix){return '<div class="ec-sc"><table class="ec-t '+(cls||"")+'"><thead><tr>'+(ix?"<th>"+(ix.h?esc(ix.h):"")+"</th>":"")+heads.map(function(h){return "<th>"+esc(h)+"</th>"}).join("")+"</tr></thead><tbody>"+rows.map(function(r,i){return "<tr>"+(ix?"<th>"+esc(ix[i])+"</th>":"")+r.map(function(c){return c&&c.h!=null?'<td class="ch">'+c.h+"</td>":"<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+"</tbody></table></div>"}
function base(){return '<p class="ec-in">'+esc(S.intro)+' <span>Clé primaire soulignée, clé étrangère suivie de #.</span></p>'+S.tables.map(function(t){return '<div class="ec-tb"><p><b>'+t.n+'</b> ('+t.champs.map(function(c){var k=t.pk.indexOf(c[0])>=0,f=t.fk.indexOf(c[0])>=0;return (k?"<u>"+c[0]+"</u>":c[0])+(f?"#":"")}).join(", ")+') <small>'+esc(t.desc)+'.</small></p>'+tbl(t.champs.map(function(c){return c[0]}),S.data[t.n].map(function(r){return r.map(function(v){return esc(typeof v=="number"?A.show(v):v)})}))+'</div>'}).join("")}
function csv(){return '<p class="ec-in">Le fichier contient '+esc(S.csv.src)+'. Séparateur : point-virgule.</p><pre class="ec-csv">'+esc(X.csv(S,{h:1,s:";",p:"."}))+'</pre>'}
/* ----- grille Access ----- */
var OPS=[["G","Regroupement"],["S","Somme"],["M","Moyenne"],["N","Compte"],["X","Max"],["I","Min"],["W","Où"]];
function opt(v,l,s){return '<option value="'+esc(v)+'"'+(v===s?" selected":"")+'>'+esc(l)+"</option>"}
function grid(){var g=acc(cur().id),F=A.champsDe(S,g.tables),mj=g.type=="maj";
 function row(l,lab,h,j){return '<div class="ec-r" data-l="'+l+'"><span>'+lab+"</span>"+h+"</div>"}
 $(".ec-acc").innerHTML='<div class="ec-rib"><div class="ec-seg" role="group" aria-label="Type de requête"><button type="button" data-type="sel" aria-pressed="'+!mj+'">Sélection</button><button type="button" data-type="maj" aria-pressed="'+mj+'">Mise à jour</button></div>'+(mj?"":'<button type="button" class="ec-tot" data-tot aria-pressed="'+!!g.tot+'">Σ Totaux</button>')+'</div>'+
  '<p class="ec-step"><b>1</b> Quelles tables faut-il ?</p><div class="ec-tbs">'+S.tables.map(function(t){var on=g.tables.indexOf(t.n)>=0;return '<button type="button" data-tb="'+t.n+'" aria-pressed="'+on+'">'+(on?"✓ ":"＋ ")+t.n+"</button>"}).join("")+'</div>'+
  (g.tables.length?'<p class="ec-step"><b>2</b> Touche les champs utiles</p><div class="ec-fs">'+S.tables.filter(function(t){return g.tables.indexOf(t.n)>=0}).map(function(t){return "<div><small>"+t.n+"</small>"+t.champs.map(function(c){var u=g.cols.some(function(x){return x.f==t.n+"."+c[0]});return '<button type="button" class="f'+(u?" on":"")+'" data-f="'+t.n+"."+c[0]+'">'+(u?"✓ ":"")+c[0]+"</button>"}).join("")+"</div>"}).join("")+"</div>":"")+
  (g.cols.length?'<p class="ec-step"><b>3</b> Remplis la grille</p><div class="ec-g'+(mj?" mj":"")+(g.tot&&!mj?" tt":"")+'"><div class="ec-c ec-h" aria-hidden="true">'+["Champ","Table"].concat(mj?["Mise à jour"]:(g.tot?["Opération"]:[]).concat(["Tri","Afficher"]),["Critères","Ou"]).map(function(x){return "<span>"+x+" :</span>"}).join("")+'</div>'+
  g.cols.map(function(c,j){var id=' data-j="'+j+'"',sel='<select data-k="f"'+id+' aria-label="Champ"><option value="">'+(g.tables.length?"Choisir…":"Ajoute une table")+'</option>'+g.tables.map(function(t){return '<optgroup label="'+t+'">'+T(t).champs.map(function(x){return opt(t+"."+x[0],x[0],c.f)}).join("")+"</optgroup>"}).join("")+(g.tables.length?opt("*x","Expression…",c.f):"")+"</select>";
   if(c.f=="*x")sel+='<input data-k="x"'+id+' value="'+esc(c.x)+'" placeholder="Mois([ChampDate])" aria-label="Expression" autocapitalize="off" autocomplete="off" spellcheck="false">';
   var inp=function(k,ph){return '<input data-k="'+k+'"'+id+' value="'+esc(c[k]||"")+'" placeholder="'+ph+'" aria-label="'+(k=="crit"?"Critères":k=="ou"?"Ou":"Mise à jour")+'" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">'};
   return '<div class="ec-c'+(c.f?" full":"")+(big(c)?" lg":"")+(c.ou?" or":"")+'" data-c="'+j+'"><button type="button" class="ec-x" data-del="'+j+'" aria-label="Supprimer la colonne '+(j+1)+'">✕</button>'+row("f","Champ",'<div class="ec-fx">'+sel+"</div>"+'<small class="tn">'+(c.f&&c.f!="*x"?c.f.split(".")[0]:"")+'</small>')+row("t","Table",'<em>'+(c.f&&c.f!="*x"?c.f.split(".")[0]:"")+"</em>")+
    (mj?row("maj","Mise à jour",inp("maj","")):(g.tot?row("op","Opération",'<select data-k="op"'+id+' aria-label="Opération"'+(c.f?"":" disabled")+">"+OPS.map(function(o){return opt(o[0],o[1],c.op||"G")}).join("")+"</select>"):"")+row("tri","Tri",'<select data-k="tri"'+id+' aria-label="Tri">'+opt("","",c.tri)+opt("C","Croissant",c.tri)+opt("D","Décroissant",c.tri)+"</select>")+row("show","Afficher",'<input type="checkbox" data-k="show"'+id+' aria-label="Afficher"'+(c.f&&c.show&&!(g.tot&&c.op=="W")?" checked":"")+(g.tot&&c.op=="W"?" disabled":"")+">"))+
    row("crit","Critères",inp("crit",""))+row("ou","Ou",inp("ou",""))+'<button type="button" class="ec-or" data-or>＋ Ou</button></div>'}).join("")+'</div>':'')+(g.tables.length?'<button type="button" class="ec-add" data-add>＋ '+(g.cols.length?"Colonne vide ou expression":"Ajouter une colonne vide")+'</button>':'');}
function big(c){return ((c.crit||"").length>17||(c.ou||"").length>17||(c.maj||"").length>17||c.f=="*x")}
function put(f){var g=acc(cur().id),j=-1;g.cols.some(function(c,i){if(!c.f){j=i;return true}return false});if(j<0){g.cols.push(col());j=g.cols.length-1}g.cols[j].f=f;dirty();grid();var e=$('[data-c="'+j+'"]');if(e){e.classList.add("new");setTimeout(function(){e.classList.remove("new")},900)}}
function dirty(){var it=cur();delete st.res[it.id];save();["fb","out"].forEach(function(k){$(".ec-"+k).innerHTML=""});root.querySelectorAll(".bad").forEach(function(e){e.classList.remove("bad")});tabs()}
/* Access complete ce que l'eleve tape : guillemets, dieses, crochets */
function pretty(el){var g=acc(cur().id),c=g.cols[+el.dataset.j],k=el.dataset.k,v=el.value.trim();if(!v||!c||!c.f)return;var F=A.champsDe(S,g.tables);
 try{var r;if(k=="maj"||k=="x")r=A.parseExpr(v,F);else{var t=c.f=="*x"?A.parseExpr(c.x,F).t:F.filter(function(f){return f.k==c.f})[0].t;if(g.tot&&c.op=="N")t="N";r=A.parseCrit(v,t,F.map(function(f){return f.n}));if(r&&r.note&&!st.seen[r.note]){st.seen[r.note]=1;say("info",r.note)}}
  if(r&&r.s!=v){el.value=r.s;c[k]=r.s;save()}el.closest(".ec-c").classList.toggle("lg",big(c))}catch(e){if(!(e instanceof A.E)&&!e.m)throw e}}
/* ----- Pandas ----- */
var KEYS=['[',']','(',')','"','=','==','.','_',',','&','>','<',':','{','}'];
function pyBox(it){
 return (it.k?'<p class="ec-step">'+(it.k>1?"Les questions Pandas d'avant sont déjà faites":"La question d'avant est déjà faite")+' pour toi, avec la bonne réponse : « '+S.csv.df+' » existe.</p>':"")+
  '<div class="ec-py"><div class="ec-ph"><span>'+S.pyn+".py"+'</span></div><textarea rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Ton code Pandas" placeholder="Écris ton code ici">'+esc(st.py[it.id]||"")+'</textarea><div class="ec-keys" aria-label="Touches rapides">'+KEYS.map(function(k){return '<button type="button" tabindex="-1" data-key="'+esc(k)+'">'+esc(k)+"</button>"}).join("")+'</div></div><details class="ec-an"><summary>📎 L\'annexe Pandas (les méthodes données le jour du Bac)</summary>'+annexe()+"</details>"}
function area(){var t=$("textarea");function fit(){t.style.height="auto";t.style.height=Math.max(120,t.scrollHeight+2)+"px"}t.addEventListener("input",function(){st.py[cur().id]=t.value;dirty();fit()});fit()}
var AN=[["Création d'un DataFrame",['df = pd.DataFrame({"Col1": [valeurs], "Col2": [valeurs]})']],["Importation des données",['df = pd.read_excel("Fichier.xlsx", "Feuille")','df = pd.read_csv("Fichier.csv", sep="séparateur")']],["Manipulation",["df.shape","df.size","df.info()","df.columns",'res = df.rename(columns={"Ancien": "Nouveau"})',"res = df.drop([ligne1, ligne2])","res = df.drop(df.index[début:fin])",'res = df.drop(columns=["Col1", "Col2"])']],["Affichage",["print(df)",'df["Col"]','df[["Col1", "Col2"]]','df["Col"][début:fin]',"df.loc[ligne]","df.loc[début:fin]","df.loc[[ligne1, ligne2]]",'df.loc[ligne, "Col"]',"df.head(n)","df.tail(n)"]],
 ["Modification et ajout",['df.loc[ligne, "Col"] = valeur','df.loc[ligne] = [liste de valeurs]','df["Col"] = valeur ou formule']],["Nettoyage",["df.drop_duplicates()","df.dropna()","df.dropna(axis=1)"]],["Fonctions statistiques",["mean()  min()  max()  sum()  count()",'df.groupby(["Col1"])["Col2"].fonction()']],["Affichage selon une condition",['df[df["Col"] opérateur valeur]','df[(condition 1) opérateur logique (condition 2)]']],
 ["Tri",['res = df.sort_values(by=["Col1", "Col2"], ascending=[True, False])']],["Création d'un graphique",['df.plot.bar(x="ColX", y="ColY", title="Titre", color="couleur")','df.plot.line(x="ColX", y="ColY", title="Titre", color="couleur")',"plt.show()"]]];
function annexe(){return '<div class="ec-ann">'+AN.map(function(a){return "<div><b>"+a[0]+"</b>"+a[1].map(function(l){return "<code>"+esc(l)+"</code>"}).join("")+"</div>"}).join("")+'</div><p class="ec-dim">Les lignes import ne sont pas dans l\'annexe du Bac : apprends-les par cœur.</p>'}
function res(o){if(o.t=="df")return tbl(o.cols.map(function(c){return c.n}),o.ix.map(function(_,i){return o.cols.map(function(c){return esc(P.cells(c.v,c.d)[i])})}),"py",Object.assign(o.ix.slice(),{h:o.in||""}))+'<p class="ec-dim">'+o.ix.length+" ligne"+(o.ix.length>1?"s":"")+" × "+o.cols.length+" colonne"+(o.cols.length>1?"s":"")+"</p>";
 if(o.t=="s"){var v=P.cells(o.v,o.d);return tbl([o.n==null?"":o.n],v.map(function(x){return [esc(x)]}),"py",Object.assign(o.ix.slice(),{h:o.in||""}))}
 if(o.t=="plot")return svg(o);return "<pre>"+esc(P.txt(o))+"</pre>"}
function svg(o){var n=o.ys.length,W=Math.max(320,n*58+60),H=300,b=95,t=34,l=48,mx=Math.max.apply(0,o.ys.concat(0)),mn=Math.min.apply(0,o.ys.concat(0)),stp=Math.pow(10,Math.floor(Math.log(mx-mn||1)/Math.LN10));if((mx-mn)/stp<3)stp/=2;if((mx-mn)/stp>7)stp*=2;var w=(W-l-10)/n,h=H-b-t,y=function(v){return t+h-(v-mn)/((mx-mn)||1)*h},c=/^[a-z#0-9]+$/i.test(o.color)?o.color:"#1f77b4",g="";
 for(var v=Math.ceil(mn/stp)*stp;v<=mx+1e-9;v+=stp)g+='<line x1="'+l+'" x2="'+(W-8)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#eee"/><text x="'+(l-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+Math.round(v*100)/100+"</text>";
 var B=o.kind=="bar"?o.ys.map(function(v,i){return '<rect x="'+(l+w*i+w*.2)+'" y="'+y(Math.max(v,0))+'" width="'+w*.6+'" height="'+Math.abs(y(v)-y(0))+'" fill="'+c+'"/>'}).join(""):'<polyline fill="none" stroke="'+c+'" stroke-width="2.5" points="'+o.ys.map(function(v,i){return (l+w*(i+.5))+","+y(v)}).join(" ")+'"/>';
 return '<div class="ec-sc ec-plot"><svg viewBox="0 0 '+W+" "+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="Graphique : '+esc(o.title)+'"><text class="ti" x="'+W/2+'" y="20" text-anchor="middle">'+esc(o.title)+"</text>"+g+B+'<line x1="'+l+'" x2="'+(W-8)+'" y1="'+y(0)+'" y2="'+y(0)+'" stroke="#444"/>'+o.xs.map(function(x,i){var cx=l+w*(i+.5);return '<text x="'+cx+'" y="'+(t+h+14)+'" text-anchor="end" transform="rotate(-38 '+cx+" "+(t+h+14)+')">'+esc(String(x).slice(0,15))+"</text>"}).join("")+"</svg></div>"}
/* ----- actions ----- */
function say(k,m,l){$(".ec-fb").innerHTML='<div class="ec-say '+k+'">'+(l?"<b>"+l+"</b> ":"")+esc(m)+"</div>"}
function sheet(R,q){var D=A.show;if(R.maj)return '<p class="ec-dim">'+(R.n?"Access met à jour "+R.n+" ligne"+(R.n>1?"s":"")+". Voici la table "+R.tb+" après la requête :":"Aucune ligne n'est mise à jour. La table "+R.tb+" ne change pas :")+"</p>"+tbl(R.cols.map(function(c){return c.n}),R.rows.map(function(r,i){return r.map(function(v,j){var x=esc(D(v,R.cols[j].t));return R.ch[i+","+j]?{h:x}:x})}));
 return tbl(R.cols.map(function(c){return c.n}),R.rows.map(function(r){return r.map(function(v,j){return esc(D(v,R.cols[j].t))})}))+'<p class="ec-dim">'+(R.rows.length?R.rows.length+" ligne"+(R.rows.length>1?"s":""):"Aucune ligne : la requête ne trouve rien.")+"</p>"}
function runAcc(par){var g=acc(cur().id),p;root.querySelectorAll(".bad").forEach(function(e){e.classList.remove("bad")});
 try{p=A.prepare(S,g);if(p.pars.length&&!par){askPar(p.pars);return}wait=null;$(".ec-out").innerHTML='<b class="ec-ot">Résultat</b>'+sheet(A.run(S,g,A.db(S,0),par||{}),g)}
 catch(e){if(!e.m)throw e;wait=null;$(".ec-out").innerHTML="";say("ko",e.m,"Access ne peut pas exécuter :");if(e.col!=null)paint([{j:e.col,l:"crit"}])}}
function askPar(L){var ex=cur().q.params;$(".ec-out").innerHTML='<form class="ec-par"><b>Entrer une valeur de paramètre</b>'+L.map(function(p,i){return '<label>'+esc(p)+'<input name="p'+i+'" autocomplete="off" autocapitalize="off"></label>'}).join("")+(ex?"<small>Essaie avec "+esc(ex[0])+".</small>":"")+'<button class="btn btn-dark btn-sm">OK</button></form>';wait=L;var i=$(".ec-par input");i.focus({preventScroll:true});$(".ec-par").scrollIntoView({block:"nearest",behavior:"smooth"})}
function runPy(){var it=cur(),c=st.py[it.id]||"";if(!c.trim()){say("info","Écris d'abord ton code.");return}var I=P.run(S,it.k,c,0);
 $(".ec-out").innerHTML='<b class="ec-ot">Résultat</b>'+I.my.map(res).join("")+(I.err?"":I.my.length?(I.my.some(function(o){return o.bare})?'<p class="ec-dim">Dans un fichier .py, il faut print(…) pour voir le résultat.</p>':""):'<p class="ec-dim">Pas d\'erreur. Rien à afficher : il n\'y a pas de print(…).</p>');
 if(I.err){if(!I.my.length)$(".ec-out").innerHTML="";say("ko",I.err.m,"Ligne "+(I.err.l||1)+" :")}}
function nxt(){return !st.done&&st.cur<items().length-1?'<button type="button" class="btn btn-main btn-sm" data-q="'+(st.cur+1)+'">Suivante ›</button>':""}
function paint(M){M.forEach(function(m){if(m.j>=0){var c=$('[data-c="'+m.j+'"]'),r=c&&(m.l&&$('[data-l="'+m.l+'"]',c));(r||c)&&(r||c).classList.add("bad")}})}
function verify(){var it=cur(),r;if(it.k0){if(!filled(it)&&!st.done){say("info","Réponds d'abord à la question.");return}if(!filled(it)){say("ko","Tu n'as pas répondu à cette question.");return}
   r=X.check(S,it,et(it));st.res[it.id]={ok:r.ok,frac:r.frac};root.querySelectorAll(".bad").forEach(function(e){e.classList.remove("bad")});
   if(r.ok)$(".ec-fb").innerHTML='<div class="ec-say ok"><b>Bravo, c\'est juste !</b>'+nxt()+"</div>";
   else{var L=r.marks,Z=L.slice(0,6);$(".ec-fb").innerHTML='<div class="ec-say ko"><b>'+(L.length>1?"À corriger ("+L.length+") :":"Pas encore :")+"</b><ul>"+Z.map(function(m){return "<li>"+esc(m.m)+"</li>"}).join("")+(L.length>6?"<li>et "+(L.length-6)+" autre"+(L.length>7?"s":"")+" erreur"+(L.length>7?"s":"")+".</li>":"")+"</ul></div>";etapBad(L,1)}
   if(it.k0=="exp"&&!st.done)apercu()}
 else if(it.a){var g=acc(it.id);if(!filled(it)){if(st.done){say("ko","Tu n'as pas répondu à cette question.");return}}
   r=A.check(S,it.q,g);st.res[it.id]={ok:r.ok,frac:r.frac};
   if(!r.err&&!st.done){var p=A.prepare(S,g);if(!r.ok||!p.pars.length)$(".ec-out").innerHTML='<b class="ec-ot">Ton résultat</b>'+sheet(A.run(S,g,A.db(S,0),A.parOf(p,it.q.params||[""])));else $(".ec-out").innerHTML='<b class="ec-ot">Ton résultat avec '+esc(it.q.params[0])+'</b>'+sheet(A.run(S,g,A.db(S,0),A.parOf(p,it.q.params)))}
   root.querySelectorAll(".bad").forEach(function(e){e.classList.remove("bad")});
   if(r.ok)$(".ec-fb").innerHTML='<div class="ec-say ok"><b>Bravo, c\'est juste !</b> '+(r.notes||[]).map(esc).join(" ")+nxt()+"</div>";
   else{var ms=r.marks.filter(function(m,i,a){return m.m&&a.findIndex(function(x){return x.m==m.m})==i});$(".ec-fb").innerHTML='<div class="ec-say ko"><b>'+(r.err?"Access ne peut pas exécuter :":ms.length>1?"À corriger :":"Pas encore :")+"</b>"+(ms.length>1?"<ul>"+ms.map(function(m){return "<li>"+esc(m.m)+"</li>"}).join("")+"</ul>":" "+esc(ms[0].m))+"</div>";paint(r.err?r.marks.map(function(m){return {j:m.j,l:"crit"}}):r.marks)}}
 else{var c=st.py[it.id]||"";if(!c.trim()){if(st.done)say("ko","Tu n'as pas répondu à cette question.");else say("info","Écris d'abord ton code.");return}r=P.check(S,it.k,c);st.res[it.id]={ok:r.ok,frac:r.frac};runPy();if(r.ok)$(".ec-fb").innerHTML='<div class="ec-say ok"><b>Bravo, c\'est juste !</b>'+nxt()+'</div>';else say("ko",r.m,r.err?"Ligne "+(r.l||1)+" :":"Pas encore :")}
 if(st.mode=="tr"){var B=st.best||(st.best={}),o=B[it.id];if(!o||r.ok||mark(r,it.q.pts)>mark(o,it.q.pts))B[it.id]={ok:r.ok,frac:r.frac}}
 save();tabs()}
function apercu(){var v=et(cur());if(v.o!="R1"){$(".ec-out").innerHTML='<p class="ec-dim">Choisis d\'abord la requête demandée.</p>';return}$(".ec-out").innerHTML='<b class="ec-ot">Aperçu de « '+esc(v.n||"R1.txt")+' »</b><pre class="ec-csv">'+esc(X.csv(S,v))+"</pre>"}
function solE(it){var g=X.good(S,it),k=it.k0;
 if(k=="base"||k=="fic")return tbl(["Réglage","Réponse"],[["Nom du fichier",esc(g.n)+(k=="base"?".accdb":".py")],["Dossier",esc(g.d)]]);
 if(k=="exp")return tbl(["Réglage","Réponse"],[["Objet à exporter","Requête R1"],["Nom du fichier",g.n],["Séparateur de champs","Point-virgule ;"],["Noms des champs sur la première ligne","☑"],["Symbole décimal (Avancé)","Point ."],["Page de codes (Avancé)","Unicode (UTF-8)"]])+'<p class="ec-dim">Dans le vrai Access : clic droit sur R1, Exporter, Fichier texte, Délimité.</p>';
 if(k=="rel")return "<ul class=\"ec-why\">"+g.L.map(function(l){return "<li><b>"+l.a+" (1) — "+l.b+" (∞)</b>, intégrité référentielle cochée.</li>"}).join("")+"</ul>";
 return S.tables.map(function(t){return '<div class="ec-tb"><p><b>'+t.n+"</b></p>"+(k=="tab"?tbl(["Champ","Type","Taille","Format","Valide si"],g[t.n].map(function(x){return [(x.k?"🔑 ":"")+x.n,x.t,x.s,x.f,esc(x.v)]})):tbl(t.champs.map(function(c){return c[0]}),g[t.n].map(function(r){return r.map(esc)})))+"</div>"}).join("")}
function sol(){if(cur().k0){$(".ec-solu").innerHTML='<div class="ec-sl"><h3>Correction</h3>'+solE(cur())+"</div>";return}var it=cur(),q=it.q,h='<div class="ec-sl"><h3>Correction</h3>';if(it.a){var R=A.refQ(q),mj=R.type=="maj",L=["Champ","Table"].concat(mj?["Mise à jour"]:(R.tot?["Opération"]:[]).concat(["Tri","Afficher"]),["Critères"]);
   h+=tbl([""].concat(R.cols.map(function(_,i){return "Colonne "+(i+1)})),L.map(function(l){return ["<b>"+l+"</b>"].concat(R.cols.map(function(c){var a=c.f.split(".");return esc(l=="Champ"?a[1]:l=="Table"?a[0]:l=="Mise à jour"?c.maj:l=="Opération"?A.OPN[c.op]:l=="Tri"?{C:"Croissant",D:"Décroissant"}[c.tri]||"":l=="Afficher"?(c.show?"☑":"☐"):c.crit)}))}),"so")+
   '<ul class="ec-why">'+q.why.map(function(w){return "<li><b>« "+esc(w[0].replace(/[«»]\s?|\s?»/g,"").trim())+" »</b> → "+esc(w[1])+".</li>"}).join("")+"</ul>";var p=A.prepare(S,R);h+='<b class="ec-ot">Résultat attendu'+(q.params?" avec "+esc(q.params[0]):"")+"</b>"+sheet(A.run(S,R,A.db(S,0),A.parOf(p,q.params||[])))}
  else{h+='<pre class="ec-code">'+esc(q.py)+"</pre><p>"+esc(q.why)+"</p>";var I=P.run(S,it.k,q.py,0);if(I.my.length)h+='<b class="ec-ot">Résultat attendu</b>'+I.my.map(res).join("")}
  $(".ec-solu").innerHTML=h+"</div>"}
function finish(){if(!st||st.done)return;clearInterval(tick);items().forEach(function(it){var r;if(!filled(it))r={ok:false,frac:0};else if(it.k0)r=X.check(S,it,et(it));else if(it.a)r=A.check(S,it.q,acc(it.id));else r=P.check(S,it.k,st.py[it.id]);st.res[it.id]={ok:r.ok,frac:r.frac}});st.done=1;st.cur=0;sujet(0);save();report()}
function report(){clearInterval(tick);focus(true);var g=function(p,m){var h=items().map(function(it,i){if(it.p!=p)return "";var r=best(it),k=mark(r,it.q.pts);return '<li><button type="button" data-rev="'+i+'"><b>'+it.lb+'</b><span>'+esc(it.q.txt)+'</span><em class="'+(r.ok?"ok":k?"mi":"ko")+'">'+vir(k)+" / "+vir(it.q.pts)+"</em></button></li>"}).join("");return "<h3>"+m+"</h3><ul>"+h+"</ul>"};
 root.innerHTML='<div class="ec-rep"><p class="ec-note"><b>'+total()+'</b> / 20</p><p>Note calculée par l\'outil, à titre indicatif, avec un barème pris dans les sujets de 2026. '+(st.mode=="tr"?"Touche une question pour la reprendre.":"Touche une question pour voir ta réponse et la correction.")+'</p>'+grille(1)+livre()+g("A","Partie A : Access")+g("B","Partie B : Python et Pandas")+'<div class="ec-nav"><button type="button" class="btn btn-light" data-home>‹ Sujets</button>'+(st.mode=="tr"?'<button type="button" class="btn btn-light" data-re>Recommencer à zéro</button>':'<button type="button" class="btn btn-main" data-rev="0">Voir la correction</button>')+'</div></div>';top()}
function ask(){var V=items().map(function(x,i){return filled(x)?-1:i}).filter(function(i){return i>=0}),n=V.length,b=$(".ec-ask");b.hidden=false;b.innerHTML='<p>'+(n?"Il reste "+n+" question"+(n>1?"s":"")+" sans réponse. ":"")+'Rendre ta copie maintenant ?</p>'+(n?'<div class="ec-vd">'+V.map(function(i){return '<button type="button" data-q="'+i+'" aria-label="Aller à la question '+(i+1)+'">'+(i+1)+"</button>"}).join("")+"</div>":"")+'<button type="button" class="btn btn-main btn-sm" data-yes>Oui, rendre</button><button type="button" class="ec-lk" data-no>Continuer</button>';top()}
function click(e){var b=e.target.closest("button");if(!b||!root.contains(b))return;var d=b.dataset,g;
 if("go" in d)return start(+d.s,d.go);if("home" in d)return quit();if("rev" in d){st.cur=+d.rev;save();shell();top();return}
 if("bil" in d)return report();if("re" in d){if(!b.classList.contains("sure")){b.classList.add("sure");b.textContent="Tout effacer ? Touche encore";return}st=fresh("tr");save();shell();top();return}
 if("cmd" in d){var ca=document.querySelector(".ch-sb a");if(ca)ca.click();return}if("ok" in d){st.end=Date.now()+DUREE*6e4;return go()}if("suj" in d)return sujet(1);if("fer" in d)return sujet(0);
 if("et" in d){var it=cur(),w=X.act(S,it,et(it),d.et),y=d.et;if(w)dirty();else save();etap();var nb=$('.ec-et [data-et="'+y+'"]');if(nb)nb.focus({preventScroll:true});return}
 if("send" in d)return ask();if("yes" in d)return finish();if("no" in d){$(".ec-ask").hidden=true;return}
 if("q" in d){$(".ec-ask").hidden=true;st.cur=+d.q;save();tabs();ques();top();return}
 if("run" in d){cur().k0?apercu():cur().a?runAcc():runPy();see($(".ec-out"));return}if("check" in d){verify();see($(".ec-fb"));return}
 if("hint" in d){say("info",cur().q.indice,"Indice :");see($(".ec-fb"));return}if("sol" in d){var s=$(".ec-solu");if(s.innerHTML)s.innerHTML="";else{sol();see(s)}return}
 if("mini" in d){b.parentNode.classList.toggle("open");return}if("or" in d){var oc=b.closest(".ec-c");oc.classList.add("or");$('[data-k=ou]',oc).focus();return}
 if("key" in d){var t=$("textarea"),a=t.selectionStart,z=t.selectionEnd;t.value=t.value.slice(0,a)+d.key+t.value.slice(z);t.focus({preventScroll:true});t.selectionStart=t.selectionEnd=a+d.key.length;t.dispatchEvent(new Event("input"));return}
 if(!cur()||!cur().a)return;g=acc(cur().id);
 if("type" in d){g.type=d.type;dirty();grid()}else if("tot" in d){g.tot=g.tot?0:1;dirty();grid()}
 else if("tb" in d){var i=g.tables.indexOf(d.tb);if(i<0)g.tables.push(d.tb);else{g.tables.splice(i,1);g.cols=g.cols.filter(function(c){return c.f.split(".")[0]!=d.tb})}dirty();grid()}
 else if("f" in d)put(d.f);else if("add" in d){g.cols.push(col());save();grid()}
 else if("del" in d){g.cols.splice(+d.del,1);dirty();grid()}}
function change(e){var t=e.target,k=t.dataset&&t.dataset.k;if(S&&t.dataset&&"e" in t.dataset){if(e.type=="input"&&(t.tagName=="SELECT"||t.type=="checkbox"))return;var it=cur(),v=et(it),re=X.chg(S,it,v,t.dataset.e,t);if(e.type=="input"||t.tagName=="SELECT"||t.type=="checkbox")dirty();else save();if(re)etap();
  if(it.k0=="sai"&&e.type=="change")root.querySelectorAll(".ec-or2").forEach(function(p,i){var o=X.orphan(S,v,v.t,i);p.textContent=o;p.hidden=!o});return}if(!k||!S)return;var g=acc(cur().id),c=g.cols[+t.dataset.j];
 if(e.type=="input"){if(t.tagName=="INPUT"&&t.type!="checkbox"){c[k]=t.value;dirty()}return}
 if(t.type=="checkbox"){c.show=t.checked?1:0;dirty();return}
 if(t.tagName=="SELECT"){c[k]=t.value;if(k=="f"&&t.value!="*x")c.x="";if(k=="op"&&t.value=="W")c.show=0;if(k=="op"&&t.value!="W"&&!c.show)c.show=1;dirty();if(k=="f"||k=="op")grid();return}
 pretty(t)}
ECO.mount=function(el,data){root=el;DATA=JSON.parse(JSON.stringify(data).replace(/« /g,"«\u00a0").replace(/ »/g,"\u00a0»"));root.addEventListener("mousedown",function(e){if(e.target.closest("[data-key]"))e.preventDefault()});root.addEventListener("click",click);root.addEventListener("change",change);root.addEventListener("input",change);
 root.addEventListener("submit",function(e){e.preventDefault();if(!wait)return;var v={};wait.forEach(function(p,i){v[p]=e.target["p"+i].value});runAcc(v)});
 ["focusin","focusout"].forEach(function(n){root.addEventListener(n,function(e){if(/^(TEXTAREA|INPUT)$/.test(e.target.tagName)&&e.target.type!="checkbox")document.body.classList.toggle("tr-typing",n=="focusin")})});window.addEventListener("popstate",function(){if(S){sujet(0);home();top()}});window.addEventListener("resize",function(){if(S&&st&&$(".ec-rl"))X.lines($(".ec-et"),et(cur()))});document.addEventListener("keydown",function(e){if(e.key=="Escape"&&S&&$(".ec-sh"))sujet(0)});try{if(history.state&&history.state.eco)history.replaceState(null,"")}catch(e){}home()};
var el=document.getElementById("eco"),js=document.getElementById("eco-data");if(el&&js)ECO.mount(el,JSON.parse(js.textContent).sujets);
})();
