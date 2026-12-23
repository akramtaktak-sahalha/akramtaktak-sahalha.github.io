/* Sahalha – traducteur Algorithme <-> Python (conventions algorithmiques tunisiennes).
   Tout se passe dans le navigateur : aucun serveur, rien n'est envoyé. Chargé seulement à la demande.
   source -> arbre -> texte : TRAD.algo2py(src) / TRAD.py2algo(src) -> {out, err, tip, used, tdo} */
(function(root){"use strict";
var nz=function(s){return Array.from(s).map(function(c){return c.normalize("NFD")[0]||c}).join("").toLowerCase()};
function Err(m,l){this.m=m;this.l=l}
var FN={long:"len",convch:"str",ent:"int",abs:"abs",ord:"ord",chr:"chr",arrondi:"round"};
var NAMES={long:"Long",convch:"Convch",ent:"Ent",abs:"Abs",ord:"Ord",chr:"Chr",arrondi:"Arrondi",racinecarre:"RacineCarré",alea:"Aléa",valeur:"Valeur",pos:"Pos",estnum:"Estnum",sous_chaine:"Sous_chaine",effacer:"Effacer",majus:"Majus",carre:"Carré",puissance:"Puissance"};
var NARG={long:1,convch:1,ent:1,abs:1,ord:1,chr:1,arrondi:1,racinecarre:1,alea:2,valeur:1,pos:2,estnum:1,sous_chaine:3,effacer:3,majus:1,carre:1,puissance:2};
var PYK=/^(and|or|not|if|elif|else|while|for|in|def|return|match|case|import|from|break|continue|pass|global|True|False|None|try|except|class|with|as|is|lambda|del|raise|yield|assert|finally|nonlocal|async|await)$/;
var ALIAS={racine_carre:"racinecarre",racine:"racinecarre",racinecarree:"racinecarre",racine_carree:"racinecarre",souschaine:"sous_chaine",sous_chaines:"sous_chaine",est_num:"estnum",conv_ch:"convch",majuscule:"majus"};

/* ---------- découpage en mots ---------- */
/* guillemets de Word -> guillemets simples, sans toucher au texte entre guillemets */
function quotes(L,py){var o="",q=null,D=/[“”«»„]/,A=/[’‘´`]/,T=/[\p{L}]/u;
  for(var i=0;i<L.length;i++){var c=L[i],rest=L.slice(i+1);
    if(q){var dq=q=='"'||q=="D";
      if(c=="\\"&&i+1<L.length){if(!py&&/["']/.test(L[i+1])&&rest.slice(1).indexOf(L[i+1])<0){o+="\\\\";continue}o+=c+L[++i];continue}
      var end=q=='"'?c=='"'||(D.test(c)&&rest.indexOf('"')<0):q=="D"?c=='"'||/[”“»]/.test(c):c=="'"||(A.test(c)&&(q=="A"||rest.indexOf("'")<0));
      if(end&&!dq&&!py&&T.test(L[i+1]||"")&&/['’]/.test(rest)){o+="\\'";continue}
      if(end){o+=dq?'"':"'";q=null}else o+=dq&&c=='"'?'\\"':c;continue}
    if(py&&c=="#"){o+=L.slice(i);break}
    if(c=='"'){q='"';o+=c;continue}if(D.test(c)){q="D";o+='"';continue}
    if(c=="'"||A.test(c)){o+="'";if(py||!/(^|[^\p{L}])(jusqu\s*|[dl])$/iu.test(L.slice(0,i)))q=c=="'"?"'":"A";continue}
    o+=c.replace(/[−–—]/,"-").replace(/⟵|⬅/,"←")}
  return o}
/* « // » dans un algorithme : une remarque, ou la division écrite comme en Python ? */
function remark(L,i,first){if(first)return true;var a=L.slice(i+2),b=L.slice(0,i);if(/\S\s{2,}$/.test(b)||/^\s*(e|é|É)cri|^\s*lire/i.test(b)&&/\)\s*$/.test(b))return true;
  return!/^\s*(\d+(\.\d+)?|[\p{L}_][\p{L}\p{N}_]*\s*(\[[^\]]*\]|\([^)]*\))?|\(.*\))\s*([-+*\/)=<>≤≥≠,].*|(mod|div|et|ou|alors|faire)\b.*)?$/iu.test(a)}
function lex(src,py,err){
  src=src.normalize("NFC").replace(/\r/g,"").replace(/\t/g,"    ").replace(/\u00a0|\u202f/g," ").replace(/🡐/g,"←");
  if(py)src=src.replace(/^( *)("""|''')([\s\S]*?)\2 *$/gm,function(z,i,q,t){return t.split("\n").map(function(x){return i+"# "+x.trim()}).join("\n")});
  src=src.split("\n").map(function(L){return quotes(L,py)}).join("\n");
  var T=[],raw=src.split("\n");
  raw.forEach(function(L,li){
    var ln=li+1,N=nz(L),i=0,n=L.length,m,first=true;
    if(!py&&(m=/^\s*\d+\s*[\)\-°]\s*/.exec(L)))i=m[0].length;
    var push=function(t,v,k){T.push({t:t,v:v,n:t=="id"?nz(v):v,l:ln,c:i,f:first});first=false;i+=k};
    while(i<n){
      var r=L.slice(i),q=N.slice(i),c=L[i];
      if(c==" "){i++;continue}
      if(c=="#"||(!py&&r.startsWith("//")&&remark(L,i,first))){T.push({t:"com",v:r.replace(/^(#|\/\/)\s*/,""),l:ln,c:i,f:first});break}
      if(!py&&c=="{"&&!(T.length&&/^(∈|dans)$/.test(T[T.length-1].n))){var e=L.indexOf("}",i);if(e<0)e=n;T.push({t:"com",v:L.slice(i+1,e).trim(),l:ln,c:i,f:first});i=e+1;continue}
      if(!py&&(m=/^jusqu\s*'?\s*a(?![a-z0-9_])/.exec(q))){push("id","jusqua",m[0].length);continue}
      if(!py&&(m=/^fin[ _]*(si|pour|tant[ _]*que|tq|selon)(?![a-z0-9_])/.exec(q))){push("id","fin"+m[1].replace(/[ _]/g,"").replace(/^tq$/,"tantque"),m[0].length);continue}
      if(!py&&(m=/^tant[ _]*que(?![a-z0-9_])/.exec(q))){push("id","tantque",m[0].length);continue}
      if(!py&&(m=/^t\.?\s?d\.?\s?(n\.?\s?t|o\.?\s?g|o\.?\s?l|o)\.?(?![a-z0-9_])/.exec(q))&&first){push("id",/n/.test(m[1])?"tdnt":"tdo",m[0].length);continue}
      if(!py&&/^[dl]'(?=[a-z])/.test(q)&&!/^[dl]'[^']*'/.test(q)){i+=2;continue}
      if(m=/^[\p{L}_][\p{L}\p{N}_]*/u.exec(r)){push("id",m[0],m[0].length);continue}
      if(m=/^(\d+\.\d+|\d+)/.exec(r)){push("num",m[0],m[0].length);continue}
      if(c=='"'||c=="'"){var j=i+1,b="";while(j<n&&L[j]!=c){if(L[j]=="\\"&&j+1<n){b+=L[j]+L[j+1];j+=2}else b+=L[j++]}
        if(j>=n){err.push({l:ln,m:"il manque un guillemet à la fin du texte."});}
        if(c=="'")b=b.replace(/\\'/g,"'").replace(/\\?"/g,'\\"');push("str",b,j+1-i);continue}
      if(m=/^(<-|←|:=|<=|>=|!=|<>|==|\+=|-=|\*=|\/\/=|\/=|%=|\*\*|\/\/|\.\.|[≤≥≠=<>+\-*\/^×÷%()\[\],;:|@.{}?∈])/.exec(r)){
        var o={"≤":"<=","≥":">=","≠":"!=","<>":"!=","×":"*","÷":"/","^":py?"^":"**"}[m[0]]||m[0];push("op",o,m[0].length);continue}
      throw new Err(c=="…"?"remplace les « … » par ton code.":"caractère non reconnu : "+c,ln);
    }
    T.push({t:"nl",v:"",n:"",l:ln,c:n});
  });
  T.push({t:"eof",v:"",n:"",l:raw.length,c:0});
  /* une condition ou un calcul qui continue à la ligne suivante */
  if(!py)T=T.filter(function(t,i){if(t.t!="nl")return true;var a=T[i-1],b=T[i+1];if(!a||!b||a.t=="nl"||b.t=="nl"||b.t=="eof")return true;
    if(a.t=="id"&&/^(et|ou)$/.test(a.n)||a.t=="op"&&/^[+,]$/.test(a.v)||b.t=="id"&&/^(et|ou)$/.test(b.n)&&!/^(←|<-|=|:=|\[|:|,)$/.test((T[i+2]||{}).v)){b.f=false;return false}return true});
  return T}

/* ---------- expressions (mêmes priorités dans les deux langages) ---------- */
function Expr(T,py,cx){this.T=T;this.p=0;this.py=py;this.cx=cx;this.d=0}
var E=Expr.prototype;
E.pk=function(k){var p=this.p;k=k||0;for(;;){while(this.d&&(this.T[p].t=="nl"||this.T[p].t=="com"))p++;if(!k--)return this.T[p];p++}};
E.nx=function(){while(this.d&&(this.T[this.p].t=="nl"||this.T[this.p].t=="com"))this.p++;var t=this.T[this.p];if(t.t!="eof")this.p++;return t};
E.is=function(v){var t=this.pk();return t.t=="op"&&t.v==v};
E.kw=function(v){var t=this.pk();return t.t=="id"&&(this.py?t.v:t.n)==v};
E.eat=function(v){if(this.is(v)){this.nx();return true}return false};
E.need=function(v,m){if(!this.eat(v))throw new Err(m||("il manque « "+v+" »."),this.pk().l)};
var B=function(o,a,b){return{k:"bin",o:o,a:a,b:b}};
E.expr=function(){var a=this.and();while(this.kw(this.py?"or":"ou")){this.nx();a=B("or",a,this.and())}return a};
E.and=function(){var a=this.not();while(this.kw(this.py?"and":"et")){this.nx();a=B("and",a,this.not())}return a};
E.not=function(){if(this.kw(this.py?"not":"non")){this.nx();return{k:"un",o:"not",a:this.not()}}return this.cmp()};
E.set=function(x){var it=[],c={"[":"]","{":"}","(":")"}[this.pk().v],a;
  if(this.py&&this.kw("range")){this.nx();this.need("(");a=this.args();if(a.length>2)throw new Err("ce range n'est pas encore traduit.",this.pk().l);return{k:"in",x:x,s:[[a.length>1?a[0]:{k:"num",v:"0"},plus(a[a.length-1],-1)]]}}
  if(!c||(c==")"&&!this.py)){a=this.add();return{k:"cmp",o:["!="],x:[{k:"call",n:"pos",a:[x,a],b:1},{k:"un",o:"-",a:{k:"num",v:"1"}}]}}
  this.nx();this.d++;if(!this.is(c))do{a=this.add();if(!this.py&&this.eat("..")){it.push([a,this.add()])}else it.push([a])}while(this.eat(",")||(!this.py&&this.eat(";")));if(!this.is(c)){this.d--;throw new Err("il manque « "+c+" » à la fin de l'ensemble.",this.pk().l)}this.nx();this.d--;
  if(!it.length)throw new Err("l'ensemble est vide.",this.pk().l);return{k:"in",x:x,s:it}};
E.cmp=function(){var a=this.add();if(this.is("∈")||this.kw(this.py?"in":"dans")){this.nx();return this.set(a)}
  if(this.py&&this.kw("not")&&this.pk(1).v=="in"){this.nx();this.nx();return{k:"un",o:"not",a:{k:"par",e:this.set(a)}}}
  var xs=[a],os=[],C={"<":1,">":1,"<=":1,">=":1,"!=":1,"==":1};
  for(;;){var t=this.pk();if(t.t!="op")break;var o=t.v;
    if(!this.py&&o=="<-"){this.nx();os.push("<");this.cx.used.cmp=1;xs.push({k:"un",o:"-",a:this.mul()});continue}
    if(!this.py&&o=="="){o="=="}
    else if(!this.py&&o=="=="){this.cx.err.push({l:t.l,m:"en algorithme, on compare avec un seul = (le == c'est en Python)."})}
    else if(this.py&&o=="="&&this.cond){this.cx.err.push({l:t.l,m:"pour comparer en Python, il faut == (un seul = sert à affecter)."});o="=="}
    if(!C[o])break;this.nx();if(o=="=="||o=="!=")this.cx.used.cmp=1;os.push(o);xs.push(this.add())}
  return os.length?{k:"cmp",o:os,x:xs}:a};
E.add=function(){var a=this.mul();while(this.is("+")||this.is("-")){var o=this.nx().v;a=B(o,a,this.mul())}return a};
E.mul=function(){var a=this.una();for(;;){var t=this.pk(),o=null;if(t.t=="op"&&(t.v=="*"||t.v=="/"))o=t.v;
    else if(this.py&&t.t=="op"&&(t.v=="//"||t.v=="%"))o=t.v;
    else if(!this.py&&t.t=="id"&&(t.n=="div"||t.n=="mod"))o=t.n=="div"?"//":"%";
    else if(!this.py&&t.t=="op"&&(t.v=="%"||t.v=="//")){o=t.v;this.cx.err.push({l:t.l,m:"en algorithme, on écrit "+(o=="%"?"mod":"div")+" et pas "+o+"."})}
    if(!o)return a;if(o=="//"||o=="%")this.cx.used.divmod=1;this.nx();a=B(o,a,this.una())}};
E.una=function(){if(this.is("-")){this.nx();return{k:"un",o:"-",a:this.una()}}if(this.is("+")){this.nx();return this.una()}return this.pow()};
E.pow=function(){var a=this.post();if(this.is("**")){this.nx();return B("**",a,this.una())}return a};
E.args=function(){var a=[];this.d++;if(!this.is(")"))do{a.push(this.expr())}while(this.eat(","));if(!this.is(")")){this.d--;throw new Err("il manque une parenthèse fermante « ) » ou une virgule.",this.pk().l)}this.d--;this.p=this.T.indexOf(this.at(")"),this.p)+1;return a};
E.at=function(v){var p=this.p;while(this.T[p].t=="nl"||this.T[p].t=="com")p++;return this.T[p]};
E.close=function(v){if(!this.is(v)){this.d--;throw new Err(v==")"?"il manque une parenthèse fermante « ) ».":"il manque un crochet fermant « ] ».",this.pk().l)}this.nx();this.d--};
E.post=function(){var a=this.atom();
  for(;;){
    if(this.is("[")){this.nx();this.d++;var i=[],sl=null,x=null;
      if(this.py&&this.is(":")){this.nx();sl=[null,this.is("]")?null:this.expr()]}
      else{x=this.expr();if(this.py&&this.eat(":"))sl=[x,this.is("]")?null:this.expr()];else{i.push(x);while(this.eat(","))i.push(this.expr())}}
      this.close("]");
      if(sl){a={k:"slice",b:a,x:sl[0],y:sl[1]};continue}
      if(i.length==1&&i[0].k=="str")throw new Err("les enregistrements ne sont pas encore traduits.",this.pk().l);
      if(a.k=="idx")a={k:"idx",b:a.b,i:a.i.concat(i)};else a={k:"idx",b:a,i:i};this.cx.used[a.i.length>1?"mat":"idx"]=1;continue}
    if(this.is(".")){
      if(!this.py)throw new Err("les enregistrements (objet.champ) ne sont pas encore traduits.",this.pk().l);
      this.nx();var m=this.nx();this.need("(");var g=this.args();
      if(m.v=="find"&&g.length==1)a={k:"call",n:"pos",a:[g[0],a]};else if(m.v=="upper"&&!g.length)a={k:"call",n:"majus",a:[a]};
      else if((m.v=="isdecimal"||m.v=="isdigit"||m.v=="isnumeric")&&!g.length)a={k:"call",n:"estnum",a:[a]};
      else throw new Err("« ."+m.v+"() » n'est pas dans les conventions, ou n'est pas encore traduit.",m.l);continue}
    return a}};
E.atom=function(){var t=this.nx();
  if(t.t=="num")return{k:"num",v:t.v};if(t.t=="str")return{k:"str",v:t.v};
  if(t.t=="op"&&t.v=="("){this.d++;var e=this.expr();this.close(")");return{k:"par",e:e}}
  if(this.py&&t.t=="id"&&/^(math|random|np|numpy)$/.test(t.v)&&this.is(".")){this.nx();t=this.nx()}
  if(t.t=="id"){var n=this.py?t.v:t.n;
    if(n==(this.py?"True":"vrai"))return{k:"bool",v:true};if(n==(this.py?"False":"faux"))return{k:"bool",v:false};
    if(this.py&&(n=="true"||n=="false")&&!this.is("(")){this.cx.err.push({l:t.l,m:"en Python, on écrit "+(n=="true"?"True":"False")+" avec une majuscule."});return{k:"bool",v:n=="true"}}
    if(this.py?PYK.test(n):/^(si|alors|sinon|pour|tantque|faire|repeter|jusqua|et|ou|div|mod|finsi|finpour|fintantque|finselon|retourner)$/.test(n))throw new Err("« "+(n=="jusqua"?"Jusqu'à":t.v)+" » est mal placé, ou il manque une valeur avant.",t.l);
    if(this.py&&/^[frbu]$/i.test(n)&&this.pk().t=="str")throw new Err("les f-strings ne sont pas dans nos conventions : écris print(\"n =\", n).",t.l);
    if(this.is("(")&&!(!this.py&&this.pk(1).n=="pas"&&/^[=:]$/.test(this.pk(2).v))){this.nx();var a=this.args();return this.call(t,a)}
    return{k:"id",n:t.v,l:t.l}}
  throw new Err(t.t=="nl"||t.t=="eof"?"la ligne n'est pas terminée.":"« "+t.v+" » est mal placé.",t.l)};
E.call=function(t,a){var n=t.v,c=null,k;
  if(this.py){for(k in FN)if(FN[k]==n)c=k;if(n=="float")c="float";if(n=="sqrt")c="racinecarre";if(n=="randint")c="alea";
    if(n=="input")throw new Err("écris la lecture sur sa propre ligne, par exemple : n = int(input()).",t.l)}
  else{c=ALIAS[t.n]||t.n;if(!NARG[c])c=null;
    if(/^(fin_fichier|ouvrir|fermer|lire_ligne)$/.test(t.n))throw new Err("les fichiers ne sont pas encore traduits.",t.l)}
  if(c&&this.cx.mods&&this.cx.mods[nz(n)])c=null;
  if(c){if(NARG[c]&&a.length!=NARG[c]&&!(c=="arrondi"&&a.length==2))throw new Err((this.py?n:NAMES[c])+" attend "+NARG[c]+" valeur"+(NARG[c]>1?"s":"")+" entre parenthèses.",t.l);this.cx.used.predef=1;return{k:"call",n:c,a:a,b:1}}
  return{k:"call",n:n,a:a,u:1,l:t.l}};

/* ---------- lecture d'un algorithme ---------- */
var TY={entier:"Entier",entiers:"Entier",reel:"Réel",reels:"Réel",chaine:"Chaîne",chaines:"Chaîne",caractere:"Caractère",caracteres:"Caractère",booleen:"Booléen",booleens:"Booléen"};
function parseAlgo(src,cx){
  var T=lex(src,false,cx.err),lines=[],cur=[];T.forEach(function(t){if(t.t=="nl"||t.t=="eof"){lines.push(cur);cur=[]}else if(t.t!="com")cur.push(t)});
  var decl={},types={},consts=[],drop={},hasMod={};
  function type(tk){var i=0,s=tk.map(function(t){return t.n}).join(" "),el;if(!tk.length)return null;
    if(tk[0].n=="tableau"){var j=1,d=[[]],e=null;
      for(;j<tk.length;j++){var x=tk[j];if(TY[x.n]){e=TY[x.n];break}if(/^(de|d|et|a|dimensions?|cases?|elements?)$/.test(x.n))continue;
        if(x.v==".."){d[d.length-1]=[];continue}if(/^(lignes?|colonnes?|x)$/.test(x.n)||/^[*,\[\]]$/.test(x.v)){d.push([]);continue}d[d.length-1].push(x)}
      var dm=d.filter(function(q){return q.length}).slice(0,2).map(function(q){if(q.length==1)return q[0].t=="num"?{k:"num",v:q[0].v}:q[0].t=="id"?{k:"id",n:q[0].v}:null;
        try{var X=new Expr(q.concat([{t:"nl",v:"",n:"",l:q[0].l},{t:"eof",v:"",n:"",l:q[0].l}]),false,{err:[],tip:[],used:{}}),r=X.expr();return X.pk().t=="nl"?unp(r):null}catch(z){return null}}).filter(Boolean);
      return{tab:e||"Entier",dim:dm}}
    if(TY[tk[0].n]&&(tk.length==1||/^chaine de caracteres$/.test(s)))return TY[tk[0].n];
    if(tk.length==1&&tk[0].t=="id"&&(types[tk[0].n]||/^(tab|mat|tableau|matrice)\d*$/.test(tk[0].n)))return types[tk[0].n]||{tab:null,dim:[]};
    return null}
  lines.forEach(function(L){if(!L.length)return;if(L[0].n=="fonction"||L[0].n=="procedure")hasMod[(L[1]||{}).n]=1;
    if(L.some(function(t){return t.n=="enregistrement"}))throw new Err("les enregistrements ne sont pas encore traduits.",L[0].l);
    if(L.length>3&&L[0].t=="id"&&/^[=:]$/.test(L[1].v)&&L[2].n=="tableau"){types[L[0].n]=type(L.slice(2));if(L[1].v=="=")drop[L[0].l]=1}});
  var loc={},sec=null,alt={},where={},tdnt=[];
  lines.forEach(function(L){if(L.length>3&&L[0].t=="id"&&L[1].v=="="&&L[2].n=="tableau")tdnt.push([L[0].v,(src.split("\n")[L[0].l-1]||"").replace(/^[^=]*=\s*/,"").trim()])});
  lines.forEach(function(L){if(!L.length||drop[L[0].l])return;var f=L[0];
    if(f.n=="fonction"||f.n=="procedure"||f.n=="debut")sec=null;
    if(/^(objets?|tdnt|algorithme)$/.test(f.n)||f.n=="tdo"&&L.length==1||/^(types?|nature)$/.test(f.n)&&(L.length==1||L[1].v=="/")){if(f.n!="objet"&&f.n!="objets")sec=null;drop[f.l]=1;return}
    if(f.n=="tdo"){var nm=L.slice(1).filter(function(t){return hasMod[t.n]})[0];sec=nm?nm.n:null;if(nm||!L.some(function(t){return t.v==":"})){drop[f.l]=1;return}L=L.slice(L[1].v==":"?2:1)}
    if(L.length>1&&L.length<5&&L[0].t=="id"&&/^(fonction|procedure|module)$/.test(L[L.length-1].n)&&!/^(fonction|procedure)$/.test(L[0].n)){drop[f.l]=1;return}
    if(f.n=="const"||f.n=="constante"){L=L.slice(1)}
    if(L.length>2&&L[0].t=="id"&&/^(constante|const)$/.test((L[2]||{}).n)){var c=L.slice(3).filter(function(t){return t.v!="="&&t.v!=":"&&t.n!=L[0].n});if(c.length==1){consts.push([L[0].v,{k:c[0].t=="str"?"str":"num",v:c[0].v}]);drop[f.l]=1;return}}
    if(/^const/.test(f.n)&&L.length==3&&L[1].v=="="){consts.push([L[0].v,{k:L[2].t=="str"?"str":"num",v:L[2].v}]);drop[f.l]=1;return}
    var i=0,ns=[];while(L[i]&&L[i].t=="id"){ns.push(L[i]);i++;if(L[i]&&L[i].v==","){i++;continue}break}
    if(!ns.length||!L[i])return;var sp=L[i].v==":"||L[i].v=="|";if(!sp&&(/^(retourner|sinon|alors|faire|repeter|lire|ecrire)$/.test(f.n)||L[i].t!="id"))return;var y=type(L.slice(sp?i+1:i));if(!y)return;
    var al=L[sp?i+1:i],as=al&&types[al.n]&&!TY[al.n]&&al.n!="tableau"?al.v:null;
    ns.forEach(function(t){where[(sec||"")+"|"+t.v]={l:f.l,as:as};if(sec){(loc[sec]=loc[sec]||{})[t.v]=y;return}var o=decl[t.v];
      if(o&&(o.tab!==undefined)!=(y.tab!==undefined))alt[t.v]=o.tab!==undefined?{a:o,s:y}:{a:y,s:o};
      else if(o&&JSON.stringify(o)!=JSON.stringify(y))cx.tip.push({m:"« "+t.v+" » est déclaré deux fois avec deux types : j'ai gardé le dernier."});decl[t.v]=y});drop[f.l]=1});
  T=T.filter(function(t){return!drop[t.l]||t.t=="nl"||t.t=="eof"});cx.mods=hasMod;
  var P=new Expr(T,false,cx),open=[],mods=[],main=[],lit=src.split("\n");
  var LBL={finsi:"Fin Si",finpour:"Fin Pour",fintantque:"Fin Tant que",finselon:"Fin Selon",jusqua:"Jusqu'à",fin:"Fin"},OP={finsi:"Si",finpour:"Pour",fintantque:"Tant que",finselon:"Selon",jusqua:"Répéter",fin:"Début"};
  function skipLine(){while(P.pk().t!="nl"&&P.pk().t!="eof")P.nx()}
  function isFin(){var t=P.pk(),u=P.T[P.p+1];return t.t=="id"&&t.n=="fin"&&(!u||u.t=="nl"||u.t=="eof"||u.t=="com"||u.v=="."||u.t=="id"&&/^(nl|eof)$/.test((P.T[P.p+2]||{}).t))}
  function closer(){var t=P.pk();if(t.t!="id")return null;if(LBL[t.n]&&t.n!="fin")return t.n;return isFin()?"fin":null}
  function body(end,line,stop){open.push(end);var o=[];
    for(;;){var t=P.pk();
      if(t.t=="nl"){P.nx();continue}
      if(t.t=="eof"){if(end!="*")cx.err.push({l:line,m:"il manque « "+LBL[end]+" » pour fermer ce « "+OP[end]+" »."});break}
      if(stop&&stop())break;
      var c=closer();
      if(c){if(c==end){P.nx();break}
        if(c=="fin"&&end!="*"&&open.indexOf("fin")<0){cx.err.push({l:line,m:"il manque « "+LBL[end]+" » pour fermer ce « "+OP[end]+" »."});break}
        if(end=="*"){P.nx();if(c=="fin")skipLine();if(c!="fin"){cx.err.push({l:t.l,m:"« "+LBL[c]+" » sans « "+OP[c]+" » avant."});skipLine()}continue}
        if(open.indexOf(c)>=0){cx.err.push({l:t.l,m:"avant « "+LBL[c]+" », il faut fermer « "+OP[end]+" » (ligne "+line+") avec « "+LBL[end]+" »."});break}
        cx.err.push({l:t.l,m:"« "+LBL[c]+" » ne correspond à rien ici."});P.nx();if(c=="jusqua")skipLine();continue}
      if(end!="*"&&(t.n=="fonction"||t.n=="procedure")&&t.f){cx.err.push({l:line,m:"il manque « "+LBL[end]+" » avant « "+t.v+" »."});break}
      if(end=="*"&&t.n=="debut"&&!/^(←|<-|=|:=)$/.test(P.T[P.p+1].v)){P.nx();if(P.pk().t=="id"&&/^(nl|eof|com)$/.test(P.pk(1).t))P.nx();continue}
      if(end=="*"&&(t.n=="fonction"||t.n=="procedure")){mod();continue}
      var s=stmt();if(s)o.push(s)}
    open.pop();return o}
  function guard(f){var l=P.pk().l;try{return f()}catch(e){if(!(e instanceof Err))throw e;cx.err.push({l:e.l||l,m:e.m});P.d=0;while(P.pk().t!="nl"&&P.pk().t!="eof")P.nx();return{k:"bad",t:(lit[l-1]||"").trim(),l:l}}}
  function want(w,name,l){if(P.kw(w)){P.nx();return}if(P.pk().t!="nl"&&P.pk().t!="eof"){throw new Err("« "+P.pk().v+" » : je ne comprends pas cette partie. Il manque peut-être « "+name+" ».",l)}cx.err.push({l:l,m:"il manque « "+name+" » à la fin."})}
  function head(f,w,name,l){try{var e=f();want(w,name,l);return e}catch(x){if(!(x instanceof Err))throw x;cx.err.push({l:x.l||l,m:x.m});P.d=0;while(P.pk().t!="nl"&&P.pk().t!="eof"&&!P.kw(w))P.nx();if(P.kw(w))P.nx();return{k:"id",n:"___"}}}
  function mod(){var t=P.nx(),l=t.l,fn=t.n=="fonction",m={fn:fn,n:"",ps:[],l:l,body:[]};cx.used.sp=1;
    try{var nm=P.nx();if(nm.t!="id")throw new Err("il manque le nom après « "+t.v+" ».",l);m.n=nm.v;
      if(P.is("(")){P.nx();P.d++;var g=[],by=false;
        while(!P.is(")")){if(P.eat("@")){by=true}if(P.kw("var")&&P.pk(1).t=="id"){P.nx();by=true}var x=P.nx();if(x.t!="id")throw new Err("les paramètres s'écrivent (nom : type, nom : type).",l);g.push({n:x.v,by:by});
          if(P.eat(":")){var ty=[];while(!P.is(",")&&!P.is(";")&&!P.is(")")){if(P.pk().t=="eof")throw new Err("il manque une parenthèse fermante « ) ».",l);ty.push(P.nx())}var y=type(ty)||(ty.length&&ty[0].v!="?"?{tab:null,dim:[],o:1}:null);g.forEach(function(q){q.t=y;m.ps.push(q)});g=[];by=false}
          else by=false;if(!P.eat(","))P.eat(";");if(P.pk().t=="eof")throw new Err("il manque une parenthèse fermante « ) ».",l)}
        g.forEach(function(q){m.ps.push(q);cx.tip.push({l:l,m:"écris le type de « "+q.n+" » : ("+q.n+" : entier)."})});P.close(")")}
      if(P.eat(":")){var r=[];while(P.pk().t!="nl"&&P.pk().t!="eof")r.push(P.nx());m.r=type(r)}
      if(fn&&!m.r)cx.tip.push({l:l,m:"une fonction se termine par le type du résultat, par exemple « : entier »."});
      if(m.ps.some(function(q){return q.by}))cx.used.by=1
    }catch(e){if(!(e instanceof Err))throw e;cx.err.push({l:e.l||l,m:e.m});P.d=0;skipLine()}
    while(P.pk().t=="nl"||P.pk().t=="com")P.nx();
    if(P.kw("debut"))P.nx();else cx.err.push({l:l,m:"il manque « Début » après l'entête."});
    m.body=body("fin",l);mods.push(m)}
  function lval(){var e=P.post();if(e.k=="id"||(e.k=="idx"&&e.b.k=="id"))return e;throw new Err("ici, il faut le nom d'une variable.",P.pk().l)}
  function end(){var t=P.pk();if(t.t=="nl"||t.t=="eof"||t.t=="com")return;if(t.v==";"||t.v=="."){P.nx();return}if(t.t=="id"&&(closer()||/^(sinon|ecrire|lire|si|pour|repeter|retourner|ecrire_nl)$/.test(t.n)))return;throw new Err("« "+t.v+" » : je ne comprends pas la fin de cette ligne.",t.l)}
  function stmt(){return guard(function(){var t=P.pk(),l=t.l,u=P.T[P.p+1]||{},as=u.t=="op"&&/^(←|<-|:=|\[)$/.test(u.v)||(u.t=="op"&&u.v=="="&&t.t=="id");
    if(t.t=="com"){P.nx();return{k:"com",t:t.v}}
    if(t.t!="id")throw new Err("cette ligne ne commence pas par une instruction.",l);
    if(!as)switch(t.n){
      case"si":{P.nx();cx.used.si=1;var c=[],e=null,nd=function(){return P.kw("sinon")};
        c.push([head(function(){return P.expr()},"alors","Alors",l),null]);
        for(;;){var b=body("finsi",l,nd);c[c.length-1][1]=b;if(P.kw("sinon")){var k=P.nx();if(P.kw("si")&&P.pk().l==k.l){P.nx();c.push([head(function(){return P.expr()},"alors","Alors",k.l),null]);continue}
            P.eat(":");e=body("finsi",l)}break}
        return{k:"if",c:c,e:e,l:l}}
      case"tantque":P.nx();cx.used.tq=1;return{k:"while",c:head(function(){return P.expr()},"faire","Faire",l),b:body("fintantque",l),l:l};
      case"repeter":{P.nx();cx.used.rep=1;var n0=cx.err.length,rb=body("jusqua",l);var last=P.T[P.p-1];if(last.n!="jusqua")return{k:"rep",b:rb,c:{k:"id",n:"___"},l:l};if(/^(nl|eof|com)$/.test(P.pk().t)){cx.err.push({l:last.l,m:"il manque la condition après « Jusqu'à »."});return{k:"rep",b:rb,c:{k:"id",n:"___"},l:l}}var rc=P.expr();end();return{k:"rep",b:rb,c:rc,l:l}}
      case"pour":{P.nx();cx.used.pour=1;var o={k:"for",l:l};
        head(function(){var v=P.nx();if(v.t!="id")throw new Err("il manque le compteur : Pour i de 1 à n Faire.",l);o.v=v.v;if(P.eat("←")||P.eat("<-")){}else if(!P.kw("de"))throw new Err("écris : Pour "+v.v+" de début à fin Faire.",l);else P.nx();
          o.a=P.expr();if(!P.kw("a")&&!P.kw("jusqua"))throw new Err("il manque « à » : Pour "+v.v+" de début à fin Faire.",l);P.nx();o.z=P.expr();P.eat(",");
          var br=P.is("(")||P.is("[");if(br||P.kw("pas")){if(br)P.nx();if(!P.kw("pas"))throw new Err("après la valeur finale, seul (Pas = …) est possible.",l);P.nx();P.eat("=")||P.eat(":");if(P.kw("de"))P.nx();o.s=P.expr();if(br&&!P.eat(")")&&!P.eat("]"))throw new Err("il manque « ) » après le pas.",l)}return o},"faire","Faire",l);
        o.b=body("finpour",l);if(!o.z){o.v=o.v||"i";o.a=o.a||{k:"id",n:"___"};o.z={k:"id",n:"___"}}return o}
      case"selon":{P.nx();cx.used.selon=1;var s={k:"sel",e:P.expr(),c:[],l:l};if(P.kw("faire"))P.nx();P.eat(":");
        var lab=function(){var p=P.p,d=0,q=P.T[p];if(!q||!(q.f))return false;for(;;p++){q=P.T[p];if(q.t=="nl"||q.t=="eof")return false;if(q.v=="("||q.v=="[")d++;if(q.v==")"||q.v=="]")d--;if(q.t=="op"&&q.v==":"&&!d)return true}},stp=function(){return P.kw("sinon")||lab()};
        while(P.pk().t=="nl"||P.pk().t=="com")P.nx();
        var closed=false;while(lab()){var vs=[];
          if(P.pk().t=="id"&&P.pk(1).n=="si"){P.nx();P.nx();var gc=unp(P.expr());P.need(":");var bg=body("finselon",l,stp),rg=gc.k=="cmp"&&gc.o.join()=="<=,<="&&gc.x[1].k=="id"&&gc.x[1].n==unp(s.e).n;s.c.push(rg?{v:[[gc.x[0],gc.x[2]]],b:bg}:{v:[],g:gc,b:bg});if(P.T[P.p-1].n=="finselon"){closed=true;break}continue}
          do{var a=P.not();if(P.eat("..")){vs.push([a,P.not()])}else vs.push([a])}while(P.eat(",")||(P.kw("ou")&&P.nx()));P.need(":");var bb=body("finselon",l,stp);s.c.push({v:vs,b:bb});if(P.T[P.p-1].n=="finselon"){closed=true;break}}
        if(!s.c.length)throw new Err("après Selon, écris les cas : valeur : traitement.",l);
        if(!closed&&P.kw("sinon")){P.nx();P.eat(":");s.d=body("finselon",l)}return s}
      case"ecrire":case"ecrire_nl":case"ecrirenl":P.nx();if(!P.is("("))throw new Err("il manque la parenthèse : Écrire(\"message\", variable).",l);P.nx();{var w={k:"write",a:P.args(),nl:/nl$/.test(t.n),l:l};cx.used.es=1;end();return w}
      case"lire":P.nx();if(!P.is("("))throw new Err("il manque la parenthèse : Lire(n).",l);P.nx();P.d++;{var v=[lval()];while(P.eat(","))v.push(lval());P.close(")");cx.used.es=1;end();return{k:"read",v:v,l:l}}
      case"retourner":P.nx();{var re=P.expr();end();return{k:"ret",e:[re],l:l}}
      case"appel":if(u.v==":"){P.nx();P.nx();return stmt()}break;
      case"ouvrir":case"fermer":case"lire_ligne":throw new Err("les fichiers ne sont pas encore traduits.",l);
      case"sinon":throw new Err("« Sinon » sans « Si » avant.",l);
      case"alors":case"faire":throw new Err("« "+t.v+" » s'écrit à la fin de la ligne du Si, du Pour ou du Tant que.",l);
      case"print":case"input":case"if":case"elif":case"else":case"for":case"while":case"def":case"return":throw new Err("« "+t.v+" » c'est du Python. Clique sur « Inverser » pour traduire du Python.",l);
      case"effacer":if(u.v=="("){var ef=P.expr();end();if(ef.a[0].k!="id")throw new Err("Effacer commence par le nom de la chaîne.",l);return{k:"asg",t:ef.a[0],e:ef,l:l}}
    }
    var x=P.post(),o2=P.pk();
    if(o2.t=="op"&&/^(←|<-|:=|=)$/.test(o2.v)){if(x.k!="id"&&!(x.k=="idx"&&x.b.k=="id"))throw new Err("à gauche de ←, il faut une variable.",l);
      if(o2.v=="="||o2.v==":=")cx.err.push({l:l,m:"pour affecter, on écrit « ← » et pas « "+o2.v+" »."});P.nx();cx.used.asg=1;var ee=P.expr();end();return{k:"asg",t:x,e:ee,l:l}}
    if(x.k=="call"&&x.u){end();return{k:"call",n:x.n,a:x.a,l:l}}
    if(x.k=="id"&&(o2.t=="nl"||o2.t=="eof"))throw new Err("« "+x.n+" » tout seul n'est pas une instruction : écris une affectation (←), Lire(…) ou Écrire(…).",l);
    throw new Err("je ne reconnais pas cette instruction.",l)})}
  main=body("*",1);return{mods:mods,main:main,decl:decl,consts:consts,loc:loc,alt:alt,where:where,tdnt:tdnt}}

/* ---------- lecture d'un programme Python ---------- */
function parsePy(src,cx){
  var T=lex(src,true,cx.err),L=[],cur=[],d=0,txt=src.replace(/\t/g,"    ").split("\n");
  T.forEach(function(t){if(t.t=="op"&&/[(\[]/.test(t.v))d++;if(t.t=="op"&&/[)\]]/.test(t.v))d=Math.max(0,d-1);
    if(t.t=="eof"||(t.t=="nl"&&!d)){if(cur.length)L.push({i:cur[0].c,l:cur[0].l,t:cur});cur=[]}else if(t.t!="nl")cur.push(t)});
  if(d&&cur.length)L.push({i:cur[0].c,l:cur[0].l,t:cur});
  cx.mods={};L.forEach(function(x){if(x.t[0].v=="def"&&x.t[1])cx.mods[nz(x.t[1].v)]=1});
  var p=0,mods=[],arrs={},P;
  function start(x){P=new Expr(x.t.concat([{t:"nl",v:"",l:x.l},{t:"eof",v:"",l:x.l}]),true,cx)}
  function fin(){var t=P.pk();if(t.t=="com"||t.t=="nl"||t.t=="eof")return;if(t.v==";")return;throw new Err("« "+t.v+" » : je ne comprends pas la fin de cette ligne.",t.l)}
  function sub(x,name){var t=P.pk();
    if(!P.eat(":")){if(t.t=="nl"||t.t=="com")cx.err.push({l:x.l,m:"il manque « : » à la fin de la ligne."});else throw new Err("« "+t.v+" » : je ne comprends pas cette partie, ou il manque « : ».",x.l)}
    t=P.pk();if(t.t!="nl"&&t.t!="com"&&t.t!="eof"){var r=P.T.slice(P.p,-2);var s=simple({i:x.i,l:x.l,t:r});return s?[s]:[]}
    while(p<L.length&&L[p].t[0].t=="com"&&L[p].i<=x.i&&L[p+1]&&L[p+1].i>x.i)p++;
    if(p>=L.length||L[p].i<=x.i){cx.err.push({l:x.l,m:"les lignes sous « "+name+" » doivent être décalées vers la droite (4 espaces)."});return[]}
    return block(L[p].i)}
  function cond(){P.cond=1;var e=P.expr();P.cond=0;return e}
  function simple(x){var l=x.l,sv=P;try{start(x);return st(x)}catch(e){if(!(e instanceof Err))throw e;cx.err.push({l:e.l||l,m:e.m});return{k:"bad",t:(txt[l-1]||"").trim(),l:l}}finally{P=sv}}
  function read(x,tg){/* n = int(input("…")) */
    var t=P.T.slice(P.p),i=0,ty=null;if(t[0].v=="eval"&&t[1].v=="(")throw new Err("remplace eval par int ou float.",x.l);
    if((t[0].v=="int"||t[0].v=="float"||t[0].v=="str")&&t[1].v=="("&&t[2].v=="input"){ty=t[0].v;i=2}
    if(t[i].v!="input"||t[i+1].v!="("){if(t[0].v=="int"&&t[2]&&t[2].v=="input")throw new Err("écris input() avec des parenthèses.",x.l);return null}
    P.p+=i+2;var a=P.args();if(ty&&!P.eat(")"))throw new Err("il manque une parenthèse fermante « ) ».",x.l);fin();cx.used.es=1;
    return{k:"read",v:[tg],ty:ty=="int"?"Entier":ty=="float"?"Réel":"Chaîne",m:a[0]||null,l:x.l}}
  function arr(x,tg){/* T = array([int()] * 20) */
    var q=P.T.slice(P.p),s=q.filter(function(t){return t.t!="nl"&&t.t!="eof"&&t.t!="com"}).map(function(t){return t.t=="str"?'"'+t.v+'"':t.v}).join(""),m;
    s=s.replace(/^(np|numpy)\./,"");if(!/^array\(/.test(s))return false;if(tg.k!="id")throw new Err("je ne reconnais pas cette déclaration de tableau.",x.l);
    var E2=function(z){if(/^\d+$/.test(z))return{k:"num",v:z};if(/^[^\d\W]\w*$/.test(z))return{k:"id",n:z};var X=new Expr(lex(z,true,[]),true,{err:[],tip:[],used:{}});return unp(X.expr())},el=function(v){return/^(int|int\(\)|-?\d+)$/.test(v)?"Entier":/^(float|float\(\)|-?\d+\.\d+)$/.test(v)?"Réel":/^(str|str\(\)|"[^"]*")$/.test(v)?"Chaîne":/^(bool|bool\(\)|True|False)$/.test(v)?"Booléen":null};
    if((m=/^array\(\[\[([^\]]*)\]\*(\w+|\([\w+*\/-]+\))\]\*(\w+|\([\w+*\/-]+\))(,dtype=.*)?\)$/.exec(s))&&el(m[1])){arrs[tg.n]={tab:el(m[1]),dim:[E2(m[3]),E2(m[2])]};cx.used.mat=1;return true}
    if((m=/^array\(\[([^\]]*)\]\*(\w+|\([\w+*\/-]+\))(,dtype=.*)?\)$/.exec(s))&&el(m[1])){arrs[tg.n]={tab:el(m[1]),dim:[E2(m[2])]};cx.used.idx=1;if(/^-?[1-9]/.test(m[1]))cx.tip.push({l:x.l,m:"en algorithme, déclarer un tableau ne remplit pas ses cases. Ajoute une boucle Pour si la valeur "+m[1]+" est utile."});return true}
    if(/^array\(\[[^\[\]]+\]\)$/.test(s)){var X=new Expr(P.T,true,cx);X.p=P.p;while(X.T[X.p].v!="[")X.p++;X.p++;X.d=1;var vs=[];do vs.push(X.expr());while(X.eat(","));
      var kd=vs[0].k=="str"?"Chaîne":vs[0].k=="bool"?"Booléen":vs.some(function(v){return/\./.test((v.a||v).v||"")})?"Réel":"Entier";arrs[tg.n]={tab:kd,dim:[{k:"num",v:String(vs.length)}]};cx.used.idx=1;
      return{k:"seq",b:vs.map(function(v,i){return{k:"asg",t:{k:"idx",b:tg,i:[{k:"num",v:String(i)}]},e:v,l:x.l}})}}
    throw new Err("je ne reconnais pas cette déclaration de tableau. Exemple : T = array([int()] * 20).",x.l)}
  function st(x){var t=P.pk(),l=x.l,u=P.T[P.p+1]||{};
    if(t.t=="com"){P.nx();return/^programme principal$/i.test(t.v.trim())?null:{k:"com",t:t.v}}
    if(t.t=="str"&&P.T[P.p+1].t=="nl")return{k:"com",t:t.v};
    if(t.v=="import"||t.v=="from"||t.v=="pass")return null;
    if(t.v=="global"){P.T.forEach(function(q){if(q.t=="id"&&q.v!="global"&&cx.gl)cx.gl[q.v]=1});cx.tip.push({l:l,m:"« global » n'a pas d'équivalent en algorithme : j'ai passé la variable en paramètre, avec @ si le module la change."});return null}
    if(t.v=="break"||t.v=="continue")throw new Err("« "+t.v+" » ne se fait pas dans nos conventions : mets la condition dans le while.",l);
    if(/^(try|except|with|class|lambda|finally|del|raise|assert)$/.test(t.v))throw new Err("« "+t.v+" » n'est pas dans les conventions, ou n'est pas encore traduit.",l);
    if(/^(else|elif)$/.test(t.v))throw new Err("« "+t.v+" » sans « if » au même niveau.",l);
    if(t.v=="return"){P.nx();var r=[];if(P.pk().t=="nl")throw new Err("return doit renvoyer une valeur.",l);do r.push(P.expr());while(P.eat(","));fin();return{k:"ret",e:r,l:l}}
    if(t.v=="print"){P.nx();if(!P.is("("))throw new Err("print s'écrit avec des parenthèses : print(\"message\", variable).",l);P.nx();P.d++;var a=[],en=null;
      while(!P.is(")")){if((P.kw("end")||P.kw("sep"))&&P.pk(1).v=="="){var w=P.nx().v;P.nx();var ev=P.expr();if(w=="sep")throw new Err("print(…, sep=…) n'est pas encore traduit.",l);en=ev}else a.push(P.expr());if(!P.eat(","))break}
      P.close(")");fin();cx.used.es=1;var bl=a.length>0&&a[a.length-1].k=="str"&&a[a.length-1].v=="\\n";if(bl)a.pop();
      if(en&&!(en.k=="str"&&en.v=="")&&!(en.k=="str"&&en.v=="\\n"))a.push(en);return{k:"write",a:a,nl:!a.length||bl,l:l}}
    var tg=P.post();
    if(P.is(",")&&(tg.k=="id"||tg.k=="idx")){var g=[tg];while(P.eat(","))g.push(P.post());P.need("=");var f=P.expr();if(f.k!="call"||!f.u||P.is(","))throw new Err("échange les variables avec une variable aux : aux = a, puis a = b, puis b = aux.",l);fin();return{k:"mcall",t:g,n:f.n,a:f.a,l:l}}
    var o=P.pk();
    if(o.t=="op"&&/^(=|\+=|-=|\*=|\/\/=|\/=|%=)$/.test(o.v)){if(tg.k!="id"&&!(tg.k=="idx"&&tg.b.k=="id"))throw new Err("à gauche de =, il faut une variable.",l);P.nx();
      if(o.v!="="){var q=o.v.slice(0,-1);if(q=="//"||q=="%")cx.used.divmod=1;var r2=P.expr();fin();cx.used.asg=1;return{k:"asg",t:tg,e:B(q,tg,r2.k=="bin"||r2.k=="cmp"?{k:"par",e:r2}:r2),l:l}}
      var rd=read(x,tg);if(rd)return rd;var ar=arr(x,tg);if(ar)return ar===true?null:ar;
      if(P.is("["))throw new Err("dans nos conventions, un tableau se déclare avec array : T = array([int()] * 20).",l);
      if(P.kw("dict"))throw new Err("les enregistrements (dict) ne sont pas encore traduits.",l);if(P.kw("open"))throw new Err("les fichiers ne sont pas encore traduits.",l);
      var e=P.expr();if(P.is("="))throw new Err("une seule affectation par ligne.",l);fin();cx.used.asg=1;return{k:"asg",t:tg,e:e,l:l}}
    if(tg.k=="call"&&tg.u){fin();return{k:"call",n:tg.n,a:tg.a,l:l}}
    if(o.v=="+"&&P.pk(1).v=="+")throw new Err("« ++ » n'existe pas en Python : écris i = i + 1.",l);
    if(/^(si|pour|tant|repeter|ecrire|lire|debut|algorithme|sinon|fin|finsi|finpour)$/.test(t.v?nz(t.v):""))throw new Err("« "+t.v+" » c'est un algorithme. Clique sur « Inverser » pour traduire un algorithme.",l);
    if(o.v=="←")throw new Err("en Python, on affecte avec « = ».",l);
    throw new Err("je ne reconnais pas cette instruction.",l)}
  function block(ind){var o=[];
    while(p<L.length){var x=L[p];if(x.i<ind)break;
      if(x.i>ind&&x.t[0].t!="com"){cx.err.push({l:x.l,m:"cette ligne est trop décalée vers la droite."});x={i:ind,l:x.l,t:x.t}}
      p++;start(x);var t=P.pk(),l=x.l;
      try{
        if(t.v=="if"&&t.t=="id"){P.nx();cx.used.si=1;var s={k:"if",c:[],e:null,l:l};s.c.push([cond(),null]);s.c[0][1]=sub(x,"if");
          for(;;){while(L[p]&&L[p].t[0].t=="com"&&L[p+1]&&L[p+1].i==ind&&/^(elif|else)$/.test(L[p+1].t[0].v))p++;var y=L[p];if(!y||y.i!=ind)break;
            if(y.t[0].v=="elif"||(y.t[0].v=="else"&&y.t[1]&&y.t[1].v=="if")){if(y.t[0].v=="else"){cx.err.push({l:y.l,m:"en Python, « Sinon Si » s'écrit elif."});y={i:y.i,l:y.l,t:y.t.slice(1)}}p++;start(y);P.nx();var c=[cond(),null];s.c.push(c);c[1]=sub(y,"elif");continue}
            if(y.t[0].v=="else"){p++;start(y);P.nx();s.e=sub(y,"else")}break}
          o.push(s);continue}
        if(t.v=="while"&&t.t=="id"){P.nx();cx.used.tq=1;var wc=cond();o.push({k:"while",c:wc,b:sub(x,"while"),l:l});continue}
        if(t.v=="for"&&t.t=="id"){P.nx();cx.used.pour=1;var v=P.nx();if(v.t!="id"||!P.kw("in"))throw new Err("écris : for i in range(début, fin + 1) :",l);P.nx();
          if(!P.kw("range")){throw new Err("dans nos conventions, la boucle for s'écrit avec range : for "+v.v+" in range(…).",l)}P.nx();P.need("(","range s'écrit avec des parenthèses.");var ra=P.args();if(!ra.length||ra.length>3)throw new Err("range attend 1, 2 ou 3 valeurs.",l);
          var fo={k:"for",v:v.v,a:ra.length>1?ra[0]:{k:"num",v:"0"},s:ra[2]||null,l:l},ng=fo.s&&fo.s.k=="un";fo.z=plus(ra.length>1?ra[1]:ra[0],ng?1:-1);fo.b=sub(x,"for");o.push(fo);continue}
        if(t.v=="def"){P.nx();cx.used.sp=1;var nm=P.nx();P.need("(","il manque les parenthèses après le nom de la fonction.");var ps=[];while(!P.is(")")){var z=P.nx();if(z.t!="id")throw new Err("je ne comprends pas les paramètres.",l);ps.push({n:z.v});if(P.is("=")||P.is(":"))throw new Err("écris seulement les noms des paramètres.",l);if(!P.eat(",")&&!P.is(")"))throw new Err("il manque une virgule ou « ) » dans les paramètres.",l)}P.nx();
          var g0=cx.gl,a0=arrs;cx.gl={};arrs={};var mb=sub(x,"def"),am=arrs;arrs=a0;for(var ak in am)if(cx.gl[ak]){arrs[ak]=am[ak];delete am[ak]}mods.push({n:nm.v,ps:ps,l:l,body:mb,gl:cx.gl,arr:am});cx.gl=g0;continue}
        if(t.v=="match"&&P.T[1].t!="op"){P.nx();cx.used.selon=1;var se={k:"sel",e:P.expr(),c:[],l:l};if(!P.eat(":"))cx.err.push({l:l,m:"il manque « : » à la fin de la ligne."});
          var ci=L[p]?L[p].i:0;if(ci<=ind)throw new Err("sous match, il faut des lignes case décalées vers la droite.",l);
          while(L[p]&&L[p].i==ci&&L[p].t[0].v=="case"){var k=L[p++];start(k);P.nx();
            if(P.kw("_")&&P.pk(1).v==":"){P.nx();se.d=sub(k,"case");continue}
            if(P.pk().t=="id"&&P.pk(1).v=="if"){P.nx();P.nx();var g=P.expr();se.c.push(g.k=="cmp"&&g.o.join()=="<=,<="?{v:[[g.x[0],g.x[2]]],b:sub(k,"case")}:{v:[],g:g,b:sub(k,"case")});continue}
            var vs=[[P.una()]];while(P.eat("|"))vs.push([P.una()]);se.c.push({v:vs,b:sub(k,"case")})}
          o.push(se);continue}
      }catch(e){if(!(e instanceof Err))throw e;cx.err.push({l:e.l||l,m:e.m});o.push({k:"bad",t:(txt[l-1]||"").trim(),l:l});while(L[p]&&L[p].i>ind)p++;continue}
      var r=simple(x);if(r)r.k=="seq"?r.b.forEach(function(z){o.push(z)}):o.push(r)}
    return o}
  var main=[],mi=Math.min.apply(null,L.map(function(x){return x.i}));while(p<L.length){if(L[p].i>mi&&L[p].t[0].t!="com")cx.err.push({l:L[p].l,m:"cette ligne ne doit pas commencer par des espaces."});main=main.concat(block(L[p].i))}
  return{mods:mods,main:main,decl:arrs,consts:[]}}

/* ---------- outils sur l'arbre ---------- */
function unp(e){return e.k=="par"?e.e:e}
function plus(e,d){var u=e;if(u.k=="num"&&/^\d+$/.test(u.v)){var v=+u.v+d;return v<0?{k:"un",o:"-",a:{k:"num",v:String(-v)}}:{k:"num",v:String(v)}}
  if(u.k=="un"&&u.o=="-"&&u.a.k=="num"&&/^\d+$/.test(u.a.v)){v=-u.a.v+d;return v<0?{k:"un",o:"-",a:{k:"num",v:String(-v)}}:{k:"num",v:String(v)}}
  if(u.k=="bin"&&(u.o=="+"||u.o=="-")&&u.b.k=="num"&&/^\d+$/.test(u.b.v)){v=(u.o=="+"?1:-1)*u.b.v+d;return v==0?unp(u.a):B(v>0?"+":"-",u.a,{k:"num",v:String(Math.abs(v))})}
  if(u.k=="cmp"||(u.k=="bin"&&/^(and|or)$/.test(u.o)))u={k:"par",e:u};return B(d>0?"+":"-",u,{k:"num",v:String(Math.abs(d))})}
function kids(e){if(!e)return[];switch(e.k){case"bin":return[e.a,e.b];case"cmp":return e.x;case"un":return[e.a];case"par":return[e.e];case"idx":return[e.b].concat(e.i);case"slice":return[e.b,e.x,e.y].filter(Boolean);case"call":return e.a;case"in":return[e.x].concat.apply([e.x],e.s)}return[]}
function walkE(e,f){if(!e)return;f(e);kids(e).forEach(function(x){walkE(x,f)})}
function exprs(s){switch(s.k){case"asg":return[s.t,s.e];case"read":return s.v.concat(s.m?[s.m]:[]);case"write":return s.a;case"if":return s.c.map(function(c){return c[0]});case"while":case"rep":return[s.c];case"for":return[s.a,s.z].concat(s.s?[s.s]:[]);case"sel":var o=[s.e];s.c.forEach(function(c){c.v.forEach(function(v){o=o.concat(v)});if(c.g)o.push(c.g)});return o;case"call":return s.a;case"mcall":return s.t.concat(s.a);case"ret":return s.e}return[]}
function subs(s){switch(s.k){case"if":return s.c.map(function(c){return c[1]}).concat(s.e?[s.e]:[]);case"while":case"rep":case"for":return[s.b];case"sel":return s.c.map(function(c){return c.b}).concat(s.d?[s.d]:[])}return[]}
function walk(b,f){b.forEach(function(s){f(s);subs(s).forEach(function(x){walk(x,f)})})}
var root_=function(e){e=unp(e);return e.k=="id"?e.n:e.k=="idx"&&e.b.k=="id"?e.b.n+"[]":null};
/* indices « c'est un nombre » dans l'usage d'une variable (n ou T[]) */
function numeric(b,py){var S={},add=function(e){if(!e)return;e=unp(e);var r=root_(e);if(r)S[r]=1;else if(e.k=="bin"&&/^[-+*]$/.test(e.o)||e.k=="un"&&e.o=="-")kids(e).forEach(add)};
  var ar=function(e){e=unp(e);return e.k=="num"||e.k=="un"&&e.o=="-"||e.k=="bin"&&!/^(and|or|\+)$/.test(e.o)||e.k=="bin"&&e.o=="+"&&(ar(e.a)||ar(e.b))||e.k=="call"&&/^(long|ent|abs|ord|arrondi|racinecarre|alea|valeur|carre|puissance)$/.test(e.n)||(root_(e)&&S[root_(e)])};
  for(var i=0;i<4;i++)walk(b,function(s){if(s.k=="for"){S[s.v]=1;add(s.a);add(s.z)}
    if(s.k=="asg"){if(ar(s.e))add(s.t);else if(root_(s.t)&&S[root_(s.t)]&&root_(s.e))add(s.e)}
    if(s.k=="sel"&&s.c.some(function(c){return c.v.some(function(v){return ar(v[0])})}))add(s.e);
    exprs(s).forEach(function(x){walkE(x,function(e){
      if(e.k=="bin"&&!/^(and|or|\+)$/.test(e.o)){add(e.a);add(e.b)}if(e.k=="bin"&&e.o=="+"&&(ar(e.a)||ar(e.b))){add(e.a);add(e.b)}
      if(e.k=="un"&&e.o=="-")add(e.a);if(e.k=="cmp"&&e.x.some(ar))e.x.forEach(add);if(e.k=="in"&&e.s.some(function(v){return v.some(ar)}))add(e.x);if(e.k=="idx")e.i.forEach(add);
      if(e.k=="call"&&/^(ent|abs|chr|arrondi|racinecarre|alea|carre|puissance)$/.test(e.n)&&!(py&&e.n=="ent"))e.a.forEach(add)})})});
  return S}

/* types sûrs d'après l'usage : un indice est un entier, un texte se mesure avec Long… */
function certain(b){var C={},put=function(e,t){e=unp(e);if(e.k=="bin"&&/^[-+*]$/.test(e.o)&&t=="Entier"){put(e.a,t);put(e.b,t);return}var r=root_(e);if(r&&!C[r])C[r]=t};
  walk(b,function(s){if(s.k=="for"){put(s.a,"Entier");put(s.z,"Entier")}
    exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="idx"){e.i.forEach(function(i){put(i,"Entier")})}
      if(e.k=="bin"&&/^(\/\/|%)$/.test(e.o)){put(e.a,"Entier");put(e.b,"Entier")}
      if(e.k=="call"&&e.b){if(/^(chr|alea)$/.test(e.n))e.a.forEach(function(a){put(a,"Entier")});if(/^(long|majus|estnum|sous_chaine|valeur|effacer|ord)$/.test(e.n))put(e.a[0],"Chaîne");if(e.n=="pos"){put(e.a[0],"Chaîne");put(e.a[1],"Chaîne")}}
      if(e.k=="cmp"&&e.x.some(function(q){return unp(q).k=="str"}))e.x.forEach(function(q){put(q,"Chaîne")});
      if(e.k=="in"&&e.s.some(function(v){return v[0].k=="str"}))put(e.x,"Chaîne");
      if(e.k=="bin"&&e.o=="+"&&(unp(e.a).k=="str"||unp(e.b).k=="str")){put(e.a,"Chaîne");put(e.b,"Chaîne")}})})});return C}

/* ---------- écriture en Python ---------- */
var OPA={"//":"div","%":"mod","**":"^",and:"et",or:"ou"},CMA={"==":"=","!=":"≠","<=":"≤",">=":"≥"};
function wrap(e){return/^(id|num|idx|call|par|str|bool|slice)$/.test(e.k)?e:{k:"par",e:e}}
function E2P(cx){return function g(e){switch(e.k){
  case"num":return e.v;case"str":return'"'+e.v+'"';case"bool":return e.v?"True":"False";case"id":return e.n=="___"?"...":cx.ren?cx.ren(e.n):e.n;
  case"par":return"("+g(e.e)+")";case"un":return e.o=="not"?"not "+g(e.a):"-"+g(e.a);case"bin":return g(e.a)+" "+e.o+" "+g(e.b);
  case"cmp":return e.x.map(function(x,i){return(i?" "+e.o[i-1]+" ":"")+g(x)}).join("");
  case"idx":return g(e.b)+e.i.map(function(i){return"["+g(i)+"]"}).join("");
  case"slice":return g(e.b)+"["+(e.x?g(e.x):"")+":"+(e.y?g(e.y):"")+"]";
  case"in":if(e.s.every(function(v){return!v[1]}))return g(wrap(e.x))+" in ["+e.s.map(function(v){return g(v[0])}).join(", ")+"]";var z=e.s.map(function(v){return v[1]?g(v[0])+" <= "+g(e.x)+" <= "+g(v[1]):g(e.x)+" == "+g(v[0])});return z.length>1?"("+z.map(function(q){return"("+q+")"}).join(" or ")+")":z[0];
  case"call":var a=e.a;if(e.b){switch(e.n){
      case"racinecarre":cx.imp.math=1;return"sqrt("+g(a[0])+")";case"alea":cx.imp.random=1;return"randint("+g(a[0])+", "+g(a[1])+")";
      case"valeur":return(cx.flt?"float(":"int(")+g(a[0])+")";case"pos":return g(wrap(a[1]))+".find("+g(a[0])+")";case"estnum":return g(wrap(a[0]))+".isdecimal()";case"majus":return g(wrap(a[0]))+".upper()";
      case"sous_chaine":return g(wrap(a[0]))+"["+g(a[1])+":"+g(a[2])+"]";case"effacer":return g(wrap(a[0]))+"[:"+g(a[1])+"] + "+g(wrap(a[0]))+"["+g(a[2])+":]";
      case"carre":return g(wrap(a[0]))+" ** 2";case"puissance":return g(wrap(a[0]))+" ** "+g(wrap(a[1]));case"float":return"float("+g(a[0])+")"}
      return FN[e.n]+"("+a.map(g).join(", ")+")"}
    return g({k:"id",n:e.n})+"("+a.map(g).join(", ")+")"}}}
function fixPow(e){if(!e||typeof e!="object")return e;if(Array.isArray(e))return e.map(fixPow);var o={};for(var k in e)o[k]=(k=="l"||typeof e[k]!="object")?e[k]:fixPow(e[k]);
  var pw=function(x){return x&&x.k=="call"&&x.b&&/^(carre|puissance|effacer)$/.test(x.n)};
  if(o.k=="bin"){if(pw(o.a)&&(o.a.n=="effacer"||o.o=="**"))o.a={k:"par",e:o.a};if(pw(o.b)&&o.b.n=="effacer")o.b={k:"par",e:o.b}}
  if(o.k=="idx"&&pw(o.b))o.b={k:"par",e:o.b};return o}
function genPy(A,cx){
  A=fixPow(A);cx.imp={};var g=E2P(cx),out=[],sig={},names={},isPi={},all=[A.main].concat(A.mods.map(function(m){return m.body}));A.loc=A.loc||{};A.alt=A.alt||{};
  /* mots réservés de Python utilisés comme noms de variables */
  cx.ren=function(n){if(isPi[n])return"pi";if(PYK.test(n)||/^(print|input|range|int|float|str|len|array)$/.test(n))return n+"_";return n};
  walk(A.main.concat.apply(A.main,A.mods.map(function(m){return m.body})),function(s){exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="id")names[e.n]=1})});if(s.k=="for")names[s.v]=1});
  /* variables qui reçoivent une valeur dans un bloc */
  function sets(b,o){o=o||{};walk(b,function(q){if(q.k=="asg"&&q.t.k=="id")o[q.t.n]=1;if(q.k=="read")q.v.forEach(function(v){if(v.k=="id")o[v.n]=1});if(q.k=="for")o[q.v]=1;
    if(q.k=="call"){var m=sig[nz(q.n)];if(m)q.a.forEach(function(x,j){var p=m.ps[j];if(p&&p.by&&typeof p.t=="string"&&x.k=="id")o[x.n]=1})}});return o}
  function ids(b){var u={};walk(b,function(s){exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="id")u[e.n]=1})})});return u}
  Object.keys(names).forEach(function(n){if(!/^(pi|π)$/.test(nz(n))||A.decl[n]||A.consts.some(function(c){return c[0]==n}))return;if(all.some(function(b){return sets(b)[n]})||A.mods.some(function(m){return m.ps.some(function(p){return p.n==n})}))return;isPi[n]=1;cx.imp.pi=1});
  var fresh=function(b){var n=b,i=2;while(names[n])n=b+i++;names[n]=1;return n};
  /* @n (type simple) : Python ne modifie pas la variable de l'appelant, on renvoie la valeur avec return */
  function outOnly(n,b){var r=null,occ=function(e){var f=false;walkE(e,function(x){if(x.k=="id"&&x.n==n)f=true});return f};
    for(var i=0;i<b.length&&r===null;i++){var s=b[i];
      if(s.k=="read"){if(s.v.some(function(v){return v.k=="id"&&v.n==n}))r=true;else if(s.v.some(occ))r=false}
      else if(s.k=="asg"){if(occ(s.e))r=false;else if(s.t.k=="id"&&s.t.n==n)r=true;else if(occ(s.t))r=false}
      else if(s.k=="rep"){r=outOnly(n,s.b);if(r===null&&occ(s.c))r=false}
      else if(exprs(s).some(occ)||subs(s).some(function(x){return outOnly(n,x)!==null}))r=false}
    return r}
  A.mods.forEach(function(m){sig[nz(m.n)]=m});
  A.mods.forEach(function(m){if(m.fn){var st=sets(m.body);m.ps.forEach(function(p){if(p.by&&typeof p.t=="string"){if(st[p.n])cx.err.push({l:m.l,m:"une fonction renvoie un seul résultat : pour changer aussi « "+p.n+" », écris une procédure avec @."});p.by=false}})}});
  A.mods.forEach(function(m){var o=[];m.ps.forEach(function(p){if(p.by&&typeof p.t=="string"){o.push(p.n);p.def=outOnly(p.n,m.body)!==false}});m.outs=o;sig[nz(m.n)]=m;if(o.length)cx.used.byret=1;
    if(!m.fn&&o.length)walk(m.body,function(s){if(s.k=="ret")cx.err.push({l:s.l,m:"« Retourner » s'écrit dans une fonction, pas dans une procédure."})});
    if(m.fn){var r=false;walk(m.body,function(s){if(s.k=="ret"||s.k=="bad")r=true});if(!r)cx.err.push({l:m.l,m:"une fonction doit contenir « Retourner résultat »."})}});
  /* un paramètre @ que personne n'a encore rempli avant l'appel sort seulement : on ne le donne pas à l'appel */
  [A.main].concat(A.mods).forEach(function(X){var b=X.body||X,kn={};(X.ps||[]).forEach(function(p){kn[p.n]=1});A.consts.forEach(function(c){kn[c[0]]=1});
    walk(b,function(q){if(q.k=="call"){var m=sig[nz(q.n)];if(m)q.a.forEach(function(x,j){var p=m.ps[j];if(p&&p.by&&typeof p.t=="string"&&x.k=="id")kn[x.n]?p.fed=1:p.empty=1})}
      if(q.k=="asg"||q.k=="read"||q.k=="call")sets([q],kn);if(q.k=="for")kn[q.v]=1})});
  A.mods.forEach(function(m){m.ps.forEach(function(p){if(p.by&&typeof p.t=="string"){p.out=p.def||!!(p.empty&&!p.fed);p.ini=p.out&&!p.def}})});
  /* tableaux : lesquels, où, de quel type */
  var tabP=function(p){return p&&p.t&&p.t.tab!==undefined},isT=function(t){return t&&t.tab!==undefined};
  function calls(b,f){walk(b,function(s){if(s.k=="call"||s.k=="mcall"){var m=sig[nz(s.n)];if(m)f(m,s.a)}exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="call"&&e.u){var m=sig[nz(e.n)];if(m)f(m,e.a)}})})})}
  function arrs(b,wr){var u={};walk(b,function(s){var t=s.k=="asg"?[s.t]:s.k=="read"?s.v:[];t.forEach(function(v){if(v.k=="idx"&&v.b.k=="id")u[v.b.n]=1});if(!wr)exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="idx"&&e.b.k=="id")u[e.b.n]=1})})});
    calls(b,function(m,a){a.forEach(function(x,j){if(x.k=="id"&&tabP(m.ps[j]))u[x.n]=1})});return u}
  function dims(n,b,deep){var d=0;walk(b,function(s){exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="idx"&&e.b.k=="id"&&e.b.n==n)d=Math.max(d,e.i.length)})})});if(!d&&!deep)calls(b,function(m,a){a.forEach(function(x,j){if(x.k=="id"&&x.n==n&&m.ps[j])d=Math.max(d,dims(m.ps[j].n,m.body,1))})});return d}
  function kind(n,b,deep){var r=null,up=function(k){if(k&&!r)r=k},me=function(e){e=unp(e);return e.k=="idx"&&e.b.k=="id"&&e.b.n==n},ek=function(e){e=unp(e);if(e.k=="str")return"Chaîne";if(e.k=="bool"||e.k=="cmp"||e.k=="in")return"Booléen";if(e.k=="num")return/\./.test(e.v)?"Réel":null;if(e.k=="call"&&e.b)return/^(convch|chr|sous_chaine|majus|effacer)$/.test(e.n)?"Chaîne":/^(racinecarre|float)$/.test(e.n)||e.n=="arrondi"&&e.a.length>1?"Réel":null;if(e.k=="bin"){if(e.o=="/")return"Réel";return ek(e.a)||ek(e.b)}return null};
    walk(b,function(s){if(s.k=="asg"&&me(s.t))up(ek(s.e));exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="cmp"&&e.x.some(me))e.x.forEach(function(q){if(unp(q).k=="str")up("Chaîne")});if(e.k=="call"&&e.b&&/^(long|majus|estnum|ord|valeur)$/.test(e.n)&&me(e.a[0]))up("Chaîne")})})});
    if(!r&&!deep)calls(b,function(m,a){a.forEach(function(x,j){var p=m.ps[j];if(x.k=="id"&&x.n==n&&p)up(isT(p.t)&&p.t.tab||kind(p.n,m.body,1))})});return r}
  var hint={},OV=cx.ov||{},G=null,uns=cx.uns={};function doubt(md,n){md=nz(md||"");(uns[md]=uns[md]||{})[n]=1}
  function scope(b,ps,md){var D={},k,lo=md&&A.loc[nz(md)]||{},ix=null;for(k in A.decl)D[k]=A.decl[k];for(k in A.alt){ix=ix||arrs(b);D[k]=ix[k]?A.alt[k].a:A.alt[k].s}for(k in lo)D[k]=lo[k];ps.forEach(function(p){if(p.t)D[p.n]=p.t});var ov=OV[nz(md||"")]||{},om=OV[""]||{};for(k in ov)if(!ps.some(function(p){return p.n==k}))D[k]=ov[k];if(md)for(k in om)if(G&&G[k])D[k]=om[k];var hi=hint[nz(md||"")]||{};for(k in hi)if(!D[k])D[k]=hi[k];return{D:D,N:numeric(b),told:{},C:certain(b),md:md||"",P:ps.reduce(function(o,p){o[p.n]=1;return o},{})}}
  function ty(S,v,l){var n=v.k=="id"?v.n:v.b.n,d=S.D[n],r=null;if(v.k=="idx")r=d&&d.tab||null;else if(typeof d=="string")r=d;else if(d&&d.tab!==undefined){cx.err.push({l:l,m:"un tableau se lit case par case : Lire("+n+"[i]) dans une boucle Pour."})}
    if(r)return r;var s=S.N[v.k=="id"?n:n+"[]"]||v.k=="idx",y=s?"Entier":"Chaîne";
    var cz=S.C[v.k=="id"?n:n+"[]"];if(cz)return cz;if(!S.told[n]&&!(d&&v.k=="id")){S.told[n]=1;if(!S.P[n])doubt(S.md,n);cx.tip.push({tb:!S.P[n],l:l,m:"je ne connais pas le type de « "+n+" » : j'ai supposé "+(v.k=="idx"?"un tableau d'entiers. Tu peux ajouter en haut « "+n+" : Tableau de 20 Réel ».":y+". Si c'est faux, ajoute en haut « "+n+" : "+(y=="Entier"?"Réel":"Entier")+" ».")})}return y}
  function txt(e,S){e=unp(e);return e.k=="str"||e.k=="bin"&&e.o=="+"&&(txt(e.a,S)||txt(e.b,S))||e.k=="call"&&e.b&&/^(convch|chr|majus|sous_chaine)$/.test(e.n)||e.k=="id"&&/^(Chaîne|Caractère)$/.test(S.D[e.n])}
  function endTxt(a,S){var e=unp(a[a.length-1]);while(e.k=="bin"&&e.o=="+")e=unp(e.b);return e.k=="str"||a.length==1&&e===unp(a[0])&&txt(e,S)}
  function prompt(a,S){return a.map(function(e){return txt(e,S)?g(e.k=="id"||e.k=="str"?e:unp(e)):"str("+g(unp(e))+")"}).join(" + ")}
  function small(b){return b.length<=3&&b.every(function(s){return/^(asg|read|write|call|mcall)$/.test(s.k)})}
  function gen(b,d,S){var o=[],pad="    ".repeat(d),put=function(s){o.push(pad+s)},blk=function(x){var r=gen(x,d+1,S);if(!r.filter(function(z){return!/^\s*#/.test(z)}).length)r.push(pad+"    pass");r.forEach(function(z){o.push(z)})};
    for(var i=0;i<b.length;i++){var s=b[i],nx=b[i+1];switch(s.k){
      case"com":put("# "+s.t);break;case"bad":put("# ligne "+s.l+" non traduite : "+s.t);break;
      case"asg":{var tn=s.t.k=="id"?S.D[s.t.n]:(S.D[s.t.b.n]||{}).tab;cx.flt=tn=="Réel";put(g(s.t)+" = "+g(s.e));cx.flt=false;break}
      case"write":{var a=s.a;
        if(!s.nl&&nx&&nx.k=="read"&&a.length&&endTxt(a,S)){nx.m0=a;break}
        if(s.nl&&a.length==1&&a[0].k=="str"&&a[0].v==""){put("print()");break}
        if(!s.nl&&a.length>1&&a[a.length-1].k=="str"&&/^(\s|\\t)+$/.test(a[a.length-1].v)){put("print("+a.slice(0,-1).map(g).join(", ")+", end="+g(a[a.length-1])+")");cx.used.end=1;break}
        put("print("+a.map(g).join(", ")+")");break}
      case"read":s.v.forEach(function(v,j){var y=ty(S,v,s.l),q=!j&&s.m0?prompt(s.m0,S):"",f={Entier:"int","Réel":"float"}[y];
          if(y=="Booléen")cx.err.push({l:s.l,m:"on ne lit pas un booléen au clavier : lis un entier ou un caractère."});put(g(v)+" = "+(f?f+"(input("+q+"))":"input("+q+")"))});delete s.m0;break;
      case"if":s.c.forEach(function(c,j){put((j?"elif ":"if ")+g(unp(c[0]))+" :");blk(c[1])});if(s.e){put("else :");blk(s.e)}break;
      case"while":put("while "+g(s.c)+" :");blk(s.b);break;
      case"rep":{var c=s.c.k=="par"?s.c:{k:"par",e:s.c};
        if(small(s.b)){gen(s.b,d,S).forEach(function(z){o.push(z)});put("while not "+g(c)+" :");blk(s.b)}
        else{var f=fresh("fin");cx.used.flag=1;put(f+" = False");put("while not "+f+" :");gen(s.b,d+1,S).forEach(function(z){o.push(z)});put("    "+f+" = "+g(unp(s.c)))}break}
      case"for":{var p=s.s?unp(s.s):null,neg=p&&p.k=="un"&&p.o=="-";if(p&&p.k=="num"&&(/\./.test(p.v)||+p.v==0)||neg&&p.a.k=="num"&&/\./.test(p.a.v))cx.err.push({l:s.l,m:"le pas doit être un entier différent de 0."});
        else if(p&&!neg&&p.k!="num")cx.tip.push({l:s.l,m:"j'ai supposé que le pas est positif."});
        var z=plus(unp(s.z),neg?-1:1),one=p&&p.k=="num"&&p.v=="1",a0=unp(s.a);if(p&&!one)cx.used.pas=1;
        put("for "+cx.ren(s.v)+" in range("+(a0.k=="num"&&a0.v=="0"&&(!p||one)?"":g(a0)+", ")+g(z)+(p&&!one?", "+g(p):"")+") :");blk(s.b);break}
      case"sel":put("match "+g(unp(s.e))+" :");s.c.forEach(function(c){var R=c.v.filter(function(v){return v[1]}),V=c.v.filter(function(v){return!v[1]}),sn=g(unp(s.e));
          if(c.g)put("    case _ if "+g(c.g)+" :");
          else if(R.length){var cd=c.v.map(function(v){return v[1]?g(v[0])+" <= "+sn+" <= "+g(v[1]):sn+" == "+g(v[0])});put("    case _ if "+(cd.length>1?cd.map(function(x){return"("+x+")"}).join(" or "):cd[0])+" :")}
          else{V.forEach(function(v){if(!/^(num|str|bool)$/.test(v[0].k)&&!(v[0].k=="un"&&v[0].a.k=="num"))cx.err.push({l:s.l,m:"les cas d'un Selon sont des valeurs (5, \"e\"…), pas des variables."})});put("    case "+V.map(function(v){return g(v[0])}).join(" | ")+" :")}
          var r=gen(c.b,d+2,S);if(!r.length)r=[pad+"        pass"];r.forEach(function(q){o.push(q)})});
        if(s.d){put("    case _ :");var r=gen(s.d,d+2,S);if(!r.length)r=[pad+"        pass"];r.forEach(function(q){o.push(q)})}break;
      case"call":{var m=sig[nz(s.n)];if(!m){cx.tip.push({l:s.l,m:"« "+s.n+" » n'est pas écrit ici : ajoute la procédure au-dessus pour obtenir le bon appel en Python."});put(g({k:"id",n:s.n})+"("+s.a.map(g).join(", ")+")");break}
        if(m.fn)cx.tip.push({l:s.l,m:"« "+s.n+" » est une fonction : range son résultat, par exemple x ← "+s.n+"(…)."});
        if(m.ps.length!=s.a.length){cx.err.push({l:s.l,m:"« "+s.n+" » attend "+m.ps.length+" paramètre"+(m.ps.length>1?"s":"")+", tu en donnes "+s.a.length+"."});}
        var L=[],R2=[];s.a.forEach(function(x,j){var q=m.ps[j];if(q&&q.by&&typeof q.t=="string"){if(!root_(x))cx.err.push({l:s.l,m:"avec @, il faut donner une variable."});L.push(g(x));if(!q.out)R2.push(g(x))}else R2.push(g(x))});
        put((L.length?L.join(", ")+" = ":"")+g({k:"id",n:s.n})+"("+R2.join(", ")+")");break}
      case"ret":put("return "+s.e.map(function(e){return g(unp(e))}).join(", "));break}}
    return o}
  var nCon=function(d){return A.consts.some(function(c){return c[0]==d})},dimIds=function(t){var o=[];t.dim.forEach(function(d){walkE(d,function(e){if(e.k=="id"&&!nCon(e.n))o.push(e.n)})});return o};
  var mk=function(k,t){cx.imp.numpy=1;var v={Entier:"int()","Réel":"float()","Chaîne":"str","Caractère":"str()","Booléen":"bool()"}[t.tab||"Entier"],q=function(d){return g(d.k=="bin"?{k:"par",e:d}:d)};return cx.ren(k)+" = array("+(t.dim.length>1?"[["+v+"] * "+q(t.dim[1])+"] * "+q(t.dim[0]):"["+v+"] * "+q(t.dim[0]))+")"};
  var num=function(v){return{k:"num",v:String(v)}},LK={Entier:"d'entiers","Réel":"de réels","Chaîne":"de chaînes","Caractère":"de caractères","Booléen":"de booléens"};
  function guess(n,b,two,l,md){if(typeof md=="string")doubt(md,n);var kd=kind(n,b)||"Entier",t={tab:kd,dim:two?[num(20),num(20)]:[num(100)]};cx.tip.push({tb:1,l:l,m:"« "+n+" » n'est pas déclaré : j'ai créé "+(two?"une matrice de 20 × 20 ":"un tableau de 100 ")+(two?"cases":"cases "+LK[kd])+". Pour choisir, ajoute en haut, par exemple « "+n+" : Tableau de "+(two?"5 lignes * 5 colonnes ":"20 ")+"Entier »."});return t}
  function big(n,t,l){cx.tip.push({l:l,m:"la taille de « "+n+" » n'est pas encore connue à cet endroit : j'ai réservé "+(t.dim.length>1?"20 × 20":"100")+" cases."});return{tab:t.tab,dim:t.dim.map(function(d){return dimIds({dim:[d]}).length?num(t.dim.length>1?20:100):d})}}
  /* le type des cases passe de l'appel au paramètre (T : tab) */
  var S=scope(A.main,[]);for(var pass=0;pass<3;pass++)[{ps:[],body:A.main,n:null}].concat(A.mods).forEach(function(X){var Sx=scope(X.body,X.ps,X.n);calls(X.body,function(m,a){a.forEach(function(x,j){var p=m.ps[j];if(p&&tabP(p)&&!p.t.tab&&x.k=="id"){var dx=Sx.D[x.n],kx=isT(dx)&&dx.tab||kind(x.n,X.body);if(kx)p.t={tab:kx,dim:p.t.dim}}
    if(p&&typeof p.t=="string"&&x.k=="id"&&!Sx.D[x.n]){var hk=nz(X.n||"");(hint[hk]=hint[hk]||{})[x.n]=p.t}
    if(!pass&&p&&p.t&&x.k=="id"&&Sx.D[x.n]&&!p.t.o&&!Sx.D[x.n].o&&isT(p.t)!=isT(Sx.D[x.n]))cx.err.push({l:x.l,m:"« "+m.n+" » attend "+(isT(p.t)?"un tableau":"une valeur simple")+" à la place de « "+x.n+" ». Vérifie l'ordre des paramètres."})})})});S=scope(A.main,[]);
  A.mods.forEach(function(m){m.ps.forEach(function(p){if(tabP(p)&&!p.t.tab){var kd=kind(p.n,m.body);if(kd)p.t={tab:kd,dim:p.t.dim}}})});
  /* tableaux de chaque module qui ne sont pas des paramètres : partagés (créés dans le programme principal) ou locaux */
  var mainA=arrs(A.main),mainW=arrs(A.main,1),mainI=ids(A.main),mainS=sets(A.main),cnt={};G={};
  A.mods.forEach(function(m){var P={},st=sets(m.body),al=arrs(m.body),wr=arrs(m.body,1),lo=A.loc[nz(m.n)]||{},Sm=scope(m.body,m.ps,m.n);m.ps.forEach(function(p){P[p.n]=1});m.free={};
    Object.keys(al).forEach(function(k){if(P[k]||st[k]||nCon(k))return;if(isT(Sm.D[k])||!Sm.D[k]&&(wr[k]||mainW[k])){m.free[k]=1;if(!lo[k])cnt[k]=(cnt[k]||0)+1}})});
  A.mods.forEach(function(m){Object.keys(m.free).forEach(function(k){if(!(A.loc[nz(m.n)]||{})[k]&&(A.main.length&&(mainI[k]||cnt[k]>1)))G[k]=1;})});
  for(var pp=0;pp<4;pp++)A.mods.forEach(function(m){m.needs=m.needs||{};Object.keys(m.free).forEach(function(k){if(G[k])m.needs[k]=1});calls(m.body,function(q){for(var k in q.needs||{})m.needs[k]=1})});
  /* variable simple remplie dans un module et utilisée ailleurs sans paramètre : global */
  var loose=function(b,ps,md){var u=ids(b),st=sets(b),o={},D=scope(b,ps,md).D;ps.forEach(function(p){st[p.n]=1});for(var k in u)if(!st[k]&&!nCon(k)&&!isPi[k]&&!isT(D[k]))o[k]=1;return o},LM=loose(A.main,[]),LO=A.mods.map(function(m){return loose(m.body,m.ps,m.n)});
  A.mods.forEach(function(m,mi){var st=sets(m.body),P={},lo=A.loc[nz(m.n)]||{};m.ps.forEach(function(p){P[p.n]=1});m.glob=A.main.length?Object.keys(st).filter(function(k){return!P[k]&&!lo[k]&&(LM[k]||mainS[k]&&0||LO.some(function(o,j){return j!=mi&&o[k]&&!mainS[k]}))}):[];
    m.glob.forEach(function(k){cx.tip.push({l:m.l,m:"« "+k+" » est rempli dans « "+m.n+" » et utilisé ailleurs. Le mieux : passe-le en paramètre avec @, ("+"@"+k+" : …)."})})});
  A.mods.forEach(function(m){var h="def "+cx.ren(m.n)+"("+m.ps.filter(function(p){return!(p.by&&typeof p.t=="string"&&p.out)}).map(function(p){return cx.ren(p.n)}).join(", ")+") :",S=scope(m.body,m.ps,m.n),pre=[],P={},st=sets(m.body);m.ps.forEach(function(p){P[p.n]=1});
    if(m.glob.length)pre.push("    global "+m.glob.map(cx.ren).join(", "));
    m.ps.forEach(function(p){if(p.ini)pre.push("    "+cx.ren(p.n)+" = "+({"Réel":"0.0","Chaîne":'""',"Caractère":'""',"Booléen":"False"}[p.t]||"0"))});
    Object.keys(m.free).forEach(function(k){if(G[k]){if(!S.D[k])S.D[k]={tab:kind(k,m.body)||kind(k,A.main)||"Entier",dim:[]};return}
      var t=S.D[k];if(!t||!t.dim.length)t=guess(k,m.body,dims(k,m.body)>1,m.l,m.n);else if(dimIds(t).some(function(d){return!(P[d]||!st[d]&&mainS[d])}))t=big(k,t,m.l);S.D[k]=t;pre.push("    "+mk(k,t))});
    if(typeof m.r=="string")walk(m.body,function(s){if(s.k=="ret"&&s.e[0].k=="id"&&!S.D[s.e[0].n])S.D[s.e[0].n]=m.r});
    var b=pre.concat(gen(m.body,1,S));if(m.outs.length)b.push("    return "+m.outs.map(cx.ren).join(", "));if(!b.filter(function(z){return!/^\s*#/.test(z)}).length)b.push("    pass");out.push(h);out=out.concat(b,[""])});
  var H=[],wait=[],main=A.main.slice(),known={},res=[],seen={};
  A.consts.forEach(function(c){H.push(cx.ren(c[0])+" = "+g(c[1]))});
  Object.keys(mainI).concat(Object.keys(G)).forEach(function(k){if(seen[k]||nCon(k))return;seen[k]=1;var t=S.D[k],two=function(){var d=dims(k,A.main);A.mods.forEach(function(m){if(m.needs&&m.needs[k])d=Math.max(d,dims(k,m.body))});return d>1};
    if(!t&&!mainS[k]&&(mainW[k]||G[k])||isT(t)&&!t.dim.length&&!mainS[k]){var bs=A.main;A.mods.forEach(function(m){if(m.needs&&m.needs[k])bs=bs.concat(m.body)});var z=guess(k,bs,two(),null,"");if(t&&t.tab)z.tab=t.tab;S.D[k]=t=z}
    if(isT(t)&&t.dim.length&&(mainA[k]||G[k]||mainI[k]))dimIds(t).length?wait.push([k,t]):H.push(mk(k,t))});
  /* un tableau de taille n se crée juste après la lecture de n, ou avant si on s'en sert déjà */
  function uses(s,k){var r=!!ids([s])[k];if(!r)calls([s],function(m){if(m.needs&&m.needs[k])r=true});return r}
  var cut=0,flush=function(i){if(i>cut){res=res.concat(gen(main.slice(cut,i),0,S));cut=i}};
  main.forEach(function(s,i){var early=wait.filter(function(w){return uses(s,w[0])});if(early.length){flush(i);early.forEach(function(w){res.push(mk(w[0],big(w[0],w[1],s.l)))});wait=wait.filter(function(w){return early.indexOf(w)<0})}
    sets([s],known);var ok=wait.filter(function(w){return dimIds(w[1]).every(function(d){return known[d]})});if(ok.length){flush(i+1);ok.forEach(function(w){res.push(mk(w[0],w[1]))});wait=wait.filter(function(w){return ok.indexOf(w)<0})}});
  flush(main.length);
  /* TDOG et TDOL : les objets de chaque partie, dans l'ordre du texte */
  function names_(b){var o=[],s={},add=function(n){if(n!="___"&&!s[n]){s[n]=1;o.push(n)}};walk(b,function(q){if(q.k=="for")add(q.v);exprs(q).forEach(function(x){walkE(x,function(e){if(e.k=="id")add(e.n)})})});return o}
  function row(n,Sx,md){var k=nz(md),w=(A.where||{})[k+"|"+n]||(k?(A.where||{})["|"+n]:null),t=Sx.D[n]||null,o=(OV[k]||{})[n];return{n:n,p:cx.ren(n),t:t,own:!!((A.where||{})[k+"|"+n]),l:w?w.l:0,as:w&&!o?w.as:null,set:!!o,q:!!(uns[k]||{})[n]}}
  var ob=cx.obj=[];if(A.main.length||!A.mods.length){var mr=names_(A.main).filter(function(n){return!nCon(n)&&!isPi[n]});Object.keys(G).forEach(function(n){if(mr.indexOf(n)<0)mr.push(n)});A.mods.forEach(function(m){m.glob.forEach(function(n){if(mr.indexOf(n)<0)mr.push(n)})});
    ob.push({m:"",r:mr.map(function(n){return row(n,S,"")}),c:A.consts.map(function(c){return[c[0],g(c[1])]}).concat(Object.keys(isPi).map(function(n){return[n,"3.14159…"]})),f:A.mods.map(function(m){return[m.n,m.fn?"Fonction":"Procédure"]})})}
  A.mods.forEach(function(m){var P={},st=sets(m.body),Sm=scope(m.body,m.ps,m.n);m.ps.forEach(function(p){P[p.n]=1});m.glob.forEach(function(n){P[n]=1});
    ob.push({m:m.n,r:names_(m.body).filter(function(n){return!P[n]&&!nCon(n)&&!isPi[n]&&!G[n]&&(st[n]||m.free[n]||!A.main.length)}).map(function(n){return row(n,Sm,m.n)})})});
  cx.tdnt=A.tdnt||[];
  var im=[];if(cx.imp.numpy)im.push("from numpy import array");if(cx.imp.math||cx.imp.pi)im.push("from math import "+[cx.imp.pi&&"pi",cx.imp.math&&"sqrt"].filter(Boolean).join(", "));if(cx.imp.random)im.push("from random import randint");
  if(im.length)im.push("");if(out.length&&(H.length||res.length))res.unshift("# Programme principal");else if(out.length)out.pop();
  if(out.length&&H.length){H.unshift(res.shift())}
  return im.concat(out,H,res).join("\n")}

/* ---------- écriture en algorithme ---------- */
/* « global » : la variable devient un paramètre (avec @ si le module la change), dans l'entête et à chaque appel */
function lift(A){var gl={},F={};A.mods.forEach(function(m){F[m.n]=m;for(var k in m.gl||{})gl[k]=1});if(!Object.keys(gl).length)return;
  function each(b,f){walk(b,function(s){if((s.k=="call"||s.k=="mcall")&&F[s.n])f(F[s.n],s);exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="call"&&e.u&&F[e.n])f(F[e.n],e)})})})}
  A.mods.forEach(function(m){var P={},st={},rd={};m.ps.forEach(function(p){P[p.n]=1});m.P=P;m.add={};
    walk(m.body,function(s){var t=s.k=="asg"?[s.t]:s.k=="read"?s.v:s.k=="mcall"?s.t:[];t.forEach(function(v){if(v.k=="id")st[v.n]=1});if(s.k=="for")st[s.v]=1;exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="id")rd[e.n]=1})})});
    for(var k in gl)if(!P[k]){if(m.gl[k]&&st[k])m.add[k]=2;else if(rd[k]&&(m.gl[k]||!st[k]))m.add[k]=1}});
  for(var i=0;i<A.mods.length+1;i++)A.mods.forEach(function(m){each(m.body,function(q){for(var k in q.add)if(!m.P[k])m.add[k]=Math.max(m.add[k]||0,q.add[k])})});
  [A.main].concat(A.mods.map(function(m){return m.body})).forEach(function(b){each(b,function(q,c){if(!c.up){c.up=1;c.a=c.a.concat(Object.keys(q.add).map(function(k){return{k:"id",n:k}}))}})});
  A.mods.forEach(function(m){Object.keys(m.add).forEach(function(k){m.ps.push({n:k,by:m.add[k]==2})})})}
function genAlgo(A,cx){
  lift(A);
  var F={},ret={};A.mods.forEach(function(m){F[m.n]=m});
  var str=function(t){return t=="Chaîne"||t=="Caractère"};
  function T1(e,V){if(!e)return null;switch(e.k){case"num":return/\./.test(e.v)?"Réel":"Entier";case"str":return e.v.length==1?"Caractère":"Chaîne";case"bool":case"cmp":case"in":return"Booléen";case"par":return T1(e.e,V);
    case"un":return e.o=="not"?"Booléen":T1(e.a,V);case"id":if(e.n=="pi"&&!V.pi)return"Réel";return V[e.n]||(A.decl[e.n]&&!A.decl[e.n].up?A.decl[e.n]:null);case"slice":return"Chaîne";case"idx":var b=T1(e.b,V);return b&&b.tab!==undefined?b.tab:str(b)?"Caractère":null;
    case"bin":if(e.o=="and"||e.o=="or")return"Booléen";if(e.o=="/")return"Réel";var a=T1(e.a,V),c=T1(e.b,V);if(e.o=="//"||e.o=="%")return a=="Réel"||c=="Réel"?"Réel":"Entier";if(e.o=="+"&&(str(a)||str(c)))return"Chaîne";if(a=="Réel"||c=="Réel")return"Réel";if(e.o=="+"&&(!a||!c))return a||c;return"Entier";
    case"call":if(e.b)return{long:"Entier",convch:"Chaîne",ent:"Entier",abs:T1(e.a[0],V),ord:"Entier",chr:"Caractère",arrondi:e.a.length>1?"Réel":"Entier",racinecarre:"Réel",alea:"Entier",float:"Réel",pos:"Entier",estnum:"Booléen",majus:"Chaîne"}[e.n]||null;return ret[e.n]||null}return null}
  function mrg(a,b){if(!a)return b;if(!b||a==b)return a;if(typeof a=="object"||typeof b=="object")return typeof a=="object"?a:b;if(a=="Entier"&&b=="Réel"||a=="Réel"&&b=="Entier")return"Réel";if(str(a)&&str(b))return"Chaîne";return a}
  var VM={};for(var k in A.decl)VM[k]=A.decl[k];
  A.mods.forEach(function(m){m.V={};m.ps.forEach(function(p){m.V[p.n]=null});for(var ak in m.arr||{})m.V[ak]=m.arr[ak]});
  function infer(b,V){walk(b,function(s){if(s.k=="asg"&&s.t.k=="id")V[s.t.n]=mrg(V[s.t.n],T1(s.e,V));if(s.k=="asg"&&s.t.k=="idx"){var z=s.t.b.n;if(V[z]&&V[z].tab===null)V[z]={tab:T1(s.e,V),dim:V[z].dim}}
      if(s.k=="read"&&s.v[0].k=="id")V[s.v[0].n]=mrg(V[s.v[0].n],s.ty);if(s.k=="read"&&s.v[0].k=="idx"&&V[s.v[0].b.n]&&V[s.v[0].b.n].tab===null)V[s.v[0].b.n]={tab:s.ty,dim:V[s.v[0].b.n].dim};if(s.k=="for")V[s.v]=mrg(V[s.v],"Entier");
      if(s.k=="mcall"&&F[s.n]&&F[s.n].rt)s.t.forEach(function(t,i){if(t.k=="id")V[t.n]=mrg(V[t.n],F[s.n].rt[i])});
      var cl=function(n,a){var m=F[n];if(m)a.forEach(function(x,i){if(m.ps[i]){m.V[m.ps[i].n]=mrg(m.V[m.ps[i].n],T1(x,V));if(x.k=="id"&&(m.ps[i].by||!V[x.n]))V[x.n]=mrg(V[x.n],m.V[m.ps[i].n])}})};if(s.k=="call"||s.k=="mcall")cl(s.n,s.a);exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="call"&&e.u)cl(e.n,e.a)})})})}
  for(var r=0;r<4;r++){infer(A.main,VM);A.mods.forEach(function(m){infer(m.body,m.V);
      if(r==1){var N=numeric(m.body);m.ps.forEach(function(p){if(m.V[p.n])return;var ix=0,ln=0,st=0;walk(m.body,function(s){if((s.k=="asg"&&s.t.k=="idx"&&s.t.b.n==p.n)||(s.k=="read"&&s.v[0].k=="idx"&&s.v[0].b.n==p.n))st=1;exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="idx"&&e.b.k=="id"&&e.b.n==p.n)ix=Math.max(ix,e.i.length);if(e.k=="call"&&e.b&&/^(long|majus|estnum|pos)$/.test(e.n)&&e.a.some(function(a){return a.k=="id"&&a.n==p.n}))ln=1;if(e.k=="slice"&&e.b.n==p.n)ln=1})})});
          m.V[p.n]=ix&&(st||!ln)?{tab:N[p.n+"[]"]?"Entier":null,dim:[],two:ix>1}:ln?"Chaîne":N[p.n]?"Entier":null})}
      var rs=null;walk(m.body,function(s){if(s.k=="ret"){rs=rs||[];s.e.forEach(function(e,i){rs[i]=mrg(rs[i],T1(e,m.V))})}});m.rt=rs;ret[m.n]=rs&&rs.length==1?rs[0]:null})}
  var V=VM;
  function g(e){switch(e.k){case"num":return e.v;case"str":return'"'+(e.v=="\\\\"?"\\":e.v)+'"';case"bool":return e.v?"Vrai":"Faux";case"id":return e.n;case"par":return"("+g(e.e)+")";case"un":return e.o=="not"?"non "+g(e.a.k=="cmp"||e.a.k=="in"?{k:"par",e:e.a}:e.a):"-"+g(e.a);
    case"bin":if(e.o=="and"||e.o=="or"){var pw=function(x){return g(x.k=="cmp"||x.k=="in"||x.k=="un"&&x.o=="not"||x.k=="bin"&&/^(and|or)$/.test(x.o)&&x.o!=e.o?{k:"par",e:x}:x)};return pw(e.a)+" "+OPA[e.o]+" "+pw(e.b)}
      return g(e.a)+" "+(OPA[e.o]||e.o)+" "+g(e.b);
    case"cmp":if(e.o.join()=="<=,<="){var ta=T1(e.x[0],V),tb=T1(e.x[2],V);if(ta==tb&&(ta=="Entier"&&T1(e.x[1],V)=="Entier"||ta=="Caractère"&&str(T1(e.x[1],V))))return g(e.x[1])+" ∈ ["+g(e.x[0])+".."+g(e.x[2])+"]"}return e.x.map(function(x,i){return(i?" "+(CMA[e.o[i-1]]||e.o[i-1])+" ":"")+g(x)}).join("");case"idx":return g(e.b)+"["+e.i.map(g).join(", ")+"]";
    case"in":return g(e.x)+" ∈ ["+e.s.map(function(v){return g(v[0])+(v[1]?".."+g(v[1]):"")}).join(", ")+"]";
    case"slice":cx.used.predef=1;return"Sous_chaine("+g(e.b)+", "+(e.x?g(e.x):"0")+", "+(e.y?g(e.y):"Long("+g(e.b)+")")+")";
    case"call":if(!e.b)return e.n+"("+e.a.map(g).join(", ")+")";var n=e.n,t=T1(e.a[0],V);
      if(n=="float"){if(str(t)||!t)n="valeur";else return g(e.a[0])}if(n=="ent"&&(str(t)))n="valeur";
      return NAMES[n]+"("+e.a.map(g).join(", ")+")"}}
  var js=function(x){return JSON.stringify(x,function(k,v){return k=="l"?undefined:v})};
  function gen(b,d){var o=[],pad="  ".repeat(d),put=function(s){o.push(pad+s)},blk=function(x){gen(x,d+1).forEach(function(z){o.push(z)})};
    /* traitement + while not (c) : même traitement  =>  Répéter … Jusqu'à c */
    b=b.slice();for(var i=0;i<b.length;i++){var w=b[i];if(w.k=="while"&&w.c.k=="un"&&w.c.o=="not"){var n=w.b.length;
        if(n&&i>=n&&js(b.slice(i-n,i))==js(w.b)){b.splice(i-n,n+1,{k:"rep",b:w.b,c:unp(w.c.a),l:w.l});cx.used.rep=1;i-=n;continue}
        var fl=w.c.a.k=="id"&&w.c.a.n,pv=b[i-1],la=w.b[n-1];if(fl&&/^fin\d*$/i.test(fl)&&pv&&pv.k=="asg"&&pv.t.n==fl&&pv.e.k=="bool"&&!pv.e.v&&la&&la.k=="asg"&&la.t.n==fl){var us=false;walk(w.b.slice(0,-1),function(s){exprs(s).forEach(function(x){walkE(x,function(e){if(e.n==fl)us=true})})});if(!us){b.splice(i-1,2,{k:"rep",b:w.b.slice(0,-1),c:la.e,l:w.l});cx.used.rep=1;i--}}}}
    b.forEach(function(s){switch(s.k){
      case"com":put("{ "+s.t+" }");break;case"bad":put("{ ligne "+s.l+" non traduite : "+s.t+" }");break;case"asg":put(g(s.t)+" ← "+g(s.e));break;
      case"write":put((s.nl?"Écrire_nl(":"Écrire(")+(s.a.length?s.a.map(g).join(", "):'""')+")");break;
      case"read":if(s.m){var q=[],sp=function(e){if(e.k=="bin"&&e.o=="+"){sp(e.a);sp(e.b)}else q.push(e.k=="call"&&e.b&&e.n=="convch"?e.a[0]:e)};sp(s.m);if(!(q.length==1&&q[0].k=="str"&&!q[0].v))put("Écrire("+q.map(g).join(", ")+")")}put("Lire("+g(s.v[0])+")");break;
      case"if":s.c.forEach(function(c,j){put((j?"Sinon Si ":"Si ")+g(unp(c[0]))+" Alors");blk(c[1])});if(s.e){put("Sinon");blk(s.e)}put("Fin Si");break;
      case"while":put("Tant que "+g(s.c)+" Faire");blk(s.b);put("Fin Tant que");break;case"rep":put("Répéter");blk(s.b);put("Jusqu'à "+g(s.c));break;
      case"for":put("Pour "+s.v+" de "+g(s.a)+" à "+g(s.z)+(s.s&&!(s.s.k=="num"&&s.s.v=="1")?" (Pas = "+g(s.s)+")":"")+" Faire");if(s.s&&s.s.k!="num"&&s.s.k!="un")cx.tip.push({l:s.l,m:"j'ai supposé que le pas est positif."});blk(s.b);put("Fin Pour");break;
      case"sel":put("Selon "+g(unp(s.e)));s.c.forEach(function(c){put(c.g?"  "+g(unp(s.e))+" si "+g(c.g)+" :":"  "+c.v.map(function(v){return g(v[0])+(v[1]?" .. "+g(v[1]):"")}).join(", ")+" :");gen(c.b,d+2).forEach(function(z){o.push(z)})});if(s.d){put("  Sinon");gen(s.d,d+2).forEach(function(z){o.push(z)})}put("Fin Selon");break;
      case"call":put(s.n+"("+s.a.map(g).join(", ")+")");break;case"mcall":put(s.n+"("+s.a.concat(s.t).map(g).join(", ")+")");break;
      case"ret":if(s.e.length>1)break;put("Retourner "+g(unp(s.e[0])));break}});return o}
  var tn=function(t){if(!t)return null;if(typeof t=="string")return t;return"Tableau de "+(t.dim.length>1?g(t.dim[0])+" lignes * "+g(t.dim[1])+" colonnes ":t.dim.length?g(t.dim[0])+" ":"")+(t.tab||"?")};
  var pt=function(t,n,l){if(!t){cx.tip.push({l:l,m:"complète le type de « "+n+" » : je ne peux pas le deviner."});return"?"}return typeof t=="string"?t.toLowerCase():NM(t)};
  /* un nom de type par sorte de tableau : Tab, Tab2… / Mat, Mat2… */
  var nk={};function NM(t){var b=t.dim.length>1||t.two?"Mat":"Tab",L=nk[b]=nk[b]||[],i;if(!t.tab)return b;i=L.indexOf(t.tab);if(i<0){L.push(t.tab);i=L.length-1}return b+(i?i+1:"")}
  for(var kk in A.decl)NM(A.decl[kk]);
  var out=[],tdo=[],nt={};
  /* @ : un tableau changé ici, ou par un module appelé, dans n'importe quel ordre */
  A.mods.forEach(function(m){m.mo={}});for(var mp=0;mp<=A.mods.length;mp++)A.mods.forEach(function(m){var mo=m.mo;walk(m.body,function(s){var t=s.k=="asg"?s.t:s.k=="read"?s.v[0]:null;if(t&&t.k=="idx")mo[t.b.n]=1;if(s.k=="call"&&F[s.n])s.a.forEach(function(a,i){if(a.k=="id"&&F[s.n].mo&&F[s.n].mo[(F[s.n].ps[i]||{}).n])mo[a.n]=1})});});
  A.mods.forEach(function(m){V=m.V;var fn=m.rt&&m.rt.length==1,mo={};if(m.rt&&m.rt.length>1){var last=m.body[m.body.length-1],ok=last&&last.k=="ret"&&last.e.every(function(e){return e.k=="id"}),c=0;walk(m.body,function(s){if(s.k=="ret")c++});if(!ok||c>1)cx.err.push({l:m.l,m:"une fonction renvoie un seul résultat. Pour plusieurs résultats, termine par « return a, b »."})}
    mo=m.mo;if(Object.keys(mo).length||m.rt&&m.rt.length>1||m.ps.some(function(p){return p.by}))cx.used.by=1;
    var ps=m.ps.map(function(p){var y=m.V[p.n];if(y&&y.tab!==undefined){var ny=NM(y);if(!nt[ny]||!nt[ny].dim.length)nt[ny]=y}return(mo[p.n]||p.by?"@":"")+p.n+" : "+pt(y,p.n,m.l)});
    if(m.rt&&m.rt.length>1)m.body[m.body.length-1].e.forEach(function(e,i){ps.push("@"+g(e)+" : "+pt(m.rt[i],g(e),m.l))});
    if(fn&&m.ps.some(function(p){return p.by}))cx.tip.push({l:m.l,m:"« "+m.n+" » renvoie un résultat et change aussi une autre variable : en algorithme, écris plutôt une procédure avec @."});
    out.push((fn?"Fonction ":"Procédure ")+m.n+" ("+ps.join(", ")+")"+(fn?" : "+pt(m.rt[0],m.n,m.l):""),"Début");out=out.concat(gen(m.body,1),["Fin",""]);
    var rows=[],skip={};m.ps.forEach(function(p){skip[p.n]=1});if(m.rt&&m.rt.length>1)m.body[m.body.length-1].e.forEach(function(e){skip[e.n]=1});
    Object.keys(m.V).forEach(function(k){if(!skip[k]&&!cx.flag(k,m.body))rows.push([k,tn(m.V[k])||"?"])});if(rows.length)tdo.push({t:"TDOL de "+m.n,r:rows})});
  V=VM;var bd=A.main;if(bd.length||!A.mods.length){out.push("Algorithme "+(A.mods.length?"Principal":"Programme"),"Début");out=out.concat(gen(bd,1),["Fin"]);
    var rows=[];Object.keys(VM).forEach(function(k){if(cx.flag(k,bd))return;var t=VM[k],nm=t&&t.tab!==undefined&&NM(t);if(nm&&!nt[nm])nm=null;if(nm&&t.dim.length){if(!nt[nm].dim.length)nt[nm]=t;else if(js(nt[nm].dim)!=js(t.dim))nm=null}rows.push([k,nm||tn(t)||"?"])});A.mods.forEach(function(m){rows.push([m.n,m.rt&&m.rt.length==1?"Fonction":"Procédure"])});if(rows.length)tdo.push({t:A.mods.length?"TDOG":"TDO",r:rows})}
  else out.pop();
  var nr=Object.keys(nt).filter(function(k){return nt[k].dim.length});if(nr.length)tdo.unshift({t:"TDNT",r:nr.map(function(k){return[k,tn(nt[k])]})});
  var pin=0;[A.main].concat(A.mods.map(function(m){return m.body})).forEach(function(b){walk(b,function(s){exprs(s).forEach(function(x){walkE(x,function(e){if(e.k=="id"&&e.n=="pi")pin=1})})})});
  if(pin&&!VM.pi&&!A.mods.some(function(m){return m.V.pi!==undefined})){var tt=tdo.filter(function(t){return/^TDOG?$/.test(t.t)})[0];if(!tt)tdo.push(tt={t:"TDO",r:[]});tt.r.push(["pi","Constante = 3.14159"])}
  cx.vt={"":VM};A.mods.forEach(function(m){cx.vt[m.n]=m.V});cx.tdo=tdo;return out.join("\n")}

/* ---------- décalages d'un algorithme : d'après les mots (Si, Pour, Fin Si…), jamais obligatoires ---------- */
function tidy(src){var st=[],w=[],cont=false,TOP=function(){return st[st.length-1]},
  dep=function(){return st.reduce(function(a,x){return a+(x.k=="selon"&&x.lab?2:1)},0)};
  src.split("\n").forEach(function(L){var n=nz(L.replace(/"[^"]*("|$)/g,'""').replace(/\/\/.*$/,"")).replace(/[’‘´`]/g,"'").trim(),m,d,var_=/^[a-z_0-9]+\s*(←|<-|:=|=|\[)/.test(n);
    if(!n){w.push(0);return}
    var pop=function(k){for(var i=st.length-1;i>=0;i--)if(st[i].k==k){st.length=i;return}if(TOP()&&TOP().k!="debut")st.pop()};
    if(!var_&&/^(fonction|procedure|algorithme|tdnt|t\.?d\.?o)\b/.test(n)){st=[];w.push(0);cont=false;return}
    if(!var_&&/^debut\b/.test(n)){st=[{k:"debut"}];w.push(0);cont=false;return}
    if(!var_&&(m=/^fin[ _]*(si|pour|tant[ _]*que|tq|selon)\b/.exec(n))){pop({si:"si",pour:"pour",selon:"selon"}[m[1]]||"tq");w.push(dep());cont=false;return}
    if(!var_&&/^jusqu\s*'?\s*a\b/.test(n)){pop("rep");d=dep()}
    else if(!var_&&/^fin\b\s*[.;]?$/.test(n)){st=[];w.push(0);cont=false;return}
    else if(!var_&&/^sinon\b/.test(n)){while(st.length>1&&!/^(si|selon)$/.test(TOP().k))st.pop();if(TOP()&&TOP().k=="selon")TOP().lab=false;d=TOP()&&TOP().k=="selon"?dep():Math.max(0,dep()-1);if(TOP()&&TOP().k=="selon")TOP().lab=true}
    else if(TOP()&&TOP().k=="selon"&&!cont&&/^[^:]*:(?!=)/.test(n)&&!/^(ecrire|lire|si|pour|tant|selon)\b/.test(n)){TOP().lab=false;d=dep();TOP().lab=true}
    else{d=dep();if(cont)d++;
      if(!var_&&!cont&&(m=/^(si|pour|tant[ _]*que|repeter|selon)\b/.exec(n))&&!/\bfin[ _]*(si|pour|tant|tq|selon)|\bjusqu/.test(n.slice(m[0].length)))st.push({k:/^tant/.test(m[1])?"tq":m[1]=="repeter"?"rep":m[1]})}
    w.push(d);cont=/\b(et|ou)$/.test(n)});
  return{w:w,next:dep()+(cont?1:0),out:src.split("\n").map(function(L,i){return L.trim()?"  ".repeat(w[i])+L.trim():""}).join("\n")}}

/* ---------- Python ou algorithme ? ---------- */
function lang(src){var p=0,a=0;src.split("\n").forEach(function(L){var n=nz(L).replace(/"[^"]*"/g,'""').trim();if(!n)return;
    if(/←|<-(?!\d)|:=/.test(n)||/^(debut|fin|fin ?(si|pour|tant ?que|selon)|si\b.*\balors|sinon|pour\b.*\bfaire|tant ?que|repeter|jusqu.*|ecrire(_nl)? ?\(.*|lire ?\(.*|procedure\b.*|fonction\b.*|algorithme\b.*|retourner\b.*|selon\b.*)/.test(n))a++;
    else if(/^(def \w+ ?\(|from \w+ import|import \w|elif\b|else ?:|if\b.*:|while\b.*:|for \w+ in\b|return\b|print ?\(|global \w|match\b.*:|case\b.*:)/.test(n)||/^[\w\[\], ]+ ?[-+*\/]?= ?[^=]/.test(n))p++});
  return p>2*a?"py":a>2*p?"algo":""}

/* ---------- entrée ---------- */
function cx0(){return{err:[],tip:[],used:{},tdo:[]}}
function done(cx,out){var s={},u=function(a){return a.filter(function(x){var k=(x.l||"")+x.m;if(s[k])return false;s[k]=1;return true}).sort(function(a,b){return(a.l||999)-(b.l||999)})};return{out:out,err:u(cx.err),tip:u(cx.tip),used:cx.used,tdo:cx.tdo}}
function run(src,p,g,ov){var cx=cx0(),out="";cx.ov=ov;cx.flag=function(){return false};if(!src.trim())return done(cx,"");
  try{out=g(p(src,cx),cx)}catch(e){if(e instanceof Err)cx.err.push({l:e.l,m:e.m});else{cx.err.push({m:"je n'arrive pas à traduire ce texte. Vérifie les lignes une par une."});cx.bug=String(e&&e.stack||e)}}var r=done(cx,out);r.bug=cx.bug;r.obj=cx.obj;r.vt=cx.vt;r.tdnt=cx.tdnt;return r}
var TRAD={tidy:tidy,lang:lang,/* ov : types choisis dans le tableau, { "": {n:"Réel"}, "moyenne": {s:"Réel"} } */
  algo2py:function(s,ov){var o={},k,r;for(k in ov||{})o[nz(k)]=ov[k];r=run(s,parseAlgo,genPy,o);if(!r.obj)return r;
    var v={};try{v=TRAD.py2algo(r.out).vt||{}}catch(e){}
    r.obj.forEach(function(b){var V=v[b.m]||{};b.r.forEach(function(x){if(!x.t){var t=V[x.p];x.t=t||null;if(!t)x.q=true}})});return r},
  py2algo:function(s){var QT=/\b(PyQt\d?|loadUi|QApplication|QMessageBox|QTableWidgetItem)\b|\.(show|exec_?|connect|text|setText|clear|setPlainText|addItem|currentText|isChecked|setRowCount|setColumnCount|insertRow|setItem|toPlainText)\b/,tx=s.split("\n");return run(s,parsePy,function(A,cx){
    var q=0;if(QT.test(s))cx.err=cx.err.filter(function(e){if(!e.l||!QT.test(tx[e.l-1]||""))return true;if(q++)return false;e.m="c'est la partie Qt (la fenêtre) : elle ne se traduit pas en algorithme. Garde seulement tes modules (def …).";return true});
    cx.flag=function(n,b){if(!/^fin\d*$/i.test(n))return false;var r=false;walk(b,function(s){if(s.k=="while"&&s.c.k=="un"&&s.c.a.k=="id"&&s.c.a.n==n){var o=0;walk(b,function(q){exprs(q).forEach(function(x){walkE(x,function(e){if(e.k=="id"&&e.n==n)o++})})});if(o==3)r=true}});return r};
    if(cx.err.length==0)A.main.concat.apply(A.main,A.mods.map(function(m){return m.body}));
    [A.main].concat(A.mods.map(function(m){return m.body})).forEach(function(b){var N=numeric(b,true);walk(b,function(s){if(s.k=="read"&&s.ty=="Chaîne"&&N[root_(s.v[0])]){cx.err.push({l:s.l,m:"input() donne du texte. Pour calculer avec « "+(s.v[0].n||s.v[0].b.n)+" », écris int(input(…)) ou float(input(…))."});s.ty="Entier"}})});
    return genAlgo(A,cx)})}};
root.TRAD=TRAD;if(typeof module!="undefined"&&module.exports)module.exports=TRAD;
})(typeof window!="undefined"?window:globalThis);

/* ===== Interface ===== */
(function(){"use strict";if(typeof document=="undefined")return;
var CSS=".tr{background:#fff;border:1px solid var(--line);border-radius:20px;padding:16px;box-shadow:var(--shadow)}.tr *{box-sizing:border-box}.tr-cl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line)}.tr-cl span{color:var(--muted)}.tr-cl button{margin-left:auto}.tr-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}.tr-l{flex:1;font-weight:800;font-size:17px}.tr-l:last-child{text-align:left}.tr button{font:700 14px var(--font);cursor:pointer;border-radius:999px;border:1.5px solid var(--line);background:#fff;color:var(--ink);padding:9px 14px;min-height:42px}.tr button:hover{border-color:var(--orange)}.tr button:focus-visible,.tr textarea:focus-visible{outline:3px solid var(--peach);outline-offset:2px}.tr .tr-sw{background:var(--orange);border-color:var(--orange);color:#fff}.tr-g{display:grid;grid-template-columns:1fr 1fr;grid-template-areas:'l r' 'm m';gap:0 12px}.tr-g>div{min-width:0}.tr-g .tr-m{grid-area:m}.tr-g .tr-td{grid-area:t}.tr-g.a{grid-template-areas:'l r' 't r' 'm m'}.tr-g.p{grid-template-areas:'l r' 'l t' 'm m'}.tr-b{background:#24140d;border-radius:14px;min-height:270px;display:flex;color:#fff7ef;font:14px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow:hidden;min-width:0}.tr-n{padding:12px 6px 12px 10px;color:#b98f78;text-align:right;user-select:none;white-space:pre;min-width:34px;overflow:hidden}.tr-n i{font-style:normal;display:block}.tr-n .bad{background:#c2301f;color:#fff;border-radius:4px;padding:0 3px}.tr textarea{flex:1;min-width:0;border:0;background:none;color:inherit;font:inherit;padding:12px 10px 12px 6px;resize:none;white-space:pre;overflow:auto;tab-size:4}.tr textarea::placeholder{color:#b98f78}.tr-o{flex:1;margin:0;padding:12px 14px;overflow:auto;white-space:pre;min-width:0;font:inherit}.tr-o .c{color:#ffb27a}.tr-k{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.tr .tr-k button{min-width:42px;padding:6px 10px;border-radius:10px;font-family:ui-monospace,Menlo,Consolas,monospace}.tr-a{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0;align-items:center}.tr-a.x{margin:0 0 12px}.tr-a span{font-size:14px;color:var(--muted)}.tr-m{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:8px}.tr-m li{border-radius:12px;padding:10px 14px;font-size:15px;line-height:1.5;background:#fdeceb;color:#8a1f14}.tr-m li.t{background:var(--cream2);color:var(--ink2)}.tr-m li.ok{background:#e4f7ea;color:#14532d}.tr details{margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--cream)}.tr summary{font-weight:800;cursor:pointer}.tr-w{padding:0;margin:10px 0 0;list-style:none;display:grid;gap:10px;font-size:15px}.tr-w code{background:var(--cream2);border-radius:6px;padding:1px 6px;font-size:14px}.tr-w a{color:#a3401a;font-weight:700}.tr-w em{display:block;font-style:normal;color:var(--muted);font-size:14px}.tr-td>details{margin-top:12px;padding:0}.tr-td summary{padding:12px 14px;min-height:44px}.tr-td summary small{font-weight:600;color:var(--muted);font-size:14px}.tr-td .q{display:inline-block;background:#ffe9c7;color:#7a4300;border-radius:999px;padding:1px 10px;font-size:13px;font-weight:700;margin-left:4px;white-space:nowrap}.tr-in{padding:0 12px 12px}.tr-in details{margin-top:8px;padding:0;background:#fff}.tr-in details .tr-x{padding:0 10px 10px}.tr-x p{margin:0;padding:2px 4px;color:var(--muted);font-size:14.5px}.tr-x table{width:100%;border-collapse:collapse;font-size:15px;background:#fff}.tr-x th,.tr-x td{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:middle}.tr-x th{background:var(--cream2)}.tr-x td:first-child{font-family:ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;min-width:88px}.tr-x tr.w td{background:#fff6e6}.tr-x select,.tr-x input{font:600 16px var(--font);color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:7px 8px;min-height:42px;max-width:100%}.tr-x input{width:66px}.tr .tr-x .ok{padding:6px 12px;border-color:#e3a64a;margin:3px 0 3px 6px}.tr-x .z{display:inline-flex;flex-wrap:wrap;gap:5px;align-items:center}.tr .tr-cpt{margin-top:10px}@media(max-width:760px){.tr{padding:12px;border-radius:16px}.tr-g{grid-template-columns:1fr;grid-template-areas:'l' 'm' 'r'}.tr-g.a{grid-template-columns:1fr;grid-template-areas:'l' 'm' 't' 'r'}.tr-g.p{grid-template-columns:1fr;grid-template-areas:'l' 'm' 'r' 't'}.tr-g.a .tr-td{margin:0 0 14px}.tr-g .tr-m{margin:0 0 12px}.tr-b{min-height:210px}.tr textarea{font-size:16px}.tr-n{font-size:16px}.tr-o{font-size:14px}.tr-l{font-size:16px}}";
/* règle -> [clé, cours, explication] ; affichée seulement si le programme l'utilise */
var W=[["asg","operations-elementaires","<code>x ← 5</code> devient <code>x = 5</code>. En Python, un seul <code>=</code> veut dire « mets la valeur dans x »."],
["cmp","si-sinon","Comparer <code>x = 5</code> devient <code>x == 5</code>, et <code>≠</code> devient <code>!=</code>. Le double <code>==</code> pose une question : « est-ce égal ? »"],
["divmod","operations-elementaires","<code>div</code> devient <code>//</code> (quotient) et <code>mod</code> devient <code>%</code> (reste). Exemple : 17 div 5 = 3 et 17 mod 5 = 2."],
["es","operations-elementaires","<code>Lire(n)</code> devient <code>n = int(input())</code> : <code>input()</code> donne toujours du texte, donc on met <code>int</code> pour un entier et <code>float</code> pour un réel."],
["si","si-sinon","<code>Alors</code> devient <code>:</code>. Python n'a pas de « Fin Si » : c'est le décalage vers la droite (4 espaces) qui montre ce qui est dans le Si."],
["selon","si-sinon","<code>Selon</code> devient <code>match</code>, chaque cas devient <code>case</code>, et <code>Sinon</code> devient <code>case _</code>."],
["pour","boucle-pour","<code>Pour i de 1 à n</code> devient <code>range(1, n + 1)</code> : <code>range</code> s'arrête juste avant la dernière valeur, donc on ajoute 1."],
["pas","boucle-pour","Le pas est la 3<sup>e</sup> valeur de <code>range</code>. S'il est négatif, on enlève 1 à la fin au lieu d'ajouter 1."],
["tq","repeter-tant-que","<code>Tant que … Faire</code> devient <code>while … :</code>. On répète tant que la condition est vraie."],
["rep","repeter-tant-que","Python n'a pas de « Répéter ». On écrit <code>while not (condition d'arrêt)</code>, et le traitement se fait au moins une fois. Jamais <code>break</code> : les conventions du ministère ne l'utilisent pas."],
["idx","tableaux","Les cases d'un tableau commencent à 0 : la première est <code>T[0]</code>, la dernière est <code>T[n-1]</code>."],
["mat","matrices","<code>M[i, j]</code> devient <code>M[i][j]</code> : d'abord la ligne, puis la colonne."],
["sp","sous-programmes","<code>Fonction</code> et <code>Procédure</code> deviennent <code>def</code>, et <code>Retourner</code> devient <code>return</code>."],
["by","sous-programmes","<code>@</code> veut dire que le module change la variable. En Python, pour un entier, un réel ou un texte, on renvoie la nouvelle valeur avec <code>return</code>. Un tableau est changé directement."],
["predef","operations-elementaires","Les fonctions prédéfinies changent de nom : <code>Long</code> → <code>len</code>, <code>Convch</code> → <code>str</code>, <code>Ent</code> → <code>int</code>, <code>RacineCarré</code> → <code>sqrt</code>…"]];
var NM={selon:"« Selon »",tq:"« Tant que »",rep:"« Répéter »",idx:"les tableaux",mat:"les matrices",sp:"les fonctions et procédures"};
var EX={base:[["Pair ou impair",'n : entier\nDébut\n  Écrire("Donner n : ")\n  Lire(n)\n  Si n mod 2 = 0 Alors\n    Écrire(n, " est pair")\n  Sinon\n    Écrire(n, " est impair")\n  Fin Si\nFin'],
["Somme de 1 à n",'n : entier\nDébut\n  Écrire("Donner n : ")\n  Lire(n)\n  s ← 0\n  Pour i de 1 à n Faire\n    s ← s + i\n  Fin Pour\n  Écrire("La somme est :", s)\nFin']],
boucle:["Saisie contrôlée",'n : entier\nDébut\n  Répéter\n    Écrire("Donner n (1 à 9) : ")\n    Lire(n)\n  Jusqu\'à (n ≥ 1) et (n ≤ 9)\n  Écrire("Merci :", n)\nFin'],
tab:["Maximum d'un tableau",'T : Tableau de 20 entiers\nn : entier\n\nProcédure remplir (@T : Tab, n : entier)\nDébut\n  Pour i de 0 à n-1 Faire\n    Écrire("T[", i, "] = ")\n    Lire(T[i])\n  Fin Pour\nFin\n\nFonction maximum (T : Tab, n : entier) : entier\nDébut\n  m ← T[0]\n  Pour i de 1 à n-1 Faire\n    Si T[i] > m Alors\n      m ← T[i]\n    Fin Si\n  Fin Pour\n  Retourner m\nFin\n\nAlgorithme Principal\nDébut\n  n ← 5\n  remplir(T, n)\n  Écrire("Maximum :", maximum(T, n))\nFin'],
err:["Trouve l'erreur",'n : entier\nDébut\n  Lire(n)\n  Si n > 0\n    n = n - 1\n  Fin Si\n  Écrire(n)\nFin']};
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e}
var KEY="sh-tr-cls",EXK="sh-tr-ex";
/* page du traducteur : on choisit d'abord sa classe (retenue sur l'appareil, modifiable) */
function pick(box){var c=box.querySelector(".trc");if(!c)return mount(box);var bs=[].slice.call(c.querySelectorAll("button")),k=null;
  function open(b,focus){box.dataset.no=b.dataset.no;["cname","ok","lim"].forEach(function(a){box.dataset[a]=b.dataset[a]||""});try{localStorage.setItem(KEY,b.dataset.k);localStorage.setItem("sh-fcls",b.dataset.k)}catch(e){}if(window.shBar)shBar(b.dataset.k);
    var t=mount(box,function(st){box.dataset.st=JSON.stringify(st);delete box.dataset.on;box.textContent="";box.append(c);if(window.shBar)shBar("");c.scrollIntoView({block:"center"});bs[0].focus({preventScroll:true})});if(focus)t.focus({preventScroll:true})}
  bs.forEach(function(b){b.onclick=function(){open(b,innerWidth>760)}});
  try{k=localStorage.getItem(KEY)}catch(e){}var b=bs.filter(function(x){return x.dataset.k==k})[0];if(b)open(b)}
function mount(box,change){if(box.dataset.on)return;box.dataset.on=1;
  if(!document.getElementById("tr-css")){var st=el("style");st.id="tr-css";st.textContent=CSS;document.head.appendChild(st)}
  var no=(box.dataset.no||"").split(",").filter(Boolean),cn=box.dataset.cname||"",a2p=true,last=null,tm,R=TRAD,busy=0,esc=0,note="",nLines=1;
  var w=el("div","tr");w.setAttribute("data-clarity-mask","true");
  var top=el("div","tr-top"),l1=el("div","tr-l"),sw=el("button","tr-sw","⇄\u00a0 Inverser"),l2=el("div","tr-l");sw.type="button";top.append(l1,sw,l2);
  var g=el("div","tr-g"),b1=el("div","tr-b"),nb=el("div","tr-n"),ta=el("textarea"),b2=el("div","tr-b"),o=el("pre","tr-o");
  nb.setAttribute("aria-hidden","true");ta.spellcheck=false;ta.setAttribute("autocapitalize","off");ta.setAttribute("autocomplete","off");ta.setAttribute("autocorrect","off");o.tabIndex=0;b1.append(nb,ta);b2.append(o);
  var keys=el("div","tr-k"),act=el("div","tr-a"),cp=el("button","","📋 Copier le résultat"),cl=el("button","","Effacer"),msg=el("ul","tr-m"),tdo=el("div","tr-td"),ov={},opn={},why=el("details"),su=el("summary"),wl=el("ul","tr-w"),exs=el("div","tr-a x");
  cp.type=cl.type="button";act.append(cp,cl);msg.setAttribute("aria-live","polite");why.append(su,wl);
  exs.append(el("span","","Essaie un exemple :"));
  var list=EX.base.slice();if(no.indexOf("rep")<0)list.push(EX.boucle);if(no.indexOf("sp")<0)list.push(EX.tab);list.push(EX.err);
  list.forEach(function(x){var b=el("button","",x[0]);b.type="button";b.onclick=function(){note="";ov={};opn={};if(a2p)ta.value=x[1];else ta.value=x===EX.err?'n = int(input())\nif n > 0\n    n = n - 1\nprint(n)':R.algo2py(x[1]).out;go()};exs.append(b)});
  var L=el("div"),D=el("div");L.style.gridArea="l";D.style.gridArea="r";L.append(b1,keys);D.append(b2,act);g.append(L,D,msg);if(change){var cb=el("div","tr-cl"),cg=el("button","","Changer");cb.append(el("b","","🎓 "+cn));cg.type="button";cg.onclick=function(){change({v:ta.value,a:a2p,o:ov})};cb.append(cg);w.append(cb)}if(box.dataset.ok){var sc=el("p","trx-s"),lm=box.dataset.lim;sc.append(el("b","","✅ Fait pour les chapitres de base :")," "+box.dataset.ok);if(lm)sc.append(el("br"),el("b","","⚠️ Pas encore :")," "+lm);w.append(sc)}g.append(tdo);w.append(top,exs,g,why);box.textContent="";box.append(w);
  function ins(s){var i=ta.selectionStart,j=ta.selectionEnd;ta.focus();if(!document.execCommand||!document.execCommand("insertText",false,s)){ta.value=ta.value.slice(0,i)+s+ta.value.slice(j);ta.selectionStart=ta.selectionEnd=i+s.length}go()}
  function side(){g.className="tr-g "+(a2p?"a":"p");l1.textContent=a2p?"Algorithme":"Python";l2.textContent=a2p?"Python":"Algorithme";ta.setAttribute("aria-label","Ton "+(a2p?"algorithme":"programme Python"));o.setAttribute("aria-label","Traduction en "+(a2p?"Python":"algorithme"));
    ta.placeholder=a2p?"Écris ou colle ton algorithme ici…":"Écris ou colle ton programme Python ici…";keys.textContent="";
    (a2p?["←","≠","≤","≥","∈"].concat(no.indexOf("sp")<0?["@","[","]"]:[]):["⇥","⇤",":","==","!=","(",")","[","]","\"","//","%"]).concat(a2p?["✨ Ranger les lignes"]:[]).forEach(function(k){var b=el("button","",k),sh=k=="⇥"?1:k=="⇤"?-1:0;b.type="button";b.setAttribute("aria-label",sh>0?"Décaler la ligne à droite":sh?"Ramener la ligne à gauche":k[0]=="✨"?"Ranger les lignes : décalages automatiques":"Insérer "+k);b.onmousedown=function(e){e.preventDefault()};b.onclick=function(){sh?shift(sh):k[0]=="✨"?range():ins(k)};keys.append(b)})}
  /* remplace un morceau en gardant « annuler » (Ctrl + Z) */
  function put(i,j,s,a,b){if(ta.value.slice(i,j)!==s){ta.focus({preventScroll:true});ta.setSelectionRange(i,j);busy=1;var ok=false;try{ok=document.execCommand(s?"insertText":"delete",false,s)}catch(e){}if(!ok)ta.setRangeText(s,i,j,"end");busy=0}ta.setSelectionRange(a,b==null?a:b)}
  function bol(p){return ta.value.lastIndexOf("\n",p-1)+1}
  function lead(i){return/^ */.exec(ta.value.slice(i))[0].length}
  /* met la ligne qui commence en i à n espaces, le curseur suit */
  function setInd(i,n){var k=lead(i),p=ta.selectionStart;if(k==n)return;put(i,i+k," ".repeat(n),p<i?p:Math.max(i+n,p+n-k))}
  function flip(){a2p=!a2p;ov={};opn={};side();clearTimeout(tm);go()}
  function range(){if(R.lang(ta.value)=="py"){flip();return}var v=ta.value.replace(/\t/g,"  "),p=ta.selectionStart,b=bol(p),ln=ta.value.slice(0,b).split("\n").length-1,col=Math.max(0,p-b-lead(b)),t=R.tidy(v).out,ls=t.split("\n"),q=0;for(var i=0;i<ln;i++)q+=ls[i].length+1;put(0,ta.value.length,t,Math.min(t.length,q+/^ */.exec(ls[ln]||"")[0].length+col));go()}
  function shift(s){var N=a2p?2:4,i=bol(ta.selectionStart),e=ta.selectionEnd,A=ta.selectionStart,B=e,t=ta.value.slice(i,e),many=t.indexOf("\n")>=0;
    if(!many){var k=lead(i);setInd(i,Math.max(0,s>0?(Math.floor(k/N)+1)*N:(Math.ceil(k/N)-1)*N));go();return}
    var o=t.split("\n").map(function(L){return s>0?(L?" ".repeat(N)+L:L):L.replace(new RegExp("^ {1,"+N+"}"),"")}).join("\n");put(i,e,o,i,i+o.length);go()}
  /* après Entrée : la ligne finie se place, la nouvelle commence au bon endroit */
  function nl(){var p=ta.selectionStart,i=bol(p),v=ta.value;if(p!=ta.selectionEnd||!i)return;var pi=bol(i-1),pl=v.slice(pi,i-1),n;
    if(a2p){var t=R.tidy(v.slice(0,i-1));if(pl.trim())setInd(pi,2*t.w[t.w.length-1]);n=2*t.next}
    else{var k=/^ */.exec(pl)[0].length,c=pl.replace(/#.*$/,"").trim();
      if(/^(else|elif\b.*)\s*:$/.test(c)){var U=v.slice(0,pi).split("\n").reverse(),z=null;U.some(function(x){if(!x.trim())return false;var q=/^ */.exec(x)[0].length;if(q<=k&&/^\s*(if|elif)\b/.test(x)){z=q;return true}if(q<k&&!/^\s*(if|elif|else|for|while)\b/.test(x))return true;return false});if(z!==null&&z<k){setInd(pi,z);k=z}}
      n=/:$/.test(c)?k+4:/^(return|pass|break)\b/.test(c)?Math.max(0,k-4):k}
    i=bol(ta.selectionStart);setInd(i,n)}
  /* « Fin Si », « Sinon », « Jusqu'à » se placent dès qu'ils sont écrits */
  function closeLine(){var p=ta.selectionStart,i=bol(p),e=ta.value.indexOf("\n",p);if(e<0)e=ta.value.length;if(e!=p||!a2p)return;
    if(/^ *(fin[ _]*(si|pour|tant[ _]*que|selon)|sinon|jusqu['’]?[àa])$/i.test(ta.value.slice(i,p))){var t=R.tidy(ta.value.slice(0,p));setInd(i,2*t.w[t.w.length-1])}}
  function fromPy(r){var o={},k,n;for(k in r.vt||{}){o[k]={};for(n in r.vt[k]){var t=r.vt[k][n];if(t&&!(isT(t)&&!t.dim.length))o[k][n]=t}}return o}
  /* ---- TDO : une table par partie (TDNT, TDOG, un TDOL par module) ---- */
  var TYS=["Entier","Réel","Chaîne","Caractère","Booléen"],Dn=function(d){return d.k=="num"?d.v:d.k=="id"?d.n:d.k=="bin"?Dn(d.a)+" "+d.o+" "+Dn(d.b):d.k=="par"?"("+Dn(d.e)+")":"?"},
    isT=function(t){return t&&t.tab!==undefined},txtT=function(t){return!t?"?":isT(t)?"Tableau de "+(t.dim.length>1?Dn(t.dim[0])+" lignes * "+Dn(t.dim[1])+" colonnes ":t.dim.length?Dn(t.dim[0])+" ":"")+(t.tab||"?"):t};
  /* change le type : dans la déclaration si l'élève l'a écrite, sinon dans la mémoire du tableau */
  function setType(m,x,t){var L=ta.value.split("\n"),q=x.own&&x.l&&/^(\s*)([^:|]+?)(\s*[:|]\s*)(.+)$/.exec(L[x.l-1]);
    if(q){var ns=q[2].split(",").map(function(n){return n.trim()}),v=txtT(t);v=isT(t)?v:v.toLowerCase();if(ns.length>1){var rest=ns.filter(function(n){return n!=x.n});L[x.l-1]=q[1]+rest.join(", ")+q[3]+q[4];L.splice(x.l,0,q[1]+x.n+q[3]+v)}else L[x.l-1]=q[1]+q[2]+q[3]+v;ta.value=L.join("\n")}
    else(ov[m]=ov[m]||{})[x.n]=t;go()}
  function cell(m,x){var td=el("td"),z=el("span","z"),t=x.t,key=m+"|"+x.n;if(x.as){td.textContent=x.as;return td}
    var sel=function(v,lab,f,k){var s=el("select");s.setAttribute("aria-label",lab);s.dataset.k=k;if(!v)s.append(new Option("choisir…",""));TYS.forEach(function(y){s.append(new Option(y,y,false,y==v))});s.onchange=function(){if(s.value)f(s.value)};return s};
    if(isT(t)){z.append(el("span","","Tableau de"));t.dim.forEach(function(d,i){if(d.k=="num"){var n=el("input");n.type="number";n.min=1;n.max=1000;n.value=d.v;n.dataset.k=key+i;n.setAttribute("aria-label",(t.dim.length>1?i?"Colonnes":"Lignes":"Nombre de cases")+" de "+x.n);n.onchange=function(){var v=Math.min(1000,Math.max(1,parseInt(n.value,10)||20));setType(m,x,{tab:t.tab||"Entier",dim:t.dim.map(function(e,j){return j==i?{k:"num",v:String(v)}:e})})};z.append(n)}else z.append(el("b","",Dn(d)));if(t.dim.length>1)z.append(el("span","",i?"colonnes":"lignes *"))});
      z.append(sel(t.tab,"Type des cases de "+x.n,function(v){setType(m,x,{tab:v,dim:t.dim})},key))}
    else z.append(sel(t,"Type de "+x.n,function(v){setType(m,x,v)},key));td.append(z);
    if(x.q&&t){var b=el("button","ok","✓ C'est bon");b.type="button";b.setAttribute("aria-label",x.n+" : le type proposé est bon");b.onclick=function(){setType(m,x,t)};td.append(b)}return td}
  function table(rows,h1,h2){var t=el("table"),h=el("tr");h.append(el("th","",h1),el("th","",h2));t.append(h);rows.forEach(function(r){t.append(r)});return t}
  function line(a,b,c){var q=el("tr",c||"");q.append(el("td","",a),typeof b=="string"?el("td","",b):b);return q}
  function fold(k,open,title,small,nq,body,cl){var d=el("details",cl||""),su=el("summary","",title+" ");if(small)su.append(el("small","",small));if(nq)su.append(el("span","q","⚠️ "+nq+" à vérifier"));
    if(open&&nq)opn[k]=true;d.open=k in opn?opn[k]:open;su.onclick=function(){setTimeout(function(){opn[k]=d.open},0)};d.append(su,body);return d}
  function tables(r){var P=[],nb=0,nq=0,wide=innerWidth>760,pl=function(n){return n+" objet"+(n>1?"s":"")};
    if(a2p){if(!r.obj)return void(ta.value.trim()||(tdo.textContent=""));
      if(r.tdnt.length)P.push(["TDNT",r.tdnt.map(function(z){return line(z[0],z[1])}),0,1]);
      r.obj.forEach(function(b){var q=0,n=b.r.length+(b.c||[]).length+(b.f||[]).length,rows=b.r.map(function(x){if(x.q)q++;return line(x.n,cell(b.m,x),x.q?"w":"")}).concat((b.c||[]).map(function(c){return line(c[0],"Constante = "+c[1])}),(b.f||[]).map(function(f){return line(f[0],f[1])}));nb+=n;nq+=q;P.push([b.m?"TDOL de "+b.m:r.obj.length>1?"TDOG":"TDO",rows,q])})}
    else{var ls=r.out?r.tdo.slice():[],rk=function(x){return x.t=="TDNT"?0:/^TDOL/.test(x.t)?2:1};ls.sort(function(a,b){return rk(a)-rk(b)});ls.forEach(function(x){nb+=x.t=="TDNT"?0:x.r.length;P.push([x.t,x.r.map(function(z){return line(z[0],z[1])}),0,x.t=="TDNT"])})}
    var ae=document.activeElement,fk=tdo.contains(ae)&&ae.dataset.k;tdo.textContent="";if(!nb)return;
    var box=el("div","tr-in"),many=P.length>1;P.forEach(function(p){var x=el("div","tr-x");x.append(p[1].length?table(p[1],p[3]?"Nouveau type":"Objet",p[3]?"Définition":"Type / Nature"):el("p","","Aucun objet local."));
      if(!many){box.append(x);return}box.append(fold(p[0],p[2]>0||!/^TDOL/.test(p[0])||!a2p&&P.length<4,p[0],p[3]?"":p[1].length?pl(p[1].length):"aucun objet local",p[2],x))});
    var c=el("button","tr-cpt","📋 Copier le TDO");c.type="button";c.onclick=function(){copyT(P,c)};box.append(c);
    tdo.append(fold("*",wide||!a2p||nq>0,"📋 TDO :",pl(nb),nq,box));if(fk){var f=[].slice.call(tdo.querySelectorAll("[data-k]")).filter(function(z){return z.dataset.k==fk})[0];if(f)f.focus({preventScroll:true})}}
  /* copie en vrai tableau pour Word, et en texte ailleurs */
  function copyT(P,btn){var tx="",h=el("div"),val=function(td){var o="";(function w(n){n.childNodes.forEach(function(c){if(c.nodeType==3)o+=c.nodeValue;else if(c.tagName=="SELECT"||c.tagName=="INPUT")o+=" "+(c.value||"?")+" ";else if(c.tagName!="BUTTON")w(c)})})(td);return o.replace(/\s+/g," ").trim()};
    P.forEach(function(p){if(!p[1].length)return;var t=el("table");t.border=1;t.style.borderCollapse="collapse";h.append(el("p","",p[0]));tx+=p[0]+"\n";p[1].forEach(function(r){var a=val(r.children[0]),b=val(r.children[1]),q=el("tr");q.append(el("td","",a),el("td","",b));t.append(q);tx+=a+"\t"+b+"\n"});h.append(t);tx+="\n"});
    var ok=function(){btn.textContent="✅ Copié";setTimeout(function(){btn.textContent="📋 Copier le TDO"},1500)},C=navigator.clipboard;if(!C)return;
    if(window.ClipboardItem&&C.write)C.write([new ClipboardItem({"text/html":new Blob([h.innerHTML],{type:"text/html"}),"text/plain":new Blob([tx],{type:"text/plain"})})]).then(ok,function(){C.writeText(tx).then(ok,function(){})});else C.writeText(tx).then(ok,function(){})}
  function go(){nLines=ta.value.split("\n").length;var r=last=a2p?R.algo2py(ta.value,ov):R.py2algo(ta.value),bad={};r.err.forEach(function(e){if(e.l)bad[e.l]=1});
    var n=Math.max(1,ta.value.split("\n").length);nb.textContent="";for(var i=1;i<=n;i++)nb.append(el("i",bad[i]?"bad":"",i));b1.style.minHeight=b2.style.minHeight=Math.min(480,Math.max(innerWidth>760?270:210,n*(innerWidth>760?22.5:25.7)+30))+"px";nb.scrollTop=ta.scrollTop;
    o.textContent="";if(!r.out)o.append(el("span","c",ta.value.trim()?"La traduction arrive dès que la première erreur est corrigée.":"La traduction apparaît ici."));
    else r.out.split("\n").forEach(function(z){o.append(/^\s*[#{]/.test(z)?el("span","c",z+"\n"):document.createTextNode(z+"\n"))});
    msg.textContent="";if(note)msg.append(el("li","t",note));
    /* mauvais côté : un seul message et un bouton, pas une liste d'erreurs */
    var lg=r.err.length?R.lang(ta.value):"";if(lg&&(lg=="py")==a2p&&ta.value.trim().indexOf("\n")>0){var li=el("li","t","C'est "+(a2p?"du Python":"un algorithme")+". "),fb=el("button","tr-sw","⇄ Traduire en "+(a2p?"algorithme":"Python"));fb.type="button";fb.onclick=flip;li.append(fb);msg.append(li);nb.querySelectorAll(".bad").forEach(function(z){z.className=""});o.textContent="";o.append(el("span","c","La traduction apparaît ici."));tdo.textContent="";wl.textContent="";why.hidden=true;return}
    r.err.slice(0,5).forEach(function(e){msg.append(el("li","",(e.l?"Ligne "+e.l+" : ":"")+e.m))});if(r.err.length>5)msg.append(el("li","","… et "+(r.err.length-5)+" autres. Corrige d'abord les premières."));
    if(!r.err.length)r.tip.filter(function(e){return!e.tb}).slice(0,4).forEach(function(e){msg.append(el("li","t","💡 "+(e.l?"Ligne "+e.l+" : ":"")+e.m))});
    var out=no.filter(function(k){return r.used[k]&&NM[k]});if(out.length)msg.append(el("li","t","📚 Pas encore au programme de "+cn+" : "+out.map(function(k){return NM[k]}).join(", ")+"."));
    if(r.out&&!r.err.length)msg.prepend(el("li","ok","✅ Traduction terminée, aucune erreur d'écriture trouvée."));
    tables(r);
    var ru=W.filter(function(x){return r.used[x[0]]&&!(x[0]=="idx"&&r.used.mat)});why.hidden=!r.out||!ru.length;su.textContent="Pourquoi ? Les "+(ru.length>1?ru.length+" règles utilisées":"règles utilisées")+" ici";wl.textContent="";
    ru.forEach(function(x){var li=el("li");li.innerHTML=x[2];if(no.indexOf(x[0])<0){var a=el("a","","Revoir le cours →");a.href="/chapitres/"+x[1]+"/";li.append(" ",a)}wl.append(li)})}
  sw.onclick=function(){note="";if(last&&last.out&&!last.err.length){var nv=a2p?{}:fromPy(last);ta.value=last.out;ov=nv}else ov={};opn={};a2p=!a2p;side();go()};
  cl.onclick=function(){note="";ta.value="";ov={};opn={};go();ta.focus()};
  cp.onclick=function(){if(!last||!last.out)return;var ok=function(){cp.textContent="✅ Copié";setTimeout(function(){cp.textContent="📋 Copier le résultat"},1500)};if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(last.out).then(ok,function(){});else{var t=el("textarea");t.value=last.out;document.body.append(t);t.select();document.execCommand("copy");t.remove();ok()}};
  ["focus","blur"].forEach(function(n){ta.addEventListener(n,function(){document.body.classList.toggle("tr-typing",n=="focus")})});ta.addEventListener("scroll",function(){nb.scrollTop=ta.scrollTop});
  ta.addEventListener("input",function(e){if(!busy){var y=e.inputType||"";
      var ln=ta.value.split("\n").length,more=ln-nLines>1&&!/^history|^delete/.test(y)||ln>1&&/^insertFrom(Paste|Drop)$/.test(y);nLines=ln;
      note="";if(more){var lg=R.lang(ta.value);if(lg&&(lg=="py")==a2p){flip();note="🔁 J'ai reconnu "+(a2p?"un algorithme":"du Python")+" : j'ai changé le sens de la traduction.";if(a2p)range()}else if(a2p)range()}
      else if(y=="insertLineBreak"||y=="insertParagraph"||y=="insertText"&&(e.data==="\n"||e.data===null&&ta.value[ta.selectionStart-1]=="\n"))nl();
      else if(y=="insertText"&&!e.isComposing)closeLine();
      nLines=ta.value.split("\n").length}
    clearTimeout(tm);tm=setTimeout(go,150)});
  /* Tab décale, Maj + Tab ramène ; Échap puis Tab pour sortir de la case au clavier */
  ta.addEventListener("keydown",function(e){if(e.key=="Escape"){esc=1;return}if(e.key=="Tab"&&!esc&&!e.ctrlKey&&!e.altKey){e.preventDefault();shift(e.shiftKey?-1:1)}if(e.key!="Shift")esc=0});
  var st0=null,ex=null;try{st0=JSON.parse(box.dataset.st||"null")}catch(e){}
  if(change)try{ex=sessionStorage.getItem(EXK);sessionStorage.removeItem(EXK)}catch(e){}
  if(st0&&!ex){a2p=st0.a;ov=st0.o||{}}side();ta.value=ex||(st0?st0.v:EX.base[0][1]);go();return ta}
window.TRAD.mount=mount;
document.querySelectorAll(".trx[data-go]").forEach(pick);
})();
