#!/usr/bin/env python3
"""Génère le site Sahalha (pages statiques, SEO). Usage : python3 build.py https://USERNAME.github.io"""
import json, sys, os, html, datetime

BASE = (sys.argv[1] if len(sys.argv) > 1 else ("https://" + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "CNAME")).read().strip())).rstrip("/")
OUT = os.path.dirname(os.path.abspath(__file__))
TODAY = datetime.date.today().isoformat()

SHOP = "https://sahalha-teshel.converty.shop"
WA_COMMUNITY = "https://chat.whatsapp.com/HFkKLOljykmEAK5NuE3Ppn"
WA_DIRECT = "https://wa.me/21623235642"
YT = "https://www.youtube.com/@Sahalha_Teshel"
YT_LIST = "UUbSJk9ZAAfwo3VrJnnkOuQg"
TIKTOK = "https://www.tiktok.com/@sahalha.teshal.akram"
FB = "https://www.facebook.com/sahalha.teshal.akram"

# Contenu éditable (admin /admin → content/site.json)
DATA = json.load(open(os.path.join(OUT, "content", "site.json"), encoding="utf-8"))
_S = DATA["settings"]
SHOP, YT, YT_LIST, TIKTOK, FB = _S["shop"], _S["youtube"], _S["youtube_playlist"], _S["tiktok"], _S["facebook"]
IG = _S.get("instagram", "https://www.instagram.com/sahalha.teshel/")
WA_DIRECT = "https://wa.me/" + "".join(ch for ch in str(_S["whatsapp"]) if ch.isdigit())
WA_COMM = _S.get("whatsapp_community", "")

# Pixels publicitaires : colle les IDs ici puis relance build.py (vide = pas de pixel)
META_PIXEL_ID = _S.get('meta_pixel','')     # ex. "123456789012345"

# TEMPORAIRE (pub Meta optimisée sur ClickBoutique) : sur /offre/, ClickBoutique est aussi envoyé à Meta quand une classe est choisie.
# Le vrai ClickBoutique (clic vers Converty), ChoixClasse et TikTok ne changent pas. Remettre à False pour revenir à la normale.
CB_ON_CLASS = True
CB_ON_CLASS_JS = "window.shPx&&shPx('trackCustom','ClickBoutique',{classe:k,etape:'choix_classe',page:location.pathname},{eventID:'cc-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)});"
TIKTOK_PIXEL_ID = _S.get('tiktok_pixel','')   # ex. "CABCDEF123456789"

def pixels_js():
    import re as __re
    return __re.sub(r'</?script>', '', pixels())

def pixels():
    s = ""
    if META_PIXEL_ID:
        s += f"""<script>!function(f,b,e,v,n,t,s){{if(f.fbq)return;n=f.fbq=function(){{n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)}};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('init','{META_PIXEL_ID}');fbq('track','PageView');(window.__pxq||[]).splice(0).forEach(function(x){{fbq.apply(null,x)}});</script>"""
    if TIKTOK_PIXEL_ID:
        s += f"""<script>!function(w,d,t){{w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){{t[e]=function(){{t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){{for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e}};ttq.load=function(e,n){{var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{{}};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{{}};ttq._t[e]=+new Date;ttq._o=ttq._o||{{}};ttq._o[e]=n||{{}};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)}};ttq.load('{TIKTOK_PIXEL_ID}');ttq.page();}}(window,document,'ttq');</script>"""
    return s

FICHES = DATA["fiches"]
import hashlib, re
_V = lambda f: hashlib.md5(open(os.path.join(OUT, "assets", f), "rb").read()).hexdigest()[:8]

def _css_inline():
    """La feuille de style directement dans la page : un aller-retour réseau de moins à la 1re visite (pubs)."""
    css = open(os.path.join(OUT, "assets", "style.css"), encoding="utf-8").read()
    css = re.sub(r"/\* ===== Page pilier.*?fin page pilier \(gp-\) ===== \*/", "", css, flags=re.S)  # styles de /informatique-lycee-tunisie/ : inutiles sur /offre/
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)          # commentaires
    css = re.sub(r"\s+", " ", css).strip()                  # espaces et retours à la ligne
    css = css.replace("url(../img/", "url(/img/")             # chemins relatifs à /assets/
    assert "</style" not in css
    return css
EXOS = DATA.setdefault("exercices", [])
# Miniature auto : si une fiche n'a pas d'image, on la crée depuis la 1re page du PDF
for _f in FICHES + EXOS:
    if not _f.get("thumb") and _f.get("pdf", "").lower().endswith(".pdf"):
        try:
            import pymupdf
            _src = os.path.join(OUT, _f["pdf"].lstrip("/"))
            _name = os.path.splitext(os.path.basename(_src))[0] + ".png"
            _dst = os.path.join(OUT, "img", "fiches", _name)
            os.makedirs(os.path.dirname(_dst), exist_ok=True)
            pymupdf.open(_src)[0].get_pixmap(dpi=40).save(_dst)
            _f["thumb"] = "/img/fiches/" + _name
            if not _f.get("pages"): _f["pages"] = len(pymupdf.open(_src))
        except Exception as e:
            print("miniature impossible :", _f.get("pdf"), e)
CLASSES = DATA["classes"]
# Panneau « Choisis ta formule » de /offre/ : liens Converty, prix et anciens prix (content/formules.json)
_fp = os.path.join(OUT, "content", "formules.json")
FORMULES = {k: v for k, v in json.load(open(_fp, encoding="utf-8")).items() if not k.startswith("_")} if os.path.exists(_fp) else {}
# Partout sur le site, « Commander » mène au produit de la classe sur Converty. Si la classe a plusieurs formules imprimées
# (Tome 1 / Tome 2 / pack, avec ou sans vidéo), il mène à la carte « Choisis ta formule » de /offre/ (?formule=1#classe).
for _c in CLASSES:
    _f = FORMULES.get(_c["notif"])
    if _f and _f["def"] in _f["opts"]:
        _c["shop_cat"], _c["shop"] = _c["shop"], _f["opts"][_f["def"]][0]
        _c["choix"] = sum("|imp" in _o for _o in _f["opts"]) > 1
        if _c["choix"]:
            _c["shop"] = f'/offre/?formule=1#{_c["notif"]}'
# Avant l'achat, l'élève découvre le livre : « Voir le livre » mène à sa classe sur /offre/ (démo, contenu, feuilleter, formules, Commander).
def voir(k): return f"/offre/#{k}"
_CP = os.path.join(OUT, "content", "chapitres.json")
CHAPS = json.load(open(_CP, encoding="utf-8")) if os.path.exists(_CP) else []

HAT = '<svg viewBox="0 0 64 44" width="26" height="18" aria-hidden="true" fill="#fff"><path d="M2 15 33 3l29 10-31 12z"/><path d="M14 20v10c0 7 34 7 34 0V20l-17 7z"/><path d="M8 17.5 6.5 33" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="3.5" y="32" width="6" height="7" rx="2"/></svg>'
WA_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-4-.6-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.6c.2.2 2.4 3.6 5.8 5 2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4z"/></svg>'

NOTIF = lambda cls: f'''<div class="notif" data-cls="{cls}"><b>🔔 Reçois une alerte avant chaque live</b><p>Choisis ta classe puis active les notifications : tu seras prévenu(e) des lives, des nouvelles fiches et des promos.</p>
<div class="chips">{"".join(f'<button type="button" data-v="{v}"' + (' class="on"' if v==cls else '') + f'>{n}</button>' for v,n in [("2sc","2ème Sc"),("2info","2ème Info"),("3sc","3ème Sc"),("3info","3ème Info"),("bac","Bac Sc"),("baceco","Bac Éco")])}</div>
<button type="button" class="btn btn-main notif-go">🔔 Activer les notifications</button>{('<a class="btn btn-wa notif-wa" href="' + WA_COMM + '" target="_blank" rel="noopener">💬 Rejoindre la communauté WhatsApp</a>') if WA_COMM else ""}<small class="notif-msg"></small></div>'''

def esc(s): return html.escape(s, quote=True)

def head(title, desc, path, kw, extra_ld, robots="index, follow, max-image-preview:large", inline_css=False, og_type="website"):
    url = f"{BASE}/{path}"
    ld = json.dumps(extra_ld, ensure_ascii=False)
    # Image de partage propre à la page si img/og/<chemin>.jpg existe (1200x630, texte centré pour le recadrage carré)
    ogk = path.strip("/").replace("/", "-") or "accueil"
    if os.path.exists(os.path.join(OUT, "img", "og", ogk + ".jpg")):
        ogi = f"{BASE}/img/og/{ogk}.jpg?v=" + __import__("hashlib").md5(open(os.path.join(OUT, "img", "og", ogk + ".jpg"), "rb").read()).hexdigest()[:8]
        ogwh = '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">'
    else:
        ogi = f"{BASE}/img/og-sahalha-informatique.jpg"
        ogwh = '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">'
    ogi_alt = esc(title.split(" | ")[0])
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="keywords" content="{esc(kw)}">
<meta name="author" content="Akram Taktak – Sahalha">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#c2501f">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="fr_TN">
<meta property="og:site_name" content="Sahalha Teshel – تسهال مع أكرم">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{ogi}">{ogwh}
<meta property="og:image:alt" content="{ogi_alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{ogi}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='24' fill='%23c2501f'/><g transform='translate(14 24) scale(1.15)' fill='white'><path d='M2 15 33 3l29 10-31 12z'/><path d='M14 20v10c0 7 34 7 34 0V20l-17 7z'/><path d='M8 17.5 6.5 33' stroke='white' stroke-width='2.6'/><rect x='3.5' y='32' width='6' height='7' rx='2'/></g></svg>">
<meta name="facebook-domain-verification" content="4xsogef5m840gj3x2gup1duk8ev9oy">
<link rel="preload" href="/assets/fonts/poppins-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/poppins-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
{f"<style>{_css_inline()}</style>" if inline_css else f'<link rel="stylesheet" href="/assets/style.css?v={_V("style.css")}">'}
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Sahalha">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<script type="application/ld+json">{ld}</script>
<script>/* appli TikTok : elle bloque l'ouverture de WhatsApp, on masque ces liens */try{{if(/BytedanceWebview|musical_ly|TikTok|trill/i.test(navigator.userAgent)||/[?&](ttclid=|utm_source=tiktok)/i.test(location.search)||/tiktok\\./i.test(document.referrer))sessionStorage.setItem('sh_tt','1');if(sessionStorage.getItem('sh_tt'))document.documentElement.classList.add('in-tt')}}catch(e){{if(/BytedanceWebview|musical_ly|TikTok|trill/i.test(navigator.userAgent))document.documentElement.classList.add('in-tt')}}window.shAfter=function(f){{try{{requestAnimationFrame(function(){{setTimeout(f,0)}})}}catch(e){{setTimeout(f,0)}}}};window.__px="{META_PIXEL_ID}";window.shPx=function(){{if(window.fbq)fbq.apply(null,arguments);else(window.__pxq=window.__pxq||[]).push(arguments)}};
window.shVC=function(n){{if(window.__vc)return;window.__vc=1;var p={{content_category:"Livre informatique",content_type:"product"}};if(n)p.content_name=n;shAfter(function(){{shPx("track","ViewContent",p);try{{window.ttq&&ttq.track("ViewContent",p)}}catch(e){{}}}})}};
window.__late=function(){{if(window.__lateDone)return;window.__lateDone=1;if(location.hostname.indexOf("sahalha.tn")>-1)(function(c,l,a,r,i,t,y){{c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)}})(window,document,"clarity","script","zs3a1g2yq7");if(location.hostname.indexOf("sahalha.tn")>-1){{{pixels_js()}}}var o=document.createElement("script");o.src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";o.defer=true;document.head.appendChild(o)}};(function(){{var go=function(){{window.__late()}};addEventListener("load",function(){{setTimeout(go,1500)}});["pointerdown","keydown","scroll","touchstart"].forEach(function(e){{addEventListener(e,go,{{once:true,passive:true}})}})}})();</script>
<script>window.OneSignalDeferred=window.OneSignalDeferred||[];OneSignalDeferred.push(async function(OneSignal){{await OneSignal.init({{appId:"786ddca5-4470-4993-8717-a3594fc52366",safari_web_id:"web.onesignal.auto.5ecc7e9f-2540-4c26-bcd6-80ea5ac40604",serviceWorkerPath:"sw.js",serviceWorkerParam:{{scope:"/"}}}});window.__os=OneSignal;document.dispatchEvent(new Event("os-ready"));}});</script>
</head>
<body>
<a class="skip" href="#main">Aller au contenu</a>"""

def sans_algo(path):
    """Pages réservées au Bac Éco (Access et Pandas) : pas de lien vers le traducteur Algorithme <-> Python."""
    p = path.strip("/")
    return p == ECO_PATH.strip("/") or any(c["slug"] == p for c in CLASSES if c["notif"] == "baceco") or any("chapitres/" + ch["slug"] == p for ch in CHAPS if ch.get("classes") == ["baceco"])
def nav(active):
    cur = lambda p: " aria-current=page" if p == active else ""
    groups = {}
    for c in CLASSES:  # 2ème / 3ème / Bac : premier mot du libellé court
        groups.setdefault((c.get("nav") or c["short"]).split()[0], []).append(c)
    dds = ""
    for i, (g, cs) in enumerate(groups.items()):
        on = any(c["slug"] + "/" == active for c in cs)
        subs = "".join(f'<a href="/{c["slug"]}/"{cur(c["slug"] + "/")}>{c.get("sub") or c["short"]}</a>' for c in cs)
        dds += (f'<div class="dd{" on" if on else ""}"><button class="dd-t" type="button" aria-expanded="false" aria-controls="dd{i}">{g}'
                f'<svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>'
                f'<div class="dd-m" id="dd{i}">{subs}</div></div>')
    links = f'<a href="/"{cur("")}>Accueil</a>' + dds + (f'<a href="/chapitres/"{cur("chapitres/")}>Cours</a>' + ("" if active.startswith("offre") else f'<a href="/{ECO_PATH}"{cur(ECO_PATH)}>Bac pratique</a>' if sans_algo(active) else f'<a href="/traducteur-algorithme-python/"{cur("traducteur-algorithme-python/")}>Algo ⇄ Python</a>') if CHAPS else "")
    return f"""<header class="nav" data-clarity-unmask="true"><div class="wrap">
<a class="brand" href="/" aria-label="Sahalha – accueil"><span class="logo"><svg viewBox="0 0 64 44" width="24" height="17" aria-hidden="true" fill="#fff"><path d="M2 15 33 3l29 10-31 12z"/><path d="M14 20v10c0 7 34 7 34 0V20l-17 7z"/><path d="M8 17.5 6.5 33" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="3.5" y="32" width="6" height="7" rx="2"/></svg></span><span>Sahalha<small class="ar">تسهال مع أكرم</small></span></a>
<nav class="links" aria-label="Menu">{links}<a class="install" href="#" hidden>📲 Installer l'app</a><a class="cta" href="/offre/">🛒 Boutique</a></nav>
<button class="burger" aria-label="Ouvrir le menu" aria-expanded="false"><span></span></button>
</div></header>"""

def footer(algo=False):
    al = f'<a href="/{ALGO_PATH}">Algorithme et programmation</a>' if algo else ""  # pas sur /offre/ ni en Bac Éco
    cls = "".join(f'<a href="/{c["slug"]}/">{esc(c.get("foot") or "Algorithme & Python " + (c.get("sub") or c["short"]))}</a>' for c in CLASSES)
    return f"""<footer><div class="wrap"><div class="cols">
<div><h3>Sahalha <span class="ar" lang="ar" dir="rtl">تسهال مع أكرم</span></h3><p>L'informatique au lycée expliquée en tunisien, de la 2ème année secondaire jusqu'au Bac : algorithme et Python, Access et Pandas en Bac Éco. Cours, fiches PDF gratuites, exercices et sujets Bac corrigés.</p></div>
<div><h3>Les classes</h3>{cls}<a href="/informatique-lycee-tunisie/">Le programme de la 2ème au Bac</a><a href="/chapitres/">Tous les cours</a>{al}</div>
<div><h3>Suivre Sahalha</h3><a href="{YT}" target="_blank" rel="noopener">YouTube</a><a href="{TIKTOK}" target="_blank" rel="noopener">TikTok</a><a href="{FB}" target="_blank" rel="noopener">Facebook</a><a href="{IG}" target="_blank" rel="noopener">Instagram</a><a href="{WA_DIRECT}" target="_blank" rel="noopener">WhatsApp : 23 235 642</a><a href="{SHOP}" target="_blank" rel="noopener">Boutique (livres)</a><a href="/qui-est-akram/">Qui est Akram ?</a></div>
</div><div class="copy">© {datetime.date.today().year} Sahalha Teshel (تسهال مع أكرم) · <a href="/qui-est-akram/">Akram Taktak</a> · Informatique au lycée – Tunisie · <a href="/confidentialite/">Confidentialité et mentions légales</a></div></div></footer>
<div class="sheet" id="sheet" hidden><div class="sheet-in"><button class="x" aria-label="Fermer">×</button><div class="logo big">{HAT}</div><b>Installe l'app Sahalha</b><p id="sheet-txt"></p><button class="btn btn-main" id="sheet-go">📲 Installer</button></div></div>
<button type="button" class="fab chat-fab" aria-label="Discuter avec Sahalha" aria-expanded="false" data-wa="{WA_DIRECT}" data-v="{_V("chat.json")}" data-hat='{HAT}'><svg class="ico-chat" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.5 1.2 4.7 3.2 6.3L4.4 21l3.6-1.8c1.2.4 2.6.6 4 .6 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg><svg class="ico-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg></button>
<script src="/assets/app.js?v={_V("app.js")}" defer></script>
<script src="/assets/chat.js?v={_V("chat.js")}" defer></script>
</body></html>"""

def ftitle(f, cls=None):
    """Fiche name as shown for a class: numbering restarts at 1 in each class (Fiche 1 = rappel of the previous years)."""
    name = (f.get("names") or {}).get(cls) or f["title"]
    n = (f.get("num") or {}).get(cls)
    return f"Fiche {n} – {name}" if n else name

def fiches_for(cls):
    return sorted((f for f in FICHES if cls in (f.get("classes") or [])), key=lambda f: (f.get("num") or {}).get(cls, 99))

def fiche_cards(items, cls=None, filt=None):
    out = []
    for i, f in enumerate(items):
        t, pdf, thumb, pages = ftitle(f, cls), f["pdf"], f.get("thumb") or "", f.get("pages") or ""
        img = f'<img src="{esc(thumb)}" alt="{esc(t)} – PDF gratuit Sahalha" loading="lazy" width="331" height="468">' if thumb else ""
        pg = f" · {pages} pages" if pages else ""
        fa = (f' data-cls="{cls or ""}"' + (" hidden" if cls else "")) if filt else ""
        out.append(f'<a class="fiche reveal d{i%4}" href="{esc(pdf)}"{fa} target="_blank" rel="noopener" download>'
                   f'<div class="th">{img}</div><div class="meta"><b>{esc(t)}</b><span>⬇ PDF gratuit{pg}</span></div></a>')
    return "".join(out)

def exo_cards(items):
    out = []
    for i, f in enumerate(items):
        t, pdf, thumb, pages = f["title"], f["pdf"], f.get("thumb") or "", f.get("pages") or ""
        img = f'<img src="{esc(thumb)}" alt="{esc(t)} – exercices gratuits Sahalha" loading="lazy" width="331" height="468">' if thumb else ""
        pg = f" · {pages} pages" if pages else ""
        corr = f'<a class="corr" href="{esc(f["correction"])}" target="_blank" rel="noopener" download>✅ Voir la correction</a>' if f.get("correction") else ""
        out.append(f'<div class="fiche exo reveal d{i%4}"><a href="{esc(pdf)}" target="_blank" rel="noopener" download>'
                   f'<div class="th">{img}</div><div class="meta"><b>{esc(t)}</b><span>✏️ Exercices gratuits{pg}</span></div></a>{corr}</div>')
    return "".join(out)

def exo_section(items, title, bg=""):
    if not items: return ""
    return (f'<section id="exercices"{bg}><div class="wrap"><div class="reveal"><span class="eyebrow">Gratuit</span><h2>{title}</h2>'
            f'<p class="sub">Entraîne-toi, puis vérifie avec la correction.</p></div><div class="fiches">{exo_cards(items)}</div></div></section>')

def offer(compact=False):
    """Bandeau d'offre près des boutons « Commander » (réglé dans settings.offre ; la promo disparaît seule après sa date)."""
    o = _S.get("offre") or {}
    if not o: return ""
    import datetime
    promo = ""
    if o.get("promo") and (not o.get("fin") or datetime.date.today().isoformat() <= o["fin"]):
        promo = f'<span class="of-promo" data-until="{o.get("fin","")}">🎓 {esc(o["promo"])}{(" " + esc(o["fin_txt"])) if o.get("fin_txt") else ""}</span>'
    if compact:
        return f'<span class="of-promo" data-until="{o.get("fin","")}">{esc(o.get("promo_court") or o["promo"])}</span>' if promo else ""
    rest = " · ".join(esc(o[k]) for k in ("livraison", "paiement", "pdf") if o.get(k))
    return f'<div class="offer">{promo}{f"<p class=of-rest>✓ {rest}</p>" if rest else ""}</div>'

def duo(c, front, small=True):
    """Livre en 2 tomes : la couverture du tome 2 derrière celle du tome 1."""
    if not c.get("cover2"): return front
    src = c["cover2"].replace(".webp", "-600.webp") if small else c["cover2"]
    return (f'<span class="duo">{front}<img class="duo-2" src="{src}" alt="Couverture – {esc(c["book"])}, Tome 2" '
            f'width="900" height="1200" loading="lazy" decoding="async"' + ("" if small else f' srcset="{c["cover2"].replace(".webp", "-600.webp")} 600w, {c["cover2"]} 900w" sizes="(max-width:700px) 54vw, 290px"') + '></span>')

def apercu_block(c):
    ok = c.get("apercu") or []
    if not ok: return ""
    def fb(ok, flou, total, name, hidden=False, tome=""):
        data = json.dumps({"ok": ok, "okm": [_mid(u) for u in ok], "lock": [_blur(u) for u in flou], "total": total or 0,
                           "shop": c["shop"], "name": name}, ensure_ascii=False)
        return (f'<div class="fb reveal" data-book="{esc(data)}"{f' data-tome="{tome}"' if tome else ""}{" hidden" if hidden else ""}><div class="fb-stage"><div class="fb-book"></div></div>'
                f'<div class="fb-bar"><button class="fb-prev" aria-label="Page précédente">‹</button><div class="fb-info"><span class="fb-count"></span><div class="fb-prog"><i class="fb-free"></i><i class="fb-pos"></i></div></div><button class="fb-zoom" aria-label="Agrandir">🔍</button><button class="fb-next" aria-label="Page suivante">›</button></div>'
                f'<p class="fb-hint">👆 Clique sur une page pour la lire en grand · ‹ › ou glisse pour tourner</p>'
                f'<div class="fb-cta"><a class="btn btn-main" href="{c["shop"]}" target="_blank" rel="noopener">🛒 Commander le livre</a><span>Les {total or ""} pages{f" du {tome}" if tome else ""} : tout le cours, toutes les séries et leurs corrections</span>{offer()}</div></div>')
    two = bool(c.get("apercu2"))
    if two:
        books = (f'<div class="fb-tomes reveal" role="tablist"><button class="fchip on" data-t="1" role="tab" aria-selected="true">📘 Tome 1</button><button class="fchip" data-t="2" role="tab" aria-selected="false">📗 Tome 2</button></div>'
                 + fb(ok, c.get("apercu_flou") or [], c.get("pages_livre"), c["short"] + " Tome 1", tome="Tome 1")
                 + fb(c["apercu2"], c.get("apercu2_flou") or [], c.get("pages_livre2"), c["short"] + " Tome 2", hidden=True, tome="Tome 2"))
        sub = "Tourne les pages comme un vrai livre : le menu, le cours, une série et sa correction. Choisis le tome."
    else:
        books = fb(ok, c.get("apercu_flou") or [], c.get("pages_livre"), c["short"])
        sub = "Tourne les pages comme un vrai livre : le menu, le cours, une série et sa correction."
    return (f'<section id="apercu" class="apercu-sec"><div class="wrap"><div class="center reveal"><span class="eyebrow">Aperçu gratuit</span><h2>Feuillette le livre</h2>'
            f'<p class="sub">{sub}</p></div>{books}</div></section>'
            '<div class="lb" hidden><button aria-label="Fermer">✕</button><img alt="Page du livre"></div>')

# Pages choisies à la main dans chaque livre pour la page /offre/ (cours, exercices, corrections, Bac)
C, E, R, B = "📘 Cours", "✏️ Exercices", "✅ Correction", "🎯 Sujet Bac"
LP_PAGES = {
    "2sc": [("2sc-n-p4", C), ("2sc-n-p34", C), ("2sc-n-p53", C), ("2sc-n-p45", E), ("2sc-n-p88", "📝 Devoir de contrôle"), ("2sc-n-p12", R), ("2sc-n-p89", "✅ Correction du devoir")],
    "2info": [("2info-p4", C), ("2info-p61", C), ("2info-p88", C), ("2info-p64", R), ("2info-p12", R), ("2info-p60", R)],
    "3sc": [("3sc-p4", C), ("3sc-p31", C), ("3sc-p134", C), ("3sc-p33", E), ("3sc-p96", E), ("3sc-p11", R)],
    "3info": [("3info-t1-p4", "📘 Cours · Tome 1"), ("3info-t1-p78", C), ("3info-t1-p132", C), ("3info-t1-p155", "📝 Sujet de devoir"), ("3info-t2-p6", "📘 Cours · Tome 2"), ("3info-t2-p163", "🖥️ Qt Designer")],
    "bac": [("bac-p5", C), ("bac-p59", C), ("bac-p126", "🖥️ Qt Designer"), ("bac-p11", R), ("bac-p162", "🎯 Bac pratique"), ("bac-p209", "✅ Correction Bac 2024")],
    "baceco": [("baceco-p8", "📘 Cours Access"), ("baceco-p16", "📘 Requêtes"), ("baceco-p13", E), ("baceco-p51", "🐍 Python Pandas"), ("baceco-p78", "📊 Graphiques"), ("baceco-p133", "✅ Correction Bac")],
}

def _mid(u):
    """Version 700 px des pages d'aperçu, pour l'affichage dans le livre (l'original reste pour le zoom)."""
    src = os.path.join(OUT, u.lstrip("/")); base = os.path.splitext(os.path.basename(u))[0]
    dst = os.path.join(OUT, "img", "apercu", base + "-700.webp")
    if not os.path.exists(dst):
        try:
            from PIL import Image
            im = Image.open(src).convert("RGB")
            if im.width <= 760: return u
            im.resize((700, int(700 * im.height / im.width)), Image.LANCZOS).save(dst, "WEBP", quality=80)
        except Exception as e:
            print("réduction impossible :", u, e); return u
    return "/img/apercu/" + base + "-700.webp"

def _blur(u):
    """Les pages verrouillées sont floutées ici : seule la version floue est publiée sur la page."""
    if os.path.basename(u).startswith("flou-"): return u
    src = os.path.join(OUT, u.lstrip("/")); dst_name = "flou-" + os.path.splitext(os.path.basename(u))[0] + ".webp"
    dst = os.path.join(OUT, "img", "apercu", dst_name)
    if not os.path.exists(dst):
        try:
            from PIL import Image, ImageFilter
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            im = Image.open(src).convert("RGB"); w = 60
            im.resize((w, int(w * im.height / im.width))).resize((420, int(420 * im.height / im.width))).filter(ImageFilter.GaussianBlur(6)).save(dst, "WEBP", quality=50)
        except Exception as e:
            print("flou impossible :", u, e); return u
    return "/img/apercu/" + dst_name

def video_block():
    return (f'<div class="video-wrap reveal"><div class="video"><button data-list="{YT_LIST}" aria-label="Lancer les vidéos Sahalha"><div><div class="play"></div>Voir les vidéos Sahalha</div></button></div>'
            f'<a class="yt-out" href="{YT}/videos" target="_blank" rel="noopener">▶ Regarder sur YouTube</a>'
            f'<p class="inapp-tip" hidden>📱 Tu es dans TikTok / Instagram / Facebook : appuie sur <b>⋯</b> en haut puis <b>« Ouvrir dans le navigateur »</b> pour voir les vidéos ici, ou clique sur « Regarder sur YouTube ».</p></div>')

def faq_block(items):
    return "".join(f'<details class="reveal"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in items)

def faq_ld(items):
    return {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in items]}

HOME_FAQ = [(x["q"], x["a"]) for x in DATA["home_faq"]]

def seo_block():
    """Bas de l'accueil : 2-3 phrases + les chapitres en liens, groupés par niveau (mots clés + liens internes)."""
    C = {c["notif"]: c for c in CLASSES}
    base = {ch["slug"] for k in ("2sc", "2info") for ch in class_chaps(k)}
    def chips(keys, skip=()):
        out, seen = [], set(skip)
        for k in keys:
            for ch in class_chaps(k):
                if ch["slug"] not in seen: seen.add(ch["slug"]); out.append(ch)
        return "".join(f'<a href="/chapitres/{ch["slug"]}/">{esc(ch["name"])}</a>' for ch in out)
    cl = lambda *ks: " · ".join(f'<a href="/{C[k]["slug"]}/">{esc(C[k]["short"])}</a>' for k in ks if k in C)
    groups = [("2ème année", "Sciences et Informatique", cl("2sc", "2info"), chips(["2sc", "2info"]), ""),
              ("3ème année", "Sciences et Informatique", cl("3sc", "3info"), chips(["3sc", "3info"], base), "+ tout le programme de 2ème"),
              ("Bac Scientifique", "Math, Sciences expérimentales (Sc exp), Technique", cl("bac"), chips(["bac"], base), "+ les bases de 2ème (structures, boucles, tableaux, sous-programmes)"),
              ("Bac Éco", "Économie et Gestion : Access et Pandas", cl("baceco"), chips(["baceco"]), "")]
    g = "".join(f'<div class="sg"><h3>{t} <small>{esc(st)}</small></h3><p class="sg-cls">{links}</p><div class="sg-ch">{ch}</div>{f"<p class=sg-more>{esc(more)}</p>" if more else ""}</div>' for t, st, links, ch, more in groups)
    return f"""<h2 style="font-size:22px;margin-top:40px" class="reveal">L'informatique au lycée en Tunisie</h2>
<p class="reveal" style="color:var(--muted)"><strong>Sahalha Teshel</strong> (تسهال مع أكرم) explique l'informatique aux élèves tunisiens, en tunisien, de la 2ème année secondaire jusqu'au Bac. Pour chaque classe : des séries d'informatique corrigées, des fiches de révision PDF gratuites et des sujets d'examen du Bac corrigés pas à pas. Choisis ton niveau et ouvre un chapitre :</p>
<div class="seo-groups reveal">{g}</div>"""

HOME_POP = ["tri-a-bulles", "repeter-tant-que", "si-sinon", "algorithmes-de-recherche", "qt-designer-bac-pratique", "bases-de-donnees-access"]

def home():
    cmap = {c["notif"]: c for c in CLASSES}
    clab = lambda k: {"bac": "Bac Sc", "baceco": "Bac Éco"}.get(k, cmap[k].get("nav") or cmap[k]["short"]) if k in cmap else k
    cards = "".join(f'''<a class="cls reveal d{i % 3}" href="/{c["slug"]}/"><span class="tag">{c["tag"]}</span><span class="num">{c["num"]}</span><h3>{c["short"]}</h3><p>{esc(c["lead"][:96].rsplit(" ",1)[0])}…</p><span class="go">Commencer <span>→</span></span></a>''' for i, c in enumerate(CLASSES))
    picks = "".join(f'<a class="hm-pick" href="/{c["slug"]}/">{esc(clab(c["notif"]))}</a>' for c in CLASSES)
    byslug = {ch["slug"]: ch for ch in CHAPS}
    pop = "".join(f'''<a class="hm-pop reveal d{i % 3}" href="/chapitres/{s}/"><span class="hm-pn">{i:02d}</span><b>{esc(byslug[s]["name"])}</b><span class="hm-pc">{" · ".join(esc(clab(k)) for k in byslug[s].get("classes", []))}</span><span class="hm-pt">Cours + exercice corrigé →</span></a>''' for i, s in enumerate([s for s in HOME_POP if s in byslug], 1))
    # Parcours de chaque classe, pour « Reprends où tu t'es arrêté » (sh-fcls + sh-done, comme sur les pages classe)
    paths = json.dumps({c["notif"]: [[ch["slug"], ch["name"]] for ch in class_chaps(c["notif"])] for c in CLASSES}, ensure_ascii=False, separators=(",", ":"))
    links = json.dumps({c["notif"]: [c["slug"], clab(c["notif"])] for c in CLASSES}, ensure_ascii=False, separators=(",", ":"))
    n_chap, n_fiche = len(CHAPS), len(FICHES)
    sdata = json.dumps([[ch["slug"], ch["name"], " · ".join(clab(k) for k in ch.get("classes", [])), ch.get("kw", "")] for ch in CHAPS], ensure_ascii=False, separators=(",", ":"))
    share_txt = "Sahalha : l'informatique du lycée expliquée en tunisien, cours gratuits et fiches PDF de la 2ème au Bac 👉 " + BASE + "/"
    from urllib.parse import quote
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "EducationalOrganization", "@id": BASE + "/#org", "name": "Sahalha Teshel", "alternateName": ["Sahalha", "Sahalha Teshal", "تسهال مع أكرم", "Sahalha Akram"], "url": BASE + "/", "logo": BASE + "/img/og-sahalha-informatique.jpg",
         "description": "Cours d'informatique pour les élèves tunisiens, de la 2ème année secondaire au Bac : algorithmique et Python, Access et Pandas en Bac Éco.",
         "areaServed": "TN", "founder": {"@type": "Person", "@id": BASE + "/#akram", "name": "Akram Taktak", "url": BASE + "/qui-est-akram/"}, "sameAs": [YT, TIKTOK, FB, IG]},
        {"@type": "WebSite", "name": "Sahalha Teshel", "alternateName": ["Sahalha", "Sahalha Teshal", "تسهال مع أكرم", "sahalha.tn"], "url": BASE + "/", "inLanguage": "fr-TN"},
        faq_ld(HOME_FAQ)]}
    title = "Sahalha : cours d'algorithme et Python, de la 2ème au Bac"
    desc = "Sahalha (تسهال مع أكرم) : cours gratuits d'algorithme, Python, Access et Pandas expliqués en tunisien, fiches PDF et livres corrigés, de la 2ème au Bac."
    kw = "sahalha, sahalha teshel, teshel, تسهال مع أكرم, cours algorithme tunisie, algorithme et programmation, algorithme et programmation tunisie, cours python tunisie, informatique lycée tunisie, exercices corrigés algorithme, séries informatique, examens bac informatique, sujets bac corrigés, bac informatique, 2ème sciences, 3ème sciences, bac éco informatique"
    body = f"""{nav("")}
<main data-clarity-unmask="true" id="main">
<section class="hero hm-hero"><div class="hero-blob b1"></div><div class="hero-blob b2"></div>
<span class="tok" style="left:6%;top:16%">Tant que</span><span class="tok" style="left:46%;top:80%;animation-delay:-3s">df.head()</span><span class="tok" style="left:30%;top:8%;animation-delay:-6s">Comme "B*"</span><span class="tok" style="left:88%;top:86%;animation-delay:-2s">for i in range</span><span class="tok" style="left:3%;top:88%;animation-delay:-7s">Entre 10 Et 15</span><span class="tok" style="left:62%;top:12%;animation-delay:-4s">QPushButton</span>
<div class="wrap">
<div class="reveal in">
<span class="pill"><i></i> Programme officiel tunisien · 2ème → Bac</span>
<h1>L'<em>Informatique</em> au lycée, expliquée en tunisien</h1>
<p class="lead">Algorithme et Python, Access et Pandas : des cours gratuits pour comprendre, des fiches pour réviser, des livres corrigés pour réussir.</p>
<span class="ar" lang="ar" dir="rtl">من الصفر حتى للباك · تسهال مع أكرم 💯</span>
<div class="hm-resume" hidden><span class="hm-rt"></span><a class="btn btn-main btn-sm hm-rgo" href="#"></a></div>
<p class="hm-pl" id="classes">Ta classe 👇</p>
<div class="hm-picks">{picks}</div>
<a class="hm-guide" href="/informatique-lycee-tunisie/">Qu'est-ce qu'on étudie dans chaque classe ? Le programme →</a>
<a class="hm-guide" href="/{ALGO_PATH}">Algorithme et programmation : les cours par section →</a>
<p class="hm-facts"><a href="/chapitres/">📚 {n_chap} cours gratuits</a><a href="#fiches">📄 {n_fiche} fiches PDF</a><a href="{YT}" target="_blank" rel="noopener">🎥 Vidéos YouTube</a></p>
</div>
<div class="reveal in d2 hm-code"><div class="code" aria-hidden="true"><div class="bar"><span></span><span></span><span></span><div class="tabs"><b class="on">ALGO</b><b>PYTHON</b><b>ACCESS</b><b>PANDAS</b></div></div><pre id="code"></pre><div class="out" id="out"></div></div></div>
</div></section>

<section class="hm-pops"><div class="wrap">
<div class="reveal"><span class="eyebrow">Gratuit · sans inscription</span><h2>Trouve ton cours</h2><p class="sub">Chaque cours : l'explication, l'algorithme et le Python côte à côte, et un exercice corrigé.</p></div>
<div class="hm-search reveal" role="search"><label for="hm-q" class="sr-only">Chercher un cours</label><span aria-hidden="true">🔍</span><input id="hm-q" type="search" placeholder="Cherche : tri, tant que, if elif, pandas…" autocomplete="off" enterkeyhint="search"></div>
<p class="hm-pl2" id="hm-ptitle">Les plus recherchés</p>
<div class="hm-popg" id="hm-pop">{pop}</div>
<div class="hm-popg" id="hm-res" hidden></div>
<p class="hm-none" hidden>Aucun cours ne correspond. <a href="/chapitres/">Voir tous les cours →</a></p>
<p class="hm-all reveal"><a class="btn btn-light btn-sm" href="/chapitres/">Voir les {n_chap} cours →</a></p>
</div></section>

<section class="gp-offer hm-offer"><div class="wrap">
<div class="center reveal"><span class="eyebrow">Ce que Sahalha t'offre</span><h2>Gratuit pour comprendre, le livre pour t'entraîner</h2></div>
<div class="gp-tiles">
<a class="gp-tile" href="/chapitres/"><span class="gp-badge free">Gratuit</span><i>📚</i><b>Cours en ligne</b><p>{n_chap} chapitres : explications, animations, algorithme + Python et un exercice corrigé.</p><span class="gp-go">Voir les cours →</span></a>
<a class="gp-tile" href="#fiches"><span class="gp-badge free">Gratuit</span><i>📄</i><b>Résumés PDF</b><p>L'essentiel de chaque cours sur 2 à 4 pages, avec les points « À retenir ».</p><span class="gp-go">Télécharger →</span></a>
<a class="gp-tile" href="#videos"><span class="gp-badge free">Gratuit</span><i>🎥</i><b>Vidéos et lives</b><p>Les notions et les pièges du Bac en vidéo, en tunisien, sur YouTube.</p><span class="gp-go">Regarder →</span></a>
<a class="gp-tile hot" href="/offre/"><span class="gp-badge">Livre</span><i>📘</i><b>Livres corrigés</b><p>Toutes les séries d'exercices et leurs corrections, des devoirs et des sujets Bac corrigés.</p><span class="gp-go">Voir les livres →</span></a>
</div>
<a class="hm-tr" href="/traducteur-algorithme-python/"><i aria-hidden="true">⇄</i><span><b>Traducteur Algorithme ⇄ Python</b><small>Pour les classes qui étudient l'algorithme : écris-le, il devient du Python, avec tes erreurs expliquées. Gratuit.</small></span><em>Essayer →</em></a>
</div></section>

<section id="fiches"><div class="wrap">
<div class="reveal"><span class="eyebrow">Gratuit</span><h2>Résumés de cours en PDF</h2><p class="sub">L'essentiel de chaque cours sur 2 à 4 pages, en algorithme et en Python (ou Access et Pandas pour le Bac Éco). Choisis ta classe pour télécharger ses fiches gratuites.</p></div>
<div class="ft-cls reveal">{"".join(f'<a href="/{c["slug"]}/#fiches"><b>{esc(c.get("nav") or c["short"])}</b><span>{len(fiches_for(c["notif"]))} résumés PDF →</span></a>' for c in CLASSES)}</div>
</div></section>

<section id="videos" style="background:var(--cream2)"><div class="wrap split">
<div class="reveal"><span class="eyebrow">Les vidéos</span><h2>Apprends à ton rythme, gratuitement</h2><p class="sub">Les dernières vidéos de la chaîne YouTube Sahalha : les notions du programme, les pièges classiques du Bac… <span class="ar" lang="ar" dir="rtl">شوف وافهم على روحك</span></p><a class="btn btn-dark" href="{YT}" target="_blank" rel="noopener">▶ S'abonner à la chaîne</a></div>
{video_block()}
</div></section>

<section class="hm-why" style="padding-top:0"><div class="wrap split">
<img class="banner-img reveal" src="/img/sahalha-informatique-lycee-tunisie.webp" alt="Sahalha : de la confusion au Bac – cours, exercices et corrigés d'informatique au lycée en Tunisie (algorithme, Python, Access, Pandas)" width="1400" height="787" loading="lazy">
<div class="reveal d1"><span class="eyebrow">Pourquoi Sahalha</span><h2>Du « ma fhemt chay » au Bac</h2><ul class="checks"><li>Le cours de ta classe pas à pas : algorithme et Python, ou Access et Pandas</li><li>Les termes exacts du programme officiel tunisien</li><li>Tableaux de déroulement pour comprendre chaque boucle</li><li>Des exercices progressifs, du plus simple aux sujets Bac</li></ul><a class="btn btn-main" href="/offre/">📘 Découvrir les livres</a></div>
</div></section>

<section><div class="wrap"><div class="live reveal">
<span class="dot"><i></i> Communauté</span><h2>Ne rate aucun live, aucune fiche</h2><p class="sub">Les lives se font sur YouTube et le replay reste disponible. Active les alertes pour être prévenu(e) des lives et des nouvelles fiches, et suis Sahalha sur tes réseaux. <span class="ar" lang="ar" dir="rtl">باش يوصلك تنبيه قبل كل لايف 👇</span></p>
<div class="btns"><a class="btn btn-ghost" href="{YT}" target="_blank" rel="noopener">▶ YouTube</a><a class="btn btn-ghost" href="{TIKTOK}" target="_blank" rel="noopener">TikTok</a><a class="btn btn-ghost" href="{FB}" target="_blank" rel="noopener">Facebook</a><a class="btn btn-ghost" href="{IG}" target="_blank" rel="noopener">Instagram</a></div>
{NOTIF('')}
</div></div></section>

<section class="hm-share"><div class="wrap"><div class="hm-sh reveal">
<div><span class="eyebrow">Partage</span><h2>Un(e) ami(e) galère en info ?</h2><p class="sub">Envoie-lui Sahalha : les cours et les fiches sont gratuits. <span class="ar" lang="ar" dir="rtl">ابعثها لصاحبك اللي ما فهمش الانفو 😉</span></p></div>
<div class="hm-shb">
<a class="btn btn-wa hm-s" data-m="whatsapp" href="https://api.whatsapp.com/send?text={quote(share_txt)}" target="_blank" rel="noopener">💬 Partager sur WhatsApp</a>
<a class="btn btn-light hm-s" data-m="facebook" href="https://www.facebook.com/sharer/sharer.php?u={quote(BASE + '/')}" target="_blank" rel="noopener">Facebook</a>
<button type="button" class="btn btn-light hm-s hm-copy" data-m="copie">🔗 Copier le lien</button>
<button type="button" class="btn btn-light hm-s hm-native" data-m="natif" hidden>📤 Partager…</button>
</div></div></div></section>

<section class="faq"><div class="wrap" style="max-width:820px">
<div class="center reveal"><span class="eyebrow">Questions</span><h2>Questions fréquentes</h2></div>
{faq_block(HOME_FAQ)}
{seo_block()}
</div></section>
</main>
{pick_sbar()}
<script>(function(){{
var P={paths},L={links},get=function(k){{try{{return localStorage.getItem(k)}}catch(e){{return null}}}};
var k=get("sh-fcls"),d=[];try{{d=JSON.parse(get("sh-done")||"[]")}}catch(e){{}}
if(k)shBar(k);var box=document.querySelector(".hm-resume");
if(box&&k&&P[k]&&d.length){{var lst=P[k],n=0,nx=null;lst.forEach(function(x){{if(d.indexOf(x[0])>-1)n++;else if(!nx)nx=x}});
var go=box.querySelector(".hm-rgo");box.querySelector(".hm-rt").textContent="👋 Re-bonjour ! "+n+" / "+lst.length+" cours lus en "+L[k][1];
if(nx){{go.href="/chapitres/"+nx[0]+"/";go.textContent="▶ Continuer : "+nx[1]}}else{{go.href="/"+L[k][0]+"/#livre";go.textContent="🏆 Parcours terminé : passe au livre"}}box.hidden=false}}
var S={sdata},q=document.getElementById("hm-q"),pop=document.getElementById("hm-pop"),res=document.getElementById("hm-res"),pt=document.getElementById("hm-ptitle"),none=document.querySelector(".hm-none");
var nz=function(x){{return x.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9 ]/g," ")}};
var esc=function(x){{return x.replace(/[&<>"]/g,function(c){{return{{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}}[c]}})}};
var tm;q&&q.addEventListener("input",function(){{var v=nz(q.value).trim(),w=v.split(/\\s+/).filter(Boolean);
if(!w.length){{res.hidden=true;none.hidden=true;pop.hidden=false;pt.textContent="Les plus recherchés";return}}
var r=S.filter(function(c){{var t=nz(c[1]+" "+c[2]+" "+c[3]);return w.every(function(x){{return t.indexOf(x)>-1}})}}).slice(0,8);
pop.hidden=true;pt.textContent=r.length?r.length+" cours trouvé"+(r.length>1?"s":""):"";none.hidden=!!r.length;res.hidden=!r.length;
res.innerHTML=r.map(function(c,i){{return '<a class="hm-pop" href="/chapitres/'+c[0]+'/"><span class="hm-pn">'+("0"+(i+1)).slice(-2)+'</span><b>'+esc(c[1])+'</b><span class="hm-pc">'+esc(c[2])+'</span><span class="hm-pt">Cours + exercice corrigé →</span></a>'}}).join("");
clearTimeout(tm);tm=setTimeout(function(){{try{{window.clarity&&clarity("event","recherche_cours")}}catch(e){{}}}},1500)}});
var T=function(m){{try{{window.clarity&&clarity("event","partage_"+m)}}catch(e){{}}}};
document.querySelectorAll(".hm-s").forEach(function(b){{b.addEventListener("click",function(){{T(b.dataset.m)}})}});
var u="{BASE}/",t={json.dumps(share_txt.rsplit(" 👉", 1)[0], ensure_ascii=False)},cp=document.querySelector(".hm-copy"),nt=document.querySelector(".hm-native");
cp&&cp.addEventListener("click",function(){{var ok=function(){{cp.textContent="✅ Lien copié"}};try{{navigator.clipboard.writeText(u).then(ok,function(){{prompt("Copie ce lien :",u)}})}}catch(e){{prompt("Copie ce lien :",u)}}}});
if(nt&&navigator.share){{nt.hidden=false;nt.addEventListener("click",function(){{navigator.share({{title:"Sahalha",text:t,url:u}}).catch(function(){{}})}})}}
}})()</script>"""
    return head(title, desc, "", kw, ld) + body + footer(True)

# « Les cours » d'une page classe : chaque pastille ouvre son cours (sinon le parcours de la classe).
CHIP_LINK = {k: "/chapitres/" + v + "/" for k, v in {
    "Opérations élémentaires": "operations-elementaires", "Variables et types": "operations-elementaires",
    "Entrées / sorties": "operations-elementaires", "Structures de données": "operations-elementaires",
    "Structures conditionnelles": "si-sinon", "Boucle Pour": "boucle-pour", "Boucles": "boucle-pour",
    "Boucles Pour / Répéter / Tant que": "boucle-pour", "Boucles Répéter / Tant que": "repeter-tant-que",
    "Tableaux": "tableaux", "Sous-programmes": "sous-programmes", "Algorithmes de recherche": "algorithmes-de-recherche",
    "Matrices": "matrices", "Tri à bulles": "tri-a-bulles", "Tri par sélection": "tri-par-selection",
    "Tri par insertion": "tri-par-insertion", "Algorithmes arithmétiques": "algorithmes-arithmetiques",
    "Conversions de bases": "conversions-de-bases", "Enregistrements": "enregistrements",
    "Algorithmes récurrents": "algorithmes-recurrents", "Approximation et optimisation": "approximation-optimisation",
    "Fichiers": "fichiers", "Qt Designer": "qt-designer-bac-pratique", "Qt Designer & Bac pratique": "qt-designer-bac-pratique",
    "Concepts et création d'une base de données": "bases-de-donnees-access", "Requêtes de sélection": "requetes-selection-access",
    "Requêtes action et importation": "requetes-action-access", "Exporter vers CSV et Excel": "exporter-access-csv-excel",
    "Python et premiers pas avec Pandas": "pandas-premiers-pas", "Manipuler un DataFrame": "manipuler-dataframe-pandas",
    "Analyser et représenter les données": "analyser-donnees-pandas",
}.items()}

def dt(x):
    return f"{x:g}".replace(".", ",") + " DT"


# Calendrier 2026-2027 (ministère de l'Éducation) : [jour compté, texte, avant et après le nombre de jours]. La ligne change seule à chaque étape puis disparaît. À mettre à jour chaque année.
EXAM_LYC = [["2027-02-20", "📅 Le 2ème trimestre a déjà commencé", "Il ne reste que", "pour les devoirs de contrôle"], ["2027-03-13", "📅 Devoirs de synthèse : du 22 février au 13 mars", "Il ne reste que", ""]]
EXAM_BAC = [["2027-05-13", "🎯 Bac pratique : du 13 au 26 mai", "Il ne reste que", "pour te préparer"]]
def formule(c, promo="", fin="", imprime_seul=False, exam=False):
    """Carte « Choisis ta formule », étape par étape : (contenu) → format imprimé / PDF → cours vidéo sans / avec. Un seul bouton vers le produit exact."""
    k = c["notif"]; F = FORMULES.get(k)
    if not F:
        return f'<a class="btn btn-main lp-go" href="{c["shop"]}" data-act="order" target="_blank" rel="noopener">{"🎁 Profite de l'offre<small>voir les prix</small>" if promo else "💰 Voir les prix"}</a>'
    opts = F["opts"]; dc, df = F["def"].split("|"); url, pr, old = opts[F["def"]]
    seg = lambda cls, items, on: (f'<div class="fm-seg {cls}" role="group">' + "".join(
        f'<button type="button" data-v="{v}" aria-pressed="{"true" if v == on else "false"}"{" class=on" if v == on else ""}><b>{esc(t)}</b>{f"<small>{esc(sub)}</small>" if sub else ""}</button>'
        for v, t, sub in items) + '</div>')
    n = [0]
    def lab(t):
        n[0] += 1
        return f'<p class="fm-l"><i>{n[0]}</i>{t}</p>'
    cont = (lab("Contenu") + seg("fm-c", [(v, t, sub if v != "pack" else "Toute l'année") for v, t, sub in F["contenus"]], dc)) if F.get("contenus") else ""
    fmt_items = [("imp", "📦 Imprimé + PDF", "livré chez toi"), ("pdf", "📄 PDF seul", "envoyé après paiement")]
    # Test depuis le 18/12/2026 (/offre/ et pages classe) : PDF seul retiré, produits PDF désactivés sur Converty. 0 PDF vendu sur 6 commandes,
    # et il faisait comparer les prix (paiement en ligne). Le livre imprimé + PDF inclus est montré seul. Pour remettre un lien PDF : bouton .fm-pdf data-v="pdf" (géré par FM_JS).
    fmt = ('<p class="fm-inc">📦 Livre imprimé, livré chez toi <b>+ PDF inclus</b></p>') if imprime_seul else (lab("Format") + seg("fm-f", fmt_items, df))
    vid = ""
    if f"{dc}|{df}v" in opts:
        plus = dt(round(opts[f"{dc}|{df}v"][1] - pr, 1)).replace(" DT", "")
        vid = lab("Formation en vidéos") + seg("fm-w", [("", "Sans vidéo", "le livre seul"), ("v", "🎬 Avec vidéo", (f"{F['video_h']} h{(' : ' + F['video_txt']) if F.get('video_txt') else ' de cours'} · " if F.get("video_h") else f"{F['video_txt']} · " if F.get("video_txt") else "") + f"+{plus} DT")], "")
    pct = round((1 - pr / old) * 100) if old > pr else 0
    return (f'<div class="fm" id="f-{k}" data-o=\'{json.dumps(opts, ensure_ascii=False)}\' data-c="{dc}" data-f="{df}" data-w=""{f' data-vh="{F["video_h"]}"' if F.get("video_h") else ""}{f' data-vt="{esc(F["video_txt"])}"' if F.get("video_txt") else ""}{f' data-until="{fin}"' if fin else ""}>'
            f'<p class="fm-h">{"🛒 Ton livre" if imprime_seul and not cont and not vid else "🛒 Choisis ta formule"}</p>{cont}{fmt}<p class="fm-spec"{" hidden" if df == "pdf" else ""}><span>➰ Spirale métallique</span><span>🎨 Impression en couleur</span></p>{vid}'
            + (f'<p class="fm-ex" data-ex="{esc(json.dumps(EXAM_BAC if k.startswith("bac") else EXAM_LYC, ensure_ascii=False))}" hidden></p>' if exam else "") +
            f'<div class="fm-price"><s class="fm-old"{"" if pct else " hidden"}>{dt(old)}</s><b class="fm-new">{dt(pr)}</b><span class="fm-pct"{"" if pct else " hidden"}>-{pct} %</span></div>'
            f'<p class="fm-save" hidden></p>'
            f'<p class="fm-note">🚚 Livraison gratuite · 💵 Paiement à la livraison</p>'
            f'<a class="btn btn-main lp-go" href="{url}" data-act="order" data-value="{pr}" data-fm="{F["def"]}" target="_blank" rel="noopener">{"🛒 Commander<small>🎁 et profite de l'offre</small>" if promo else "🛒 Commander"}</a></div>')


# Script de la carte formule, commun à /offre/ et aux pages classe (fmT = suivi, fourni par la page)
FM_JS = r"""function fmt(x){return(''+x).replace('.',',')+' DT'}
function fmMark(f,s,v){f.querySelectorAll(s+' button').forEach(function(b){var on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
function fmSet(f){var o=JSON.parse(f.dataset.o),c=f.dataset.c,v=f.dataset.f,w=f.dataset.w||'',key=c+'|'+v+w,r=o[key];if(!r){w=f.dataset.w='';key=c+'|'+v;r=o[key]}if(!r)return;
fmMark(f,'.fm-c',c);fmMark(f,'.fm-f',v);fmMark(f,'.fm-w',w);var spc=f.querySelector('.fm-spec');if(spc)spc.hidden=v==='pdf';
var ws=f.querySelector('.fm-w button[data-v="v"] small'),a=o[c+'|'+v+'v'],b0=o[c+'|'+v];if(ws&&a&&b0)ws.textContent=(f.dataset.vh?f.dataset.vh+' h'+(f.dataset.vt?' : '+f.dataset.vt:' de cours')+' · ':f.dataset.vt?f.dataset.vt+' · ':'')+'+'+fmt(Math.round((a[1]-b0[1])*10)/10);
var pct=r[2]>r[1]?Math.round((1-r[1]/r[2])*100):0,old=f.querySelector('.fm-old'),pc=f.querySelector('.fm-pct');
f.querySelector('.fm-new').textContent=fmt(r[1]);old.textContent=fmt(r[2]);pc.textContent='-'+pct+' %';old.hidden=pc.hidden=!pct||f.classList.contains('fm-end');
var sv=f.querySelector('.fm-save'),f1=o['t1|'+v],f2=o['t2|'+v],e=c==='pack'&&f1&&f2?Math.round(f1[1]+f2[1]-r[1]):0;sv.hidden=!(e>0);if(e>0)sv.textContent='🎁 Tu économises '+e+' DT par rapport aux 2 tomes séparés';
var dig=v==='pdf',P=f.closest('.lp-offer'),hw=P&&P.querySelectorAll('.lp-how li span'),mc=P&&P.querySelector('.lp-micro');
f.querySelector('.fm-note').textContent=dig?(w?'📄 PDF + 🎬 corrections en vidéo, envoyés après paiement':'📄 PDF envoyé après paiement · pas de livraison'):(w?'🚚 Livraison gratuite · 💵 Paiement à la livraison · 🎬 accès vidéo inclus':'🚚 Livraison gratuite · 💵 Paiement à la livraison');
if(hw&&hw.length===3){if(!P.dataset.how)P.dataset.how=JSON.stringify([].map.call(hw,function(x){return x.textContent}));var d=JSON.parse(P.dataset.how);
var t=dig?['Tu commandes en 1 minute','On confirme avec toi et tu paies par Zitouna IZI, D17…',w?'Tu reçois ton PDF + l’accès aux vidéos':'Tu reçois ton fichier PDF']:d;hw.forEach(function(x,i){x.textContent=t[i]})}
if(mc){if(!mc.dataset.d)mc.dataset.d=mc.textContent;mc.textContent=dig?'Commande en 1 minute · paiement en ligne (Zitouna IZI, D17…), pas de livraison':mc.dataset.d}
var g=f.querySelector('.lp-go');g.href=r[0];g.dataset.value=r[1];g.dataset.fm=key;
var pl=f.querySelector('.fm-pdf'),inc=f.querySelector('.fm-inc');if(pl){var ot=dig?'imp':'pdf',ro=o[c+'|'+ot+w]||o[c+'|'+ot];pl.hidden=!ro;if(ro){pl.dataset.v=ot;pl.innerHTML=dig?'📦 Plutôt le livre imprimé ? <u>'+fmt(ro[1])+' · livré, paiement à la livraison</u>':'📄 Seulement le PDF ? <u>'+fmt(ro[1])+' · paiement en ligne</u>'}}
if(inc)inc.innerHTML=dig?'📄 Version <b>PDF seule</b>, envoyée après paiement en ligne':'📦 Livre imprimé, livré chez toi <b>+ PDF inclus</b>'}
document.querySelectorAll('.fm').forEach(function(f){fmSet(f);f.addEventListener('click',function(e){var b=e.target.closest('button[data-v]');if(!b)return;f.dataset.t=1;
if(b.closest('.fm-c'))f.dataset.c=b.dataset.v;else if(b.closest('.fm-w'))f.dataset.w=b.dataset.v;else f.dataset.f=b.dataset.v;fmSet(f);fmT('Formule',{classe:f.id.slice(2),formule:f.querySelector('.lp-go').dataset.fm})})});
"""


def class_page(c):
    cov_hero = duo(c, f'''<img class="cover" src="{c['cover']}" srcset="{c['cover'].replace('.webp','-600.webp')} 600w, {c['cover']} 900w" sizes="(max-width:700px) 82vw, 440px" fetchpriority="high" alt="{esc(c['book'])} – Sahalha, Tunisie" width="900" height="1200">''', small=False)
    cov_small = duo(c, f'''<img src="{c['cover'].replace('.webp','-600.webp')}" alt="Couverture – {esc(c['book'])}" width="900" height="1200" loading="lazy" decoding="async">''')
    faq = [
     (f"Où télécharger un résumé d'informatique {c['short']} en PDF ?", f"Sur cette page : {len(fiches_for(c['notif']))} fiches de résumé gratuites, à ouvrir ou à télécharger en PDF, sans compte."),
     (f"Où trouver des exercices d'informatique {c['short']} avec correction ?", f"Sur cette page aussi : {sum(bool(exo_h(ch)) for ch in class_chaps(c['notif']))} exercices corrigés gratuits, un par cours. Les séries complètes et leurs corrections sont dans le livre."),
     (f"Le livre {c['short']} suit-il le programme officiel ?", c.get("faq_prog") or "Oui : il suit le programme tunisien d'Algorithmique et Programmation, avec le cours, les séries d'exercices et les corrections en algorithme et en Python."),
     (f"Qu'est-ce qu'on étudie en informatique en {c['short']} ?", "Au programme : " + ", ".join(ch["name"] for ch in class_chaps(c["notif"])[:12]) + ". Chaque chapitre a un cours gratuit en ligne avec un exercice corrigé sur cette page."),
     ("Comment être prévenu(e) des lives et des nouvelles fiches ?", "Active les alertes Sahalha sur cette page (bloc « Reçois une alerte avant chaque live ») : les lives se font sur YouTube et le replay reste disponible. Pour une question, écris sur WhatsApp au 23 235 642."),
    ]
    url = f"{BASE}/{c['slug']}/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Course", "name": c.get("course") or f"Algorithme et programmation Python – {c['short']}", "description": c["desc"], "inLanguage": "fr-TN",
         "educationalLevel": c["short"], "url": url,
         "provider": {"@type": "EducationalOrganization", "name": "Sahalha", "url": BASE + "/"},
         "hasCourseInstance": {"@type": "CourseInstance", "courseMode": "online", "courseWorkload": "PT1H"},
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "TND", "category": "Free"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": c["short"], "item": url}]},
        faq_ld(faq)]}
    chips = "".join(f'<a href="{CHIP_LINK.get(x, "#parcours")}">{esc(x)}</a>' for x in c["chaps"])
    toks = c.get("toks") or ["Si … Sinon", "def f(x):", "Pour i de 1 à n"]
    pts = "".join(f"<li>{esc(x)}</li>" for x in c["bookpts"])
    body = f"""{nav(c['slug'] + '/')}
<main data-clarity-unmask="true" id="main">
<section class="hero phero"><div class="hero-blob b1"></div><div class="hero-blob b2"></div>
<span class="tok" style="left:8%;top:20%">{esc(toks[0])}</span><span class="tok" style="left:52%;top:82%;animation-delay:-4s">{esc(toks[1])}</span><span class="tok" style="left:40%;top:10%;animation-delay:-2s">{esc(toks[2])}</span>
<div class="wrap">
<div class="reveal in"><div class="crumbs"><a href="/">Accueil</a> › {c['short']}</div>
<h1>{c['h1']}</h1><p class="lead">{esc(c['lead'])}</p><span class="ar" lang="ar" dir="rtl">مرحبا بيك، هنا تلقى كل شي باش تسلكها في الانفو 💯</span>
<div class="btns">{'<a class="btn btn-main" href="#parcours">▶ Commencer le cours</a><a class="btn btn-hero-book" href="#livre">📘 Découvrir le livre</a>' if class_chaps(c['notif']) else '<a class="btn btn-main" href="#livre">📘 Découvrir le livre</a>'}</div></div>
<div class="reveal in d2"><a href="#apercu" class="open-book" aria-label="Feuilleter le livre">{cov_hero}</a></div>
</div></section>
{parcours(c)}
{trad_block(c)}{eco_block(c)}{qt_block(c)}

<section id="fiches" style="background:var(--cream2)"><div class="wrap">
<div class="reveal"><span class="eyebrow">Gratuit</span><h2>Résumés de cours PDF – {c['short']}</h2><p class="sub">{len(fiches_for(c['notif']))} fiches gratuites qui résument tes cours, avec les points « À retenir ». Clique pour ouvrir ou télécharger le PDF.</p></div>
<div class="fiches">{fiche_cards(fiches_for(c['notif']), cls=c['notif'])}</div>
</div></section>
{exo_class(c)}
{exo_section([f for f in EXOS if c['notif'] in (f.get('classes') or [])], "Exercices gratuits – " + c['short'])}


<section id="livre"><div class="wrap"><div class="book reveal">
{cov_small}
<div><span class="eyebrow">Le livre</span><h2>{esc(c['book'])}</h2><ul class="checks">{pts}</ul>
{formule(c, (_S.get("offre") or {}).get("promo", ""), (_S.get("offre") or {}).get("fin") or "", imprime_seul=True)}<div class="btns"><a class="btn btn-sm btn-fiches" href="#fiches">📄 Fiches gratuites</a>{'<a class="btn btn-book open-book" href="#apercu">📖 Feuilleter le livre</a>' if c.get('apercu') else ''}<a class="btn btn-light" href="{WA_DIRECT}" target="_blank" rel="noopener">Une question ?</a></div>{offer()}</div>
</div></div></section>

{apercu_block(c)}


<section><div class="wrap split">
<div class="reveal"><span class="eyebrow">Vidéos</span><h2>Comprends en vidéo</h2><p class="sub">{esc(c.get("video_sub") or "Les vidéos Sahalha expliquent chaque notion en tunisien, en algorithme puis en Python.")}</p><a class="btn btn-dark" href="{YT}" target="_blank" rel="noopener">▶ Chaîne YouTube</a></div>
{video_block()}
</div></section>
<section><div class="wrap"><div class="live reveal">
<span class="dot"><i></i> Lives {c['short']}</span><h2>Lives et replays</h2><p class="sub">Les lives se font sur YouTube, avec questions/réponses. Chaque live reste enregistré : si tu le rates, tu le revois quand tu veux. Pour être prévenu(e) avant chaque live, rejoins la communauté WhatsApp Sahalha. <span class="ar" lang="ar" dir="rtl">باش يوصلك تنبيه قبل كل لايف، ادخل للكوميونيتي متاعنا على الواتساب 👇</span></p>
{NOTIF(c['notif'])}
</div></div></section>
<section class="faq" style="padding-top:0"><div class="wrap" style="max-width:820px"><div class="reveal"><h2>Questions fréquentes</h2></div>{faq_block(faq)}</div></section>
<div class="sbar" data-cls="{c["notif"]}" data-cname="{esc(c["short"])}" hidden><span><b>Livre {esc(c.get("nav") or c["short"])}</b><small>{offer(True)}{'<span class="sb-liv">' + (" · " if offer(True) else "") + "Livraison gratuite</span>"}</small></span><a class="btn btn-main btn-sm" href="#livre" data-voir="{c["shop"]}" data-f="f-{c['notif']}"{' data-choix="1"' if c.get("choix") else ""}>📖 Voir le livre</a></div>
</main>
<script>(function(){{var fmT=function(n,p){{shAfter(function(){{window.shPx&&shPx('trackCustom',n,p);try{{window.ttq&&ttq.track(n,p)}}catch(e){{}}}})}};
{FM_JS}document.querySelectorAll('.fm[data-until]').forEach(function(f){{if(new Date()>new Date(f.dataset.until+'T23:59:59')){{f.classList.add('fm-end');f.querySelector('.lp-go').textContent='🛒 Commander';fmSet(f)}}}});
/* Barre « Commander » : la formule choisie sur cette page ; sinon le lien de la classe (Converty, ou la carte de /offre/ s'il y a un choix) */
var sb=document.querySelector('.sbar a[data-f]'),f=sb&&document.getElementById(sb.dataset.f);if(f){{f.addEventListener('click',function(e){{if(e.target.closest('.fm-seg button'))f.dataset.pick=1}});
sb.addEventListener('click',function(){{if(sb.dataset.voir||sb.dataset.choix&&!f.dataset.pick)return;var g=f.querySelector('.lp-go');sb.href=g.href;sb.target='_blank';sb.rel='noopener';sb.dataset.value=g.dataset.value;sb.dataset.fm=g.dataset.fm}},true)}}}})()</script>"""
    return head(c["title"], c.get("meta") or c["desc"], c["slug"] + "/", c["kw"] + (", python, pandas, access, informatique tunisie, bac tunisie" if c["slug"] == "informatique-bac-economie-gestion" else ", algorithme, python, programmation, informatique tunisie, bac tunisie"), ld) + body + footer(c["notif"] != "baceco")

def write(path, s):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(s)

# Données du chat (assets/chat.js) — mêmes fiches/classes que le site, éditables via /admin
import re as _re
def _chat_json():
    pack = _S.get("pack_reussite") or SHOP + "/category/series-corrigees-en-video"
    fl = [{"t": f["title"], "pdf": f["pdf"], "p": f.get("pages") or 0, "c": f.get("classes", []),
           "n": int((_re.search(r"fiche-(\d+)", f["pdf"]) or [0, 0])[1])} for f in FICHES]
    cl = [{"k": c["notif"], "short": c["short"], "url": "/" + c["slug"] + "/", "shop": c["shop"],
           "fiches": [{"t": ftitle(f, c["notif"]), "pdf": f["pdf"], "p": f.get("pages") or 0, "c": f.get("classes", []),
                       "n": (f.get("num") or {}).get(c["notif"], 0)} for f in fiches_for(c["notif"])]} for c in CLASSES]
    return json.dumps({"wa": WA_DIRECT, "wa_comm": WA_COMM, "shop": SHOP, "pack": pack, "yt": YT, "tiktok": TIKTOK,
                       "classes": cl, "fiches": fl}, ensure_ascii=False, separators=(",", ":"))
write("assets/chat.json", _chat_json())


# ---------------- Pages chapitres (cours + exercice corrigé, en texte pour Google)
FICHE_BY_NUM = {int(__import__("re").search(r"fiche-(\d+)", f["pdf"]).group(1)): f for f in FICHES if __import__("re").search(r"fiche-(\d+)", f["pdf"])}
CHAP_FALLBACK = {"tri-par-selection": 11, "tri-par-insertion": 12, "algorithmes-de-recherche": 9, "boucle-pour": 3, "tableaux": 4,
                 "si-sinon": 2, "repeter-tant-que": 5, "sous-programmes": 6, "operations-elementaires": 1, "qt-designer-bac-pratique": 13}
CHAP_BY_SLUG = {ch["slug"]: ch for ch in CHAPS}
_LM0 = json.load(open(os.path.join(OUT, "content", "lastmod.json"), encoding="utf-8")) if os.path.exists(os.path.join(OUT, "content", "lastmod.json")) else {}
# Parcours : chapitres d'une classe, fiche liée à un chapitre, chapitre suivant
RAPPEL_PARTS = {"rappel-2eme-sciences": {1, 2, 3}, "rappel-2eme-informatique": {1, 2, 3, 4, 5, 6}, "rappel-2eme-3eme-sciences": {1, 2, 3, 4, 5, 6, 9}}
def class_chaps(notif):
    """Chapitres d'une classe dans l'ordre de ses fiches (Fiche 1 = rappel, puis les nouvelles notions)."""
    lst, key, out = [ch for ch in CHAPS if notif in ch.get("classes", [])], 1, []
    for k, ch in enumerate(lst):
        f = next((x for x in FICHES if ch.get("pdf") and x["pdf"] == ch["pdf"]), None)
        if f and notif in (f.get("num") or {}): key = f["num"][notif]
        elif ch.get("pdf"): key = 1          # couvert par la fiche de rappel
        out.append((key, k, ch))             # sans fiche : garde la place de son voisin
    return [ch for _, _, ch in sorted(out)]
def chap_fiche(ch, notif):
    """(fiche, est_un_rappel) pour ce chapitre dans cette classe, ou (None, False)."""
    f = next((x for x in FICHES if ch.get("pdf") and x["pdf"] == ch["pdf"]), None)
    if f and notif in (f.get("num") or {}): return f, False
    m = __import__("re").search(r"fiche-(\d+)", ch.get("pdf") or "")
    if m:
        for r in fiches_for(notif):
            key = r["pdf"].rsplit("/", 1)[-1][:-4]
            if int(m.group(1)) in RAPPEL_PARTS.get(key, ()): return r, True
    return None, False
def chap_next(ch, notif):
    lst = class_chaps(notif); i = next((k for k, x in enumerate(lst) if x["slug"] == ch["slug"]), -1)
    return lst[i + 1] if 0 <= i < len(lst) - 1 else None
def parcours(c):
    lst = class_chaps(c["notif"])
    if not lst: return ""
    prevs = {"3sc": ["2sc"], "bac": ["2sc", "3sc"], "3info": ["2info"]}.get(c["notif"], [])
    seen = {}
    for p in prevs:
        pc = next((x for x in CLASSES if x["notif"] == p), None)
        for ch in class_chaps(p): seen.setdefault(ch["slug"], (pc.get("nav") or pc["short"]) if pc else p)
    new = [ch for ch in lst if ch["slug"] not in seen]; old = [ch for ch in lst if ch["slug"] in seen]
    card = lambda i, ch, t: f'<a class="pc" href="/chapitres/{ch["slug"]}/" data-slug="{ch["slug"]}"><span class="pc-n">{i:02d}</span><span class="pc-b"><b>{esc(ch["name"])}</b><span class="pc-t">{esc(t)}</span></span><span class="pc-go">→</span></a>'
    cards = "".join(card(i, ch, ch.get("sub") or "Cours + exercice corrigé") for i, ch in enumerate(new, 1))
    rev = "".join(card(i, ch, "Révision · vu en " + seen[ch["slug"]]) for i, ch in enumerate(old, len(new) + 1))
    first = (new or lst)[0]
    revb = (f'<details class="cp-rev"><summary>🔁 Révision : {len(old)} cours vus les années d\'avant</summary><div class="cp-list">{rev}</div></details>') if old else ""
    return f"""<section id="parcours" class="cpath" data-cls="{c['notif']}" data-total="{len(lst)}"><div class="wrap">
<div class="reveal in"><span class="eyebrow">Ton parcours</span><h2>Les cours de {esc(c['short'])}, dans l'ordre</h2><p class="sub">Lis un cours (explications, animation, exercice corrigé), puis télécharge sa fiche pour réviser. Ta progression est gardée sur cet appareil.</p></div>
<div class="cp-bar reveal in"><div class="cp-prog"><i style="width:0"></i></div><span class="cp-txt">0 / {len(lst)} cours lus</span><a class="btn btn-main btn-sm cp-go" href="/chapitres/{first['slug']}/">▶ Commencer : {esc(first['name'])}</a></div>
{f'<p class="cp-h">✨ Nouveau en {esc(c["short"])}</p>' if old else ""}<div class="cp-list">{cards}</div>
{revb}
<p class="cp-book reveal">📘 Pour t'entraîner sur <b>tout</b> le programme : <a href="#livre">{esc(c['book'])}</a>, avec les séries d'exercices et toutes les corrections.</p>
</div></section>"""

def exo_h(ch):
    """Titre de l'exercice corrigé d'un cours (« Exercice corrigé : … »)."""
    return next((b["h2"] for b in ch["blocks"] if b.get("h2", "").lower().startswith("exercice")), None)
def exo_class(c):
    """Page de classe : les exercices corrigés des cours, avec un lien direct vers chaque énoncé."""
    lst = [ch for ch in class_chaps(c["notif"]) if exo_h(ch)]
    if not lst: return ""
    def card(i, ch):
        h = exo_h(ch); t = h.split(":", 1)[-1].strip(); t = t[:1].upper() + t[1:]
        return f'<a class="pc" href="/chapitres/{ch["slug"]}/#{_hid(h)}"><span class="pc-n">{i:02d}</span><span class="pc-b"><b>{esc(t)}</b><span class="pc-t">{esc(ch["name"])}</span></span><span class="pc-go">→</span></a>'
    prevs = {"3sc": ["2sc"], "bac": ["2sc", "3sc"], "3info": ["2info"]}.get(c["notif"], [])
    vus = {ch["slug"] for p in prevs for ch in class_chaps(p)}
    new = [ch for ch in lst if ch["slug"] not in vus]; old = [ch for ch in lst if ch["slug"] in vus]
    rev = (f'<details class="cp-rev"><summary>🔁 Révision : {len(old)} exercices sur les cours des années d\'avant</summary><div class="cp-list">' + "".join(card(i, ch) for i, ch in enumerate(old, len(new) + 1)) + '</div></details>') if old else ""
    how = "Access et Pandas" if c["notif"] == "baceco" else "algorithme et Python"
    return (f'<section id="exercices-corriges"><div class="wrap"><div class="reveal"><span class="eyebrow">Gratuit</span><h2>Exercices corrigés – {esc(c["short"])}</h2>'
            f'<p class="sub">{len(lst)} exercices d\'informatique avec correction ({how}), un par cours. Cherche d\'abord, puis ouvre la correction.</p></div>'
            f'<div class="cp-list">{"".join(card(i, ch) for i, ch in enumerate(new, 1))}</div>{rev}'
            f'<p class="cp-book">📘 Les séries complètes avec toutes les corrections sont dans <a href="#livre">{esc(c["book"][0].lower() + c["book"][1:])}</a>.</p></div></section>')

def chap_links(c):
    lst = [ch for ch in CHAPS if c["notif"] in ch.get("classes", [])]
    if not lst: return ""
    li = "".join(f'<a class="chip-link" href="/chapitres/{ch["slug"]}/">{esc(ch["name"])} <span>→</span></a>' for ch in lst)
    return f'<section style="padding-top:0"><div class="wrap"><div class="reveal"><span class="eyebrow">Cours en ligne</span><h2>Chapitres expliqués + exercice corrigé</h2></div><div class="chap-links">{li}</div></div></section>'

def _code(t):
    out = []
    for ln in t.split("\n"):
        body = ln.lstrip(" "); ind = len(ln) - len(body)
        out.append(f'<span class="ln" style="--i:{ind}">{esc(ln) if body else "&#8203;"}</span>')
    return "".join(out)

def _hid(t):
    import unicodedata, re as _r
    t = unicodedata.normalize("NFKD", t.lower()); t = "".join(c for c in t if not unicodedata.combining(c))
    return _r.sub(r"[^a-z0-9]+", "-", t).strip("-")[:48] or "partie"

def _blocks(bl):
    out = []
    for b in bl:
        if "h2" in b: out.append(f'<h2 id="{_hid(b["h2"])}">{esc(b["h2"])}</h2>')
        elif "h3" in b: out.append(f'<h3>{esc(b["h3"])}</h3>')
        elif "p" in b: out.append(f'<p>{esc(b["p"])}</p>')
        elif "lien" in b: out.append(f'<p class="ch-lien">👉 {_liens(b["lien"])}</p>')
        elif "note" in b: out.append(f'<p class="ch-note">{esc(b["note"])}</p>')
        elif "viz" in b:
            g = b["viz"]; out.append(f'<div class="viz" data-viz="{esc(g["kind"])}"' + "".join(f' data-{k}="{esc(",".join(map(str, v)) if isinstance(v, list) else str(v))}"' for k, v in g.items() if k != "kind") + '></div>')
        elif "steps" in b:
            out.append('<ol class="ch-steps">' + "".join("<li><p>" + esc(st["t"]) + "</p>" + (_blocks([{"img": st["img"]}]) if st.get("img") else "") + "</li>" for st in b["steps"]) + "</ol>")
        elif "img" in b:
            g = b["img"]; ss = f' srcset="{esc(g["small"])} 800w, {esc(g["src"])} {g["w"]}w" sizes="(max-width:860px) 94vw, 780px"' if g.get("small") else ""
            out.append(f'<figure class="ch-fig"><a href="{esc(g["src"])}" target="_blank" rel="noopener" aria-label="Agrandir l\'image"><img src="{esc(g["src"])}"{ss} alt="{esc(g["alt"])}" width="{g["w"]}" height="{g["h"]}" loading="lazy" decoding="async"></a>' + (f'<figcaption>{esc(g["cap"])}</figcaption>' if g.get("cap") else "") + '</figure>')
        elif "list" in b: out.append(f'<ul class="ch-list {b.get("cls","")}">' + "".join(f"<li>{esc(x)}</li>" for x in b["list"]) + "</ul>")
        elif "olist" in b: out.append('<ol class="ch-list">' + "".join(f"<li>{esc(x)}</li>" for x in b["olist"]) + "</ol>")
        elif "pre" in b: out.append(f'<figure class="ch-code one"><figcaption>{esc(b.get("lang","Algorithme"))}</figcaption><pre><code>{_code(b["pre"])}</code></pre></figure>')
        elif "code" in b: out.append(f'<div class="ch-codes"><figure class="ch-code"><figcaption>{esc(b["code"].get("la","Algorithme"))}</figcaption><pre><code>{_code(b["code"]["algo"])}</code></pre></figure><figure class="ch-code"><figcaption>{esc(b["code"].get("lb","Python"))}</figcaption><pre><code>{_code(b["code"]["py"])}</code></pre></figure></div>' + ('<p class="ch-try"><a href="/traducteur-algorithme-python/" data-try>⇄ Essayer ce code dans le traducteur</a></p>' if b["code"].get("tr") else ""))
        elif "table" in b:
            t = b["table"]; mono = set(t.get("mono", []))
            cap = f'<caption>{esc(t["caption"])}</caption>' if t.get("caption") else ""
            head = "".join(f"<th>{esc(h)}</th>" for h in t["head"])
            _cl = lambda j, x: " ".join(c for c in (("mono" if j in mono else ""), ("brk" if any(len(w) > 14 or (len(w) > 9 and ("(" in w or "." in w)) for w in str(x).split()) else "")) if c)
            rows = "".join("<tr>" + "".join(f'<td{(" class=" + chr(34) + _cl(j, x) + chr(34)) if _cl(j, x) else ""}>{esc(x)}</td>' for j, x in enumerate(r)) + "</tr>" for r in t["rows"])
            out.append(f'<div class="ch-table"><table>{cap}<thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')
        elif "details" in b: out.append(f'<details class="ch-corr"><summary>{esc(b["details"]["summary"])}</summary><div>{_blocks(b["details"]["blocks"])}</div></details>')
    return "".join(out)

def ch_next_block(ch, cls):
    """Fin de chapitre : fiche liée, chapitre suivant, livre de la classe (une variante par classe)."""
    if not cls: return ""
    vs = []
    for k, c in enumerate(cls):
        f, rap = chap_fiche(ch, c["notif"]); nx = chap_next(ch, c["notif"])
        if f:
            fiche = f'<a class="nx-card" href="{f["pdf"]}" target="_blank" rel="noopener" data-ev="fiche"><span class="nx-n">1</span><span><b>📄 {esc(ftitle(f, c["notif"]))}</b><small>{"Ce chapitre est résumé dans ta fiche de rappel" if rap else "Le résumé du cours"} · PDF gratuit</small></span></a>'
        else:
            fiche = f'<a class="nx-card" href="/{c["slug"]}/#fiches"><span class="nx-n">1</span><span><b>📄 Les résumés PDF de {esc(c["short"])}</b><small>Toutes gratuites, à télécharger</small></span></a>'
        if nx:
            nxt = f'<a class="nx-card" href="/chapitres/{nx["slug"]}/"><span class="nx-n">2</span><span><b>➡️ Cours suivant : {esc(nx["name"])}</b><small>{esc(nx.get("sub") or "Cours + exercice corrigé")}</small></span></a>'
        else:
            nxt = f'<a class="nx-card" href="/{c["slug"]}/#parcours"><span class="nx-n">2</span><span><b>🏁 Dernier cours de {esc(c["short"])} !</b><small>Revois ton parcours et les cours à reprendre</small></span></a>'
        pts = "".join(f"<li>{esc(x)}</li>" for x in c["bookpts"][:3])
        cov_small = duo(c, f'''<img src="{c['cover'].replace('.webp','-600.webp')}" alt="Couverture – {esc(c['book'])}" width="900" height="1200" loading="lazy" decoding="async">''')
        book = f'''<div class="nx-book"><span class="nx-n">3</span>{cov_small}<div><b>📘 Passe aux séries d'exercices</b><p>{esc(c['book'])} :</p><ul>{pts}</ul><div class="nx-btns"><a class="btn btn-main btn-sm" href="{voir(c['notif'])}">📖 Voir le livre</a><a class="btn btn-light btn-sm" href="{c['shop']}" target="_blank" rel="noopener">🛒 Commander</a></div>{offer()}</div></div>'''
        vs.append(f'<div class="nx-v" data-cls="{c["notif"]}" data-voir="{voir(c["notif"])}" data-book="{esc(c["book"])}"{"" if k == 0 else " hidden"}>{fiche}{nxt}{book}</div>')
    chooser = "" if len(cls) == 1 else '<div class="nx-pick" role="group" aria-label="Ta classe"><span>Ta classe :</span>' + "".join(f'<button type="button" class="fchip{" on" if k == 0 else ""}" data-f="{c["notif"]}" aria-pressed="{"true" if k == 0 else "false"}">{esc(c["short"])}</button>' for k, c in enumerate(cls)) + "</div>"
    return f'<section class="ch-next" aria-labelledby="nx-h"><h2 id="nx-h">🎉 Cours terminé ! Et maintenant ?</h2>{chooser}{"".join(vs)}</section>'

def ch_sbar(cls, tab=False):
    """Barre « Voir le livre » fixe sur les cours et les sujets blancs (tab : nouvel onglet, pour ne pas quitter un exercice en cours) : le livre de la classe de l'élève (dernière page de classe visitée, sinon la classe choisie)."""
    if not cls: return ""
    data = {c["notif"]: {"n": c.get("nav") or c["short"], "s": voir(c["notif"])} for c in cls}
    c = cls[0]
    return (f'<div class="sbar ch-sb" hidden data-c="{esc(json.dumps(data, ensure_ascii=False))}"><span><b>Livre {esc(c.get("nav") or c["short"])}</b>'
            f'<small>{offer(True)}<span class="sb-liv">{" · " if offer(True) else ""}Livraison gratuite</span></small></span>'
            f'<a class="btn btn-main btn-sm" href="{voir(c["notif"])}"{TAB if tab else ""}>📖 Voir le livre</a></div>')

TAB = ' target="_blank" rel="noopener"'
def pick_sbar(var="shBar", tab=False):
    """Barre « Voir le livre » des pages où l'élève choisit sa classe (traducteur, liste des cours) : cachée avant le choix, puis le livre de sa classe."""
    data = {c["notif"]: [c.get("nav") or c["short"], voir(c["notif"])] for c in CLASSES}
    return (f'<div class="sbar sb-pick" id="sb-pick" hidden data-cname=""><span><b></b><small>{offer(True)}<span class="sb-liv">{" · " if offer(True) else ""}Livraison gratuite</span></small></span>'
            f'<a class="btn btn-main btn-sm" href="/offre/"{TAB if tab else ""}>📖 Voir le livre</a></div>'
            f'<script>window.{var}=function(k){{var D={json.dumps(data, ensure_ascii=False, separators=(",", ":"))},b=document.getElementById("sb-pick"),d=D[k];b.hidden=!d;b.classList.toggle("on",!!d);if(!d)return;b.dataset.cname=d[0];b.querySelector("b").textContent="Livre "+d[0];b.querySelector("a").href=d[1];try{{localStorage.setItem("sh-last",k)}}catch(e){{}}}}</script>')

def ch_toc(ch):
    """Sommaire du cours (liens vers chaque partie) + accès direct à l'exercice corrigé."""
    hs = [b["h2"] for b in ch["blocks"] if "h2" in b]
    if len(hs) < 3: return ""
    ex = next((h for h in hs if h.lower().startswith("exercice")), None)
    li = "".join(f'<li><a href="#{_hid(h)}">{esc(h)}</a></li>' for h in hs)
    go = f'<a class="ch-toex" href="#{_hid(ex)}">✏️ Aller à l\'exercice corrigé</a>' if ex else ""
    # accès direct au code quand il arrive après la 2e partie
    h = None
    for b in ch["blocks"]:
        if "h2" in b:
            h = b["h2"]
            if h == ex: break
        elif "code" in b or b.get("lang") == "Python":
            if h and hs.index(h) >= 2: go = f'<a class="ch-toex ch-topdf" href="#{_hid(h)}">💻 Aller au code</a>' + go
            break
    if ch.get("pdf"): go += f'<a class="ch-toex ch-topdf" href="{ch["pdf"]}" target="_blank" rel="noopener" data-ev="fiche">📄 Résumé PDF</a>'
    return f'<nav class="ch-toc" aria-label="Sommaire du cours"><details><summary>📑 Sommaire · {len(hs)} parties</summary><ol>{li}</ol></details>{go}</nav>'

def _liens(t):
    """[[slug|texte]] devient un lien vers le cours."""
    return re.sub(r"\[\[([a-z0-9-]+)\|([^\]]+)\]\]", lambda m: f'<a href="/chapitres/{m.group(1)}/">{m.group(2)}</a>' if m.group(1) in CHAP_BY_SLUG else m.group(2), esc(t))

def ch_bref(ch):
    """Encadré « En bref » : la réponse directe en 2-3 phrases (extraits Google / réponses IA), liens [[slug|texte]] vers d'autres cours."""
    t = ch.get("bref")
    if not t: return ""
    h = _liens(t)
    return f'<div class="ch-bref"><b>En bref</b><p>{h}</p></div>'

def chapter_page(ch):
    cls = [c for c in CLASSES if c["notif"] in ch.get("classes", [])]
    main = cls[-1] if cls else CLASSES[-1]
    path = f'chapitres/{ch["slug"]}/'
    home_c = cls[0] if cls else None  # classe où le chapitre apparaît en premier
    crumbs = [("Accueil", "/")] + ([(home_c["short"], f'/{home_c["slug"]}/')] if home_c else [("Cours", "/chapitres/")]) + [(ch["name"], "/" + path)]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "LearningResource", "name": ch["h1"], "description": ch["desc"], "abstract": re.sub(r"\[\[[a-z0-9-]+\|([^\]]+)\]\]", r"\1", ch.get("bref", "")), "inLanguage": "fr-TN", "url": f"{BASE}/{path}",
         "educationalLevel": ch.get("levels", ""), "learningResourceType": "Cours et exercice corrigé", "teaches": ch["name"],
         "isAccessibleForFree": True, **({"image": [BASE + b["img"]["src"] for b in ch["blocks"] if "img" in b]} if any("img" in b for b in ch["blocks"]) else {}), "provider": {"@type": "EducationalOrganization", "@id": BASE + "/#org", "name": "Sahalha Teshel", "url": BASE + "/"},
         "author": {"@type": "Person", "@id": BASE + "/#akram", "name": "Akram Taktak", "url": BASE + "/qui-est-akram/"}, **({"dateModified": _LM0["/" + path][1]} if "/" + path in _LM0 else {})},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": BASE + u} for i, (n, u) in enumerate(crumbs)]}]}
    faq = [(x[0], x[1], x[2] if len(x) > 2 else "") for x in ch.get("faq", [])]
    if faq: ld["@graph"].append(faq_ld([(q, a + (" Exemple : " + " ; ".join(l.strip() for l in e.split("\n") if l.strip()) if e else "")) for q, a, e in faq]))
    rel = []
    for sl in ch.get("related", []):
        if sl in CHAP_BY_SLUG: rel.append(f'<a href="/chapitres/{sl}/">{esc(CHAP_BY_SLUG[sl]["name"])}</a>')
        elif CHAP_FALLBACK.get(sl) in FICHE_BY_NUM:
            f = FICHE_BY_NUM[CHAP_FALLBACK[sl]]; rel.append(f'<a href="{f["pdf"]}" target="_blank" rel="noopener">{esc(f["title"].split("–")[-1].strip())} (fiche PDF)</a>')
    tags = "".join(f'<a class="ch-tag" href="/{c["slug"]}/">{esc(c["short"])}</a>' for c in cls) + (f'<span class="ch-tag muted">{esc(ch["levels"])}</span>' if ch.get("levels") else "") + '<a class="ch-tag muted" href="/qui-est-akram/" rel="author">✍️ Akram Taktak</a>'
    bc = " › ".join(f'<a href="{u}">{esc(n)}</a>' if i < len(crumbs) - 1 else esc(n) for i, (n, u) in enumerate(crumbs))
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap">
<div class="wrap ch-wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane">{bc}</nav>
<h1>{esc(ch["h1"])} <small>{esc(ch.get("sub",""))}</small></h1>
<div class="ch-tags">{tags}</div>
{ch_bref(ch)}
<p class="ch-intro">{esc(ch["intro"])}</p>
{ch_toc(ch)}{eco_try(ch)}{qt_try(ch)}
<article class="ch-body">{_blocks(ch["blocks"])}</article>
{('<section class="ch-err" aria-labelledby="err-h"><h2 id="err-h">Erreurs fréquentes en Python</h2><p>Quand Python s’arrête, lis la <b>dernière ligne</b> du message : elle dit quelle erreur tu as faite. Voici celles de ce cours, avec le code faux et le code juste.</p><div class="er-list">' + "".join(f'<div class="er"><code class="er-m">{esc(m)}</code><p><b>Pourquoi :</b> {esc(c)}.</p><div class="er-ex"><figure class="ch-code"><figcaption>❌ Faux</figcaption><pre><code>{_code(w)}</code></pre></figure><figure class="ch-code"><figcaption>✅ Juste</figcaption><pre><code>{_code(r)}</code></pre></figure></div><p><b>Retiens :</b> {esc(f)}.</p></div>' for m, c, f, s, w, r in ERR_PY if s == ch["slug"]) + '</div></section>') if any(e[3] == ch["slug"] for e in ERR_PY) else ""}
{('<section class="ch-faq faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions fréquentes</h2>' + "".join(f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p>' + (f'<figure class="ch-code one"><figcaption>Exemple</figcaption><pre><code>{_code(e)}</code></pre></figure>' if e else "") + '</details>' for q, a, e in faq) + '</section>') if faq else ""}
{('<p class="ch-rel"><b>Cours liés :</b> ' + " · ".join(rel) + "</p>") if rel else ""}
{ch_next_block(ch, cls)}
{ch_sbar(cls)}
</div>
</main>"""
    md = ch.get("meta") or ch["desc"]
    if ch.get("pdf"): md += next((s for s in (" Résumé PDF gratuit.", " Résumé PDF.") if len(md + s) <= 160), "")
    page = head(ch["title"], md, path, ch["kw"], ld, og_type="article") + body + footer(ch.get("classes") != ["baceco"])
    if "data-try" in body:  # l'exemple du cours part avec l'élève vers le traducteur
        page = page.replace("</body>", """<script>document.addEventListener("click",function(e){var a=e.target.closest("[data-try]");if(!a)return;var c=a.parentNode.previousElementSibling.querySelector("code");try{sessionStorage.setItem("sh-tr-ex",[].map.call(c.querySelectorAll(".ln"),function(l){return l.textContent.replace(/\\u200b/g,"")}).join("\\n"))}catch(x){}})</script>\n</body>""", 1)
    if 'class="viz"' in body:
        page = page.replace("</body>", f'<script src="/assets/viz.js?v={_V("viz.js")}" defer></script>\n</body>', 1)
    return page

def chapters_index():
    """Tous les cours : recherche + une classe en 1 clic (mémorisée), nouveautés d'abord, progression (sh-fcls / sh-done)."""
    path = "chapitres/"
    cmap = {c["notif"]: c for c in CLASSES}
    clab = lambda k: {"bac": "Bac Sc", "baceco": "Bac Éco"}.get(k, cmap[k].get("nav") or cmap[k]["short"])
    order = [c["notif"] for c in CLASSES]
    prevs = {"3sc": ["2sc"], "bac": ["2sc", "3sc"], "3info": ["2info"]}
    # Pour chaque classe : [slug, "" (nouveau) ou classe où le cours a été vu]
    plan = {}
    for k in order:
        seen = {}
        for p in prevs.get(k, []):
            for ch in class_chaps(p): seen.setdefault(ch["slug"], clab(p))
        lst = class_chaps(k)
        plan[k] = [[ch["slug"], ""] for ch in lst if ch["slug"] not in seen] + [[ch["slug"], seen[ch["slug"]]] for ch in lst if ch["slug"] in seen]
    cards = "".join(f'<a class="pc" href="/chapitres/{ch["slug"]}/" data-slug="{ch["slug"]}" data-cls="{" ".join(ch.get("classes", []))}" data-q="{esc(ch["name"] + " " + ch.get("kw", ""))}"><span class="pc-n">{i:02d}</span><span class="pc-b"><b>{esc(ch["name"])}</b><span class="pc-t">{esc(" · ".join(clab(k) for k in ch.get("classes", []) if k in cmap))}</span></span><span class="pc-go">→</span></a>' for i, ch in enumerate(CHAPS, 1))
    chips = '<button type="button" class="pt" data-k="all" aria-pressed="false">Tous</button>' + "".join(f'<button type="button" class="pt" data-k="{k}" aria-pressed="false">{esc(clab(k))}</button>' for k in order)
    labs = {k: [clab(k), cmap[k]["slug"]] for k in order}
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Cours d'informatique au lycée – algorithme, Python, Access et Pandas", "url": f"{BASE}/{path}", "inLanguage": "fr-TN"},
        {"@type": "ItemList", "name": "Cours d'informatique au lycée", "itemListElement": [{"@type": "ListItem", "position": k + 1, "name": ch["name"], "url": f"{BASE}/chapitres/{ch['slug']}/"} for k, ch in enumerate(CHAPS)]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": "Cours", "item": f"{BASE}/{path}"}]}]}
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap"><div class="wrap ch-wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Cours</span></nav>
<h1>Cours d'informatique <small>algorithme, Python, Access et Pandas : {len(CHAPS)} cours gratuits avec exercice corrigé</small></h1>
<p class="ch-intro">{len(CHAPS)} cours gratuits d'informatique du lycée en Tunisie, de la 2ème au Bac, sans compte. Chaque cours : l'explication, l'algorithme et le Python côte à côte (Access et Pandas en Bac Éco), un exemple déroulé, les pièges fréquents et un exercice corrigé. Choisis ta classe pour voir tes cours dans l'ordre du programme, ou cherche une notion. <a href="/informatique-lycee-tunisie/">Le programme classe par classe →</a> <a href="/{ALGO_PATH}">Algorithme et programmation, par section →</a></p>
<p class="ch-try" id="ci-tr"><a href="/traducteur-algorithme-python/">⇄ Nouveau : traduis ton algorithme en Python</a></p>
<div class="ci" id="parcours">
<div class="hm-search ci-search" role="search"><label for="ci-q" class="sr-only">Chercher un cours</label><span aria-hidden="true">🔍</span><input id="ci-q" type="search" placeholder="Cherche : tri, tant que, if elif, pandas…" autocomplete="off" enterkeyhint="search"></div>
<p class="path-q">Ta classe 👇</p>
<div class="path-tabs ci-tabs" role="group" aria-label="Classe">{chips}</div>
<div class="ci-sum" aria-live="polite"><span class="ci-st"></span><a class="btn btn-main btn-sm ci-go" href="#" hidden></a></div>
<p class="ci-h ci-hn" hidden>✨ Nouveau cette année</p>
<div class="path-grid ci-grid">{cards}</div>
<p class="ci-h ci-hr" hidden>🔁 Révision : vu les années d'avant</p>
<div class="path-grid ci-grid2"></div>
<p class="ci-none" hidden>Aucun cours ne correspond. Essaie un autre mot ou choisis « Tous ».</p>
</div>
</div></main>
{pick_sbar()}
<script>(function(){{var P={json.dumps(plan, ensure_ascii=False, separators=(",", ":"))},L={json.dumps(labs, ensure_ascii=False, separators=(",", ":"))};
var r=document.getElementById("parcours"),g1=r.querySelector(".ci-grid"),g2=r.querySelector(".ci-grid2"),hn=r.querySelector(".ci-hn"),hr=r.querySelector(".ci-hr"),st=r.querySelector(".ci-st"),go=r.querySelector(".ci-go"),none=r.querySelector(".ci-none"),q=document.getElementById("ci-q");
var cards=[].slice.call(r.querySelectorAll(".pc")),by={{}};cards.forEach(function(c){{by[c.dataset.slug]=c;c.dataset.t=c.querySelector(".pc-t").textContent}});
var get=function(k){{try{{return localStorage.getItem(k)}}catch(e){{return null}}}},done=[];try{{done=JSON.parse(get("sh-done")||"[]")}}catch(e){{}}
var nz=function(x){{return x.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9 ]/g," ")}};
cards.forEach(function(c){{c.dataset.n=nz(c.dataset.q);if(done.indexOf(c.dataset.slug)>-1){{c.classList.add("done");c.querySelector(".pc-go").textContent="✓"}}}});
var cur="all";
function draw(){{var w=nz(q.value).trim().split(/\\s+/).filter(Boolean),k=cur,shown=0;document.getElementById("ci-tr").hidden=k==="baceco";shBar(k);
r.querySelectorAll(".ci-tabs .pt").forEach(function(b){{var a=b.dataset.k===k;b.classList.toggle("on",a);b.setAttribute("aria-pressed",a)}});
var ok=function(c){{return w.every(function(x){{return c.dataset.n.indexOf(x)>-1}})}};
if(k==="all"){{cards.forEach(function(c,i){{g1.appendChild(c);c.classList.remove("new");c.querySelector(".pc-n").textContent=("0"+(i+1)).slice(-2);c.querySelector(".pc-t").textContent=c.dataset.t;c.hidden=!ok(c);if(!c.hidden)shown++}});hn.hidden=hr.hidden=true;
st.textContent=w.length?shown+" cours trouvé"+(shown>1?"s":""):cards.length+" cours, de la 2ème au Bac";go.hidden=true}}
else{{cards.forEach(function(c){{c.hidden=true}});var n=0,nn=0,nr=0,rd=0,nx=null;
P[k].forEach(function(x){{var c=by[x[0]];if(!c)return;n++;var isNew=!x[1];(isNew?g1:g2).appendChild(c);c.classList.toggle("new",isNew);
c.querySelector(".pc-n").textContent=("0"+n).slice(-2);c.querySelector(".pc-t").textContent=isNew?"Cours + exercice corrigé":"Révision · vu en "+x[1];
if(done.indexOf(x[0])>-1)rd++;else if(!nx)nx=c;c.hidden=!ok(c);if(!c.hidden){{shown++;isNew?nn++:nr++}}}});
hn.hidden=hr.hidden=!(nn&&nr);
st.innerHTML=w.length?shown+" cours trouvé"+(shown>1?"s":"")+" en <b>"+L[k][0]+"</b>":"<b>"+L[k][0]+"</b> : "+n+" cours"+(rd?" · "+rd+" / "+n+" lus":"");
go.hidden=!!w.length;if(!w.length){{if(nx){{go.href=nx.href;go.textContent=(rd?"▶ Continuer : ":"▶ Commencer : ")+nx.querySelector("b").textContent}}else{{go.href="/"+L[k][1]+"/#livre";go.textContent="🏆 Tout est lu : passe au livre"}}}}}}
none.hidden=!!shown}}
r.querySelectorAll(".ci-tabs .pt").forEach(function(b){{b.addEventListener("click",function(){{cur=b.dataset.k;draw();try{{history.replaceState(null,"",cur==="all"?location.pathname:"#"+cur)}}catch(e){{}}}})}});
var tm;q.addEventListener("input",function(){{if(q.value.trim()&&cur!=="all")cur="all";draw();clearTimeout(tm);tm=setTimeout(function(){{try{{window.clarity&&clarity("event","recherche_cours")}}catch(e){{}}}},1500)}});
var h=location.hash.slice(1),m=get("sh-fcls");cur=P[h]?h:(P[m]?m:"all");draw()}})()</script>"""
    return head(f"Cours d'informatique lycée : {len(CHAPS)} leçons gratuites", "Tous les cours d'informatique du lycée en Tunisie, de la 2ème au Bac : algorithme, Python, Access et Pandas, avec animations et exercices corrigés.", path, "cours informatique lycée tunisie, chapitres informatique, algorithme lycée tunisie, cours algorithme et programmation, informatique 2ème 3ème bac, section scientifique, section informatique, 3ème info, bac éco informatique, access pandas bac, python lycée tunisie, exercices corrigés", ld) + body + footer(True)

SECTIONS = [
    {"id": "scientifique", "name": "Section scientifique", "sub": "Math · Sciences exp · Technique",
     "classes": [("2sc", "2ème Sciences", "2ème", "les bases"), ("3sc", "3ème Sciences", "3ème", "boucles & modules"), ("bac", "Bac scientifique", "Bac", "tris, recherche, Qt")], "soon": []},
    {"id": "info", "name": "Section informatique", "sub": "Sciences de l'informatique",
     "classes": [("2info", "2ème Info", "2ème", "les bases"), ("3info", "3ème Info", "3ème", "matrices, fichiers, Qt")], "soon": [("Bac Info", "bientôt")]},
    {"id": "eco", "name": "Section économie et gestion", "sub": "Bac Éco · Access et Pandas",
     "classes": [("baceco", "Bac Éco", "Bac", "Access & Pandas")], "soon": []},
]

def parcours_html():
    secs, panels = [], []
    for si, sec in enumerate(SECTIONS):
        keys = [k for k, *_ in sec["classes"]]
        on = si == 0
        secs.append(f'<button type="button" role="tab" class="st{" on" if on else ""}" data-sec="{sec["id"]}" aria-selected="{"true" if on else "false"}"><b>{esc(sec["name"])}</b><small>{esc(sec["sub"])}</small></button>')
        lvs = [{"2ème": 2, "3ème": 3, "Bac": 4}.get(short, i + 2) for i, (k, lab, short, hint) in enumerate(sec["classes"])]
        steps = []
        for i, (k, lab, short, hint) in enumerate(sec["classes"]):
            steps.append(f'<span class="ps lv{lvs[i]}">{esc(short)}<small>{esc(hint)}</small></span>')
        for lab, hint in sec["soon"]:
            steps.append(f'<span class="ps soon">{esc(lab)}<small>{esc(hint)}</small></span>')
        steps_html = "<i></i>".join(steps)
        last = keys[-1]
        tabs = "".join(f'<button type="button" role="tab" class="pt{" on" if k == last else ""}" data-k="{k}" aria-selected="{"true" if k == last else "false"}">{esc(lab)}</button>' for k, lab, *_ in sec["classes"])
        tabs += "".join(f'<span class="pt pt-soon">{esc(lab)} · bientôt</span>' for lab, _ in sec["soon"])
        chs = [ch for ch in CHAPS if any(k in ch.get("classes", []) for k in keys)]
        cards = "".join(f'<a class="pc" href="/chapitres/{ch["slug"]}/" data-cls="{" ".join(ch.get("classes", []))}"><span class="pc-n">{ch.get("disp", ch["num"]):02d}</span><span class="pc-b"><b>{esc(ch["name"])}</b><span class="pc-t"></span></span><span class="pc-go">→</span></a>' for ch in chs)
        panels.append(f'<div class="path-panel" data-sec="{sec["id"]}" data-track="{" ".join(keys)}" data-short="{"|".join(x[2] for x in sec["classes"])}" data-lv="{" ".join(map(str, lvs))}"><h2 class="sr-only">Chapitres d\'informatique – {esc(sec["name"].lower())} ({esc(sec["sub"])})</h2><div class="path-steps" aria-hidden="true">{steps_html}</div><p class="path-q">Choisis ta classe 👇</p><div class="path-tabs" role="tablist">{tabs}</div><p class="path-sum" aria-live="polite"></p><div class="path-grid">{cards}</div></div>')
    js = """<script>(function(){var r=document.getElementById("parcours");if(!r)return;
function cls(panel,b){var track=panel.dataset.track.split(" "),sh=panel.dataset.short.split("|"),lv=panel.dataset.lv.split(" "),k=b.dataset.k,idx=track.indexOf(k),n=0,nw=0;
panel.querySelectorAll(".pt[data-k]").forEach(function(x){var a=x===b;x.classList.toggle("on",a);x.setAttribute("aria-selected",a)});
panel.querySelectorAll(".pc").forEach(function(c){var cl=c.dataset.cls.split(" "),ok=cl.indexOf(k)>-1,t=c.querySelector(".pc-t");c.hidden=!ok;if(!ok)return;n++;var f=idx;for(var i=0;i<=idx;i++){if(cl.indexOf(track[i])>-1){f=i;break}}c.className="pc lv"+lv[f];if(f===idx){nw++;t.textContent="✨ Nouveau cette année";c.classList.add("new")}else{t.textContent="Révision · vu en "+sh[f]}});
panel.querySelector(".path-sum").innerHTML="<b>"+b.textContent+"</b> : "+n+" chapitres au programme, dont <b>"+nw+" nouveaux</b>."}
function sec(id){var ok=false;r.querySelectorAll(".st").forEach(function(x){var a=x.dataset.sec===id;if(a)ok=true;x.classList.toggle("on",a);x.setAttribute("aria-selected",a)});if(!ok)return;r.querySelectorAll(".path-panel").forEach(function(p){p.hidden=p.dataset.sec!==id})}
r.querySelectorAll(".st").forEach(function(b){b.addEventListener("click",function(){sec(b.dataset.sec);try{history.replaceState(null,"","#"+b.dataset.sec)}catch(e){}})});
r.querySelectorAll(".path-panel").forEach(function(p){p.querySelectorAll(".pt[data-k]").forEach(function(b){b.addEventListener("click",function(){cls(p,b)})});cls(p,p.querySelector(".pt.on"))});
sec(location.hash&&r.querySelector('.st[data-sec="'+location.hash.slice(1)+'"]')?location.hash.slice(1):r.querySelector(".st.on").dataset.sec);})();</script>"""
    return f'<div class="path" id="parcours"><div class="sec-tabs" role="tablist" aria-label="Section">{"".join(secs)}</div>{"".join(panels)}</div>{js}'

def trad_no(k):
    """Notions du traducteur pas encore étudiées dans cette classe (d'après ses cours ; Selon commence en 3ème pour les sciences)."""
    has = {ch["slug"] for ch in class_chaps(k)}
    need = [("tq", "repeter-tant-que"), ("rep", "repeter-tant-que"), ("idx", "tableaux"), ("sp", "sous-programmes"), ("mat", "matrices")]
    return ",".join((["selon"] if k == "2sc" else []) + [n for n, s in need if s not in has])
def trad_scope(k):
    """(ce que le traducteur couvre, limites) pour une classe. Les limites ne s'affichent que pour les classes concernées."""
    base = "les opérations, Lire et Écrire, " + ("Si" if k == "2sc" else "Si et Selon") + ", la boucle Pour"
    if k != "2sc": base += ", Répéter et Tant que, les tableaux" + (", les matrices" if k == "3info" else "") + ", les fonctions et procédures"
    lim = {"3info": "les enregistrements, les fichiers et la partie Qt (la fenêtre)", "bac": "la partie Qt (la fenêtre) : garde seulement tes modules"}.get(k, "")
    return base + ".", (lim + "." if lim else "")
def trad_scope_attr(k):
    ok, lim = trad_scope(k)
    return f'data-ok="{esc(ok)}" data-lim="{esc(lim)}"'
def trad_scope_html(k):
    ok, lim = trad_scope(k)
    return f'<p class="trx-s"><b>✅ Fait pour les chapitres de base :</b> {esc(ok)}' + (f'<br><b>⚠️ Pas encore :</b> {esc(lim)}' if lim else "") + "</p>"
def trad_block(c):
    """Traducteur Algorithme <-> Python sur la page d'une classe : le script (assets/trad.js) ne se charge qu'au clic."""
    if c["notif"] == "baceco": return ""
    return f"""<section id="traducteur" class="trs"><div class="wrap">
<div class="reveal"><span class="eyebrow">Nouveau · Gratuit</span><h2>Traducteur Algorithme ⇄ Python</h2><p class="sub">Écris ton algorithme, il devient un programme Python. Ou l'inverse. Tu vois la ligne où tu t'es trompé(e) et la règle utilisée, selon les conventions algorithmiques du ministère.</p></div>
<div class="trx" data-src="/assets/trad.js?v={_V("trad.js")}" data-no="{trad_no(c["notif"])}" data-cname="{esc(c["short"])}" {trad_scope_attr(c["notif"])}>
{trad_scope_html(c["notif"])}<div class="ch-codes"><figure class="ch-code"><figcaption>Algorithme</figcaption><pre><code>{_code(TRAD_EX[0])}</code></pre></figure><figure class="ch-code"><figcaption>Python</figcaption><pre><code>{_code(TRAD_EX[1])}</code></pre></figure></div>
<p class="trx-b"><button type="button" class="btn btn-main">⇄ Ouvrir le traducteur</button> <a href="/traducteur-algorithme-python/">Voir le tableau des conventions →</a></p>
</div></div></section>
<script>(function(){{var x=document.querySelector(".trx"),b=x.querySelector("button");b.addEventListener("click",function(){{b.disabled=true;b.textContent="Ouverture…";var s=document.createElement("script");s.src=x.dataset.src;s.onload=function(){{TRAD.mount(x)}};s.onerror=function(){{s.remove();b.disabled=false;b.textContent="Pas de connexion : réessaie"}};document.body.appendChild(s)}})}})()</script>"""
TRAD_EX = ("""Pour i de 1 à n Faire
  Si i mod 2 = 0 Alors
    Écrire(i)
  Fin Si
Fin Pour""", """for i in range(1, n + 1) :
    if i % 2 == 0 :
        print(i)""")
def trad_page():
    path = "traducteur-algorithme-python/"
    url = f"{BASE}/{path}"
    faq = [("Comment traduire un algorithme en Python ?", "Choisis ta classe, puis colle ton algorithme dans la première case : le programme Python apparaît à côté. Les décalages se font tout seuls. Le TDO se remplit tout seul sous ton algorithme, avec un TDOL pour chaque sous-programme : vérifie les types, par exemple « n : Entier », pour que Lire(n) devienne n = int(input()). Le bouton « Inverser » fait la traduction dans l'autre sens, de Python vers l'algorithme."),
           ("Quelles conventions algorithmiques sont utilisées ?", "Celles du ministère de l'Éducation tunisien pour le lycée : ← pour affecter, div et mod, Si … Fin Si, Pour … Fin Pour, Répéter … Jusqu'à. En Python, le traducteur n'utilise jamais break, comme le demandent ces conventions."),
           ("Pourquoi Python n'a pas de boucle Répéter ?", "Python a seulement for et while. Pour écrire Répéter … Jusqu'à condition, on fait le traitement une première fois, puis on le répète avec while not (condition). Exemple : lire n une fois, puis while not (n > 0) : relire n."),
           ("Est-ce que mon programme est envoyé quelque part ?", "Non. La traduction se fait dans ton téléphone ou ton ordinateur. Rien n'est envoyé ni enregistré."),
           ("Quels chapitres le traducteur couvre-t-il ?", "Les chapitres de base : les opérations, Lire et Écrire, Si, Selon, les boucles, les tableaux, les fonctions et les procédures. Un programme complet avec plusieurs modules se traduit aussi. Quand tu choisis ta classe, tu vois ce qui est couvert pour toi. Il vérifie l'écriture, pas l'idée : teste toujours ton programme avec des exemples.")]
    rows = [["x ← 5", "x = 5"], ["Écrire(\"n = \", n)", "print(\"n = \", n)"], ["Lire(n)   (n entier)", "n = int(input())"], ["Lire(x)   (x réel)", "x = float(input())"], ["Lire(ch)   (ch chaîne)", "ch = input()"],
            ["a div b", "a // b"], ["a mod b", "a % b"], ["a = b", "a == b"], ["a ≠ b", "a != b"], ["a ≤ b", "a <= b"], ["et, ou, non", "and, or, not"], ["Vrai, Faux", "True, False"],
            ["Si … Alors", "if … :"], ["Sinon Si … Alors", "elif … :"], ["Sinon", "else :"], ["Selon x", "match x :"], ["Pour i de 1 à n Faire", "for i in range(1, n + 1) :"], ["Pour i de n à 1 (Pas = -1) Faire", "for i in range(n, 0, -1) :"], ["Tant que … Faire", "while … :"],
            ["Répéter … Jusqu'à c", "traitement, puis while not (c) : traitement"], ["T : Tableau de 20 entiers", "T = array([int()] * 20)"], ["Fonction, Procédure", "def"], ["Retourner r", "return r"],
            ["Long(ch)", "len(ch)"], ["Pos(ch1, ch2)", "ch2.find(ch1)"], ["Sous_chaine(ch, d, f)", "ch[d:f]"], ["Effacer(ch, d, f)", "ch[:d] + ch[f:]"], ["Majus(ch)", "ch.upper()"], ["Convch(n)", "str(n)"], ["Valeur(ch)", "int(ch) ou float(ch)"], ["Estnum(ch)", "ch.isdecimal()"],
            ["Ord(c), Chr(n)", "ord(c), chr(n)"], ["Ent(x), Arrondi(x)", "int(x), round(x)"], ["Abs(x), RacineCarré(x)", "abs(x), sqrt(x)"], ["Aléa(a, b)", "randint(a, b)"]]
    tbl = _blocks([{"table": {"head": ["Algorithme", "Python"], "mono": [0, 1], "rows": rows}}])
    les = "".join(f'<a class="chip-link" href="/chapitres/{s}/">{esc(CHAP_BY_SLUG[s]["name"])} <span>→</span></a>' for s in ("operations-elementaires", "si-sinon", "boucle-pour", "repeter-tant-que", "tableaux", "sous-programmes") if s in CHAP_BY_SLUG)
    cls = "".join(f'<a class="chip-link" href="/{c["slug"]}/#livre">📘 {esc(c["short"])} <span>→</span></a>' for c in CLASSES if c["notif"] != "baceco")
    picks = "".join(f'<button type="button" data-k="{c["notif"]}" data-no="{trad_no(c["notif"])}" data-cname="{esc(c["short"])}" {trad_scope_attr(c["notif"])}>{esc(c["short"])}</button>' for c in CLASSES if c["notif"] != "baceco")
    title = "Traducteur algorithme Python en ligne, gratuit | Sahalha"
    desc = "Convertis ton algorithme en Python, ou ton programme Python en algorithme avec son TDO. Gratuit, erreurs expliquées, conventions du lycée tunisien."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": "Traducteur Algorithme ⇄ Python", "url": url, "description": desc, "inLanguage": "fr-TN", "applicationCategory": "EducationalApplication", "operatingSystem": "Tous", "browserRequirements": "JavaScript", "isAccessibleForFree": True,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "TND"}, "publisher": {"@type": "EducationalOrganization", "@id": BASE + "/#org", "name": "Sahalha Teshel", "url": BASE + "/"}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": "Traducteur algorithme Python", "item": url}]}, faq_ld(faq)]}
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap trp">
<div class="wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › Traducteur algorithme Python</nav>
<h1>Traducteur Algorithme ⇄ Python <small>gratuit, selon les conventions du lycée tunisien</small></h1>
<p class="ch-intro">Écris ton algorithme : il devient un programme Python. Ou l'inverse, avec le TDO. S'il y a une erreur, tu vois la ligne et comment la corriger. Il est fait pour les chapitres de base du programme.</p>
<div class="trx" data-go="1"><div class="trc"><h2>Choisis ta classe pour commencer</h2><p>Le traducteur s'adapte : il te montre les exemples et les cours de ta classe.</p><div class="trc-g">{picks}</div><p class="trc-e">Bac Économie et Gestion ? Ton programme, c'est Access et Pandas : <a href="/informatique-bac-economie-gestion/">va sur la page de ta classe →</a></p><noscript>Active JavaScript pour utiliser le traducteur. Le tableau des conventions est juste en dessous.</noscript></div></div>
<div class="trp-t"><h2>Le tableau de conversion Algorithme → Python</h2><p>Les principales conventions utilisées par le traducteur, à garder sous la main pour réviser.</p>{tbl}
<h2>Exemple : afficher les nombres pairs de 1 à n</h2>{_blocks([{"code": {"algo": TRAD_EX[0], "py": TRAD_EX[1]}}])}
<ul class="ch-list"><li>« Pour i de 1 à n » devient range(1, n + 1), car range s'arrête juste avant la dernière valeur.</li><li>« mod » devient %, et le = de la comparaison devient ==.</li><li>« Fin Si » et « Fin Pour » disparaissent : en Python, c'est le décalage vers la droite qui les remplace.</li></ul>
<h2>Revoir les cours</h2><p>Tous les cours <a href="/{ALGO_PATH}">d'algorithme et de programmation</a>, par section.</p><div class="chap-links">{les}</div>
<h2>S'entraîner avec les livres</h2><p>Chaque livre contient des séries d'exercices avec les corrections en algorithme et en Python. Choisis ta classe :</p><div class="chap-links">{cls}</div>
<section class="ch-faq faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions fréquentes</h2>{faq_block(faq)}</section></div>
</div></main>
{pick_sbar(tab=True)}"""
    return (head(title, desc, path, "traducteur algorithme python, convertisseur algorithme python, algorithme vers python, python vers algorithme, conventions algorithmiques python, convertir algorithme en python en ligne, tunisie", ld) + body + footer(True)).replace("</body>", f'<script src="/assets/trad.js?v={_V("trad.js")}" defer></script>\n</body>', 1)

BAC_AN = 2027  # session préparée : à changer chaque année en septembre
QT_PATH = "bac-pratique-python-qt-designer/"
QT_CLS = "bac"
def qt_try(ch):
    """Lien du cours Qt Designer vers le sujet blanc interactif du Bac Sciences."""
    return f'<p class="ch-try"><a href="/{QT_PATH}">✓ Entraîne-toi : un sujet pratique complet, corrigé tout de suite</a></p>' if ch["slug"] == "qt-designer-bac-pratique" else ""
def qt_block(c):
    """Lien vers le sujet blanc interactif (Qt Designer + Python) sur la page du Bac Sciences."""
    if c["notif"] != QT_CLS: return ""
    return f"""<section class="trs"><div class="wrap"><a class="hm-tr reveal" href="/{QT_PATH}"><i aria-hidden="true">✓</i><span><b>Bac pratique informatique {BAC_AN} : 2 sujets corrigés</b><small>Crée l'interface, écris le programme, puis touche ton bouton. Note sur 20, sans rien installer. Gratuit.</small></span><em>S'entraîner →</em></a></div></section>"""
def qt_page():
    """Sujet blanc interactif du Bac Sciences. Données : content/sujets-qt.json ; moteur : assets/qt.js + qt.css (chargés seulement ici) ; Python : assets/py.js (chargé quand l'élève commence)."""
    path = QT_PATH; url = f"{BASE}/{path}"
    data = json.load(open(os.path.join(OUT, "content", "sujets-qt.json"), encoding="utf-8"))
    c = next(c for c in CLASSES if c["notif"] == QT_CLS)
    pt = lambda x: f"{x:g}".replace(".", ",") + (" pts" if x >= 2 else " pt")
    tab = lambda h, rows: _blocks([{"table": {"head": h, "rows": rows}}])
    suj = ""
    for i, s in enumerate(data["sujets"]):
        N = {w["r"]: w["name"] for w in s["ui"]}
        fill = lambda x: re.sub(r"\{(\w+)\}", lambda m: N[m.group(1)], x)
        x = ""
        for q in s["q"]:
            h = tab(["Objet", "Object Name", "Text"], [[{"L": "Label", "E": "Line Edit", "B": "Push Button"}[w["t"]], w["name"], w["text"] or "(vide)"] for w in s["ui"]]) if q["k"] == "ui" else _blocks([{"pre": fill(q["py"]), "lang": "Python"}])
            if q.get("algo"): h = _blocks([{"pre": q["algo"], "lang": "Algorithme"}]) + h
            if q.get("figs"): h = tab(s["fields"] + ["Message affiché"], [[v or "(vide)" for v in f["v"]] + [f["m"]] for f in q["figs"]]) + (f'<p>{esc(q["note"])}</p>' if q.get("note") else "") + h
            x += f'<details class="ecp-c"><summary>{q["id"]}) ({pt(q["pts"])}) {esc(q["txt"])}</summary>{h}<ul class="ch-list">' + "".join(f"<li>{esc(w)}</li>" for w in q["why"]) + "</ul></details>"
        suj += f'<h2>Sujet {i + 1} corrigé : {esc(s["titre"])}</h2><p>{esc(s["intro"])} {esc(s["def"])}</p><p>{esc(s["ex"]["txt"])} {" ".join(map(str, s["ex"]["T"]))}. {esc(s["ex"]["fin"])}</p><p>Touche une question pour voir la correction.</p>{x}'
    faq = [("Comment s'entraîner au Bac pratique sans installer Qt Designer ni Python ?", "Sur cette page : tu ajoutes les objets dans la fenêtre, tu écris les modules, puis tu lances ton application et tu touches ton bouton. Tout se passe dans le navigateur, sur téléphone ou sur ordinateur. Avant l'épreuve, refais au moins un sujet avec le vrai Qt Designer et Thonny, pour connaître leurs menus."),
           ("Que contient l'épreuve pratique d'informatique du Bac Math, Sciences expérimentales et Technique ?", "Elle dure 1 heure et elle est notée sur 20, avec un coefficient de 0,5. Dans les sujets de 2025 et 2026, l'interface dans Qt Designer vaut 3 points et le programme Python vaut 17 points : les modules demandés, le module Play qui s'exécute au clic, et l'exploitation de l'annexe."),
           ("Quel barème est utilisé pour la note ?", "Chaque sujet suit la grille d'un sujet pratique de 2026. Dans les deux, l'interface vaut 3 points et l'annexe 1 point. Les trois premiers modules et le module Play valent 11,5 et 4,5 points dans le sujet 1, 10 et 6 points dans le sujet 2. À l'intérieur d'une question, l'outil donne une partie des points selon ce qui marche. C'est une note indicative : le jour du Bac, c'est le correcteur qui décide."),
           ("Mon programme est différent de la correction. Est-il accepté ?", "Oui, s'il donne les bons résultats. L'outil exécute ton module avec plusieurs valeurs et compare les résultats. Il ne compare pas ton texte avec la correction."),
           ("Où trouver la correction du Bac pratique informatique 2026 et des années d'avant ?", "Ici, tu as 2 sujets blancs gratuits sur le modèle de 2026, avec leur correction. Les vrais sujets corrigés sont dans le livre Sahalha du Bac scientifique : plus de 30 exercices de Bac de 2009 à 2026, dont 12 de Bac pratique en Python et Qt Designer."),
           ("Est-ce de vrais sujets du Bac ?", "Non. Ce sont des sujets originaux, écrits par Sahalha sur le modèle de l'épreuve pratique de 2026."),
           ("Est-ce que mes réponses sont envoyées quelque part ?", "Non. Ton programme s'exécute dans ton téléphone ou ton ordinateur. Tes réponses restent sur ton appareil, pour que tu puisses continuer plus tard.")]
    les = "".join(f'<a class="chip-link" href="/chapitres/{x}/">{esc(CHAP_BY_SLUG[x]["name"])} <span>→</span></a>' for x in QT_LES if x in CHAP_BY_SLUG)
    title = f"Bac pratique informatique {BAC_AN} : sujets Python, Qt corrigés"
    desc = "Bac pratique informatique Math, Sciences, Technique : 2 sujets blancs corrigés sur le modèle de 2026, Python et Qt Designer, à faire en ligne. Gratuit."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": ["WebApplication", "LearningResource"], "name": "Sujet blanc interactif du Bac pratique : Qt Designer et Python", "url": url, "description": desc, "inLanguage": "fr-TN", "applicationCategory": "EducationalApplication", "operatingSystem": "Tous", "browserRequirements": "JavaScript", "isAccessibleForFree": True,
         "educationalLevel": "4ème Mathématiques, Sciences expérimentales, Sciences techniques", "learningResourceType": "Exercices corrigés", "teaches": ["Qt Designer", "PyQt5", "Modules en Python", "Tableaux"], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "TND"}, "publisher": {"@type": "EducationalOrganization", "@id": BASE + "/#org", "name": "Sahalha Teshel", "url": BASE + "/"}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": c["short"], "item": f"{BASE}/{c['slug']}/"}, {"@type": "ListItem", "position": 3, "name": "Bac pratique Qt Designer et Python", "item": url}]}, faq_ld(faq)]}
    data["livre"] = "Livre " + (c.get("nav") or c["short"])
    dj = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap ecp">
<div class="wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/{c['slug']}/">{esc(c['short'])}</a> › Bac pratique</nav>
<h1>Bac pratique informatique {BAC_AN} <small>Python et Qt Designer : 2 sujets blancs corrigés, à faire en ligne</small></h1>
<p class="ch-intro">Pour le Bac Math, Sciences expérimentales et Technique. Crée l'interface, écris les modules, puis lance ton application : rien à installer. Tu vois la ligne fausse et pourquoi.</p>
<div class="eco" id="qtx" data-py="/assets/py.js?v={_V("py.js")}"><noscript>Active JavaScript pour répondre en ligne. Les sujets et leur correction sont juste en dessous.</noscript></div>
<script type="application/json" id="qt-data">{dj}</script>
<div class="ecp-t"><h2>Ce que tu travailles ici</h2><p>L'épreuve pratique dure 1 heure et elle est notée sur 20 : 3 points pour l'interface dans Qt Designer et 17 points pour le programme Python. Chaque sujet suit une grille de 2026 : créer l'interface, traduire un algorithme en Python, écrire deux fonctions, écrire le module Play, puis exploiter l'annexe.</p><ul class="ch-list"><li><b>Sujet 1, les nombres :</b> calculer les cases d'un tableau, compter des pics et former une chaîne.</li><li><b>Sujet 2, les lettres :</b> tirer des lettres différentes au hasard, chercher dans un tableau et crypter avec Ord et Chr.</li></ul><p>Entraîne-toi sur un sujet, puis passe l'examen sur l'autre : tu ne connais pas encore les réponses, comme le jour du Bac.</p>
{suj}
<h2>Revoir les cours</h2><div class="chap-links">{les}</div>
<section class="ch-faq faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions fréquentes</h2>{faq_block(faq)}</section></div>
</div></main>
{ch_sbar([c], True)}"""
    css = "".join(f'<link rel="stylesheet" href="/assets/{f}?v={_V(f)}">\n' for f in ("eco.css", "qt.css"))
    return (head(title, desc, path, "bac pratique informatique 2027, bac pratique informatique 2026, sujet bac pratique informatique corrigé, qt designer bac, exercice qt designer python corrigé, bac pratique python pyqt5, bac blanc informatique section scientifique, bac math informatique pratique, tunisie", ld) + body + footer(True)).replace("</head>", css + "</head>", 1).replace("</body>", f'<script src="/assets/qt.js?v={_V("qt.js")}" defer></script>\n</body>', 1)
QT_LES = ("qt-designer-bac-pratique", "sous-programmes", "tableaux", "sous-programmes-et-tableaux")
ECO_PATH = "sujet-blanc-bac-economie-gestion/"
def eco_try(ch):
    """Lien des cours du Bac Éco (requêtes Access, Pandas) vers le sujet blanc interactif."""
    if ch.get("classes") != ["baceco"] or ch["slug"] in ("bases-de-donnees-access", "exporter-access-csv-excel"): return ""
    return f'<p class="ch-try"><a href="/{ECO_PATH}">✓ Entraîne-toi : exercices {"Access" if "access" in ch["slug"] else "Pandas"} corrigés tout de suite</a></p>'
def eco_block(c):
    """Lien vers le sujet blanc interactif (Access + Pandas) sur la page du Bac Éco."""
    if c["notif"] != "baceco": return ""
    return f"""<section class="trs"><div class="wrap"><a class="hm-tr reveal" href="/{ECO_PATH}"><i aria-hidden="true">✓</i><span><b>Bac pratique informatique Éco {BAC_AN} : 2 sujets corrigés</b><small>L'épreuve pratique complète, notée sur 20. L'outil t'explique tes erreurs. Gratuit, sans compte.</small></span><em>S'entraîner →</em></a></div></section>"""
def eco_page():
    """Sujet blanc interactif du Bac Éco. Données : content/sujets-eco.json ; moteur : assets/eco.js + eco.css (chargés seulement ici)."""
    path = ECO_PATH; url = f"{BASE}/{path}"
    data = json.load(open(os.path.join(OUT, "content", "sujets-eco.json"), encoding="utf-8"))
    pt = lambda x: f"{x:g}".replace(".", ",") + (" pts" if x >= 2 else " pt")
    OPN = {"G": "Regroupement", "S": "Somme", "N": "Compte", "W": "Où", "M": "Moyenne"}; TRI = {"C": "Croissant", "D": "Décroissant"}
    def grille(q):
        cs = q["cols"]; maj = q.get("type") == "maj"
        L = [["Champ"] + [x["f"].split(".")[1] for x in cs], ["Table"] + [x["f"].split(".")[0] for x in cs]]
        if maj: L.append(["Mise à jour"] + [x.get("maj", "") for x in cs])
        else:
            if q.get("tot"): L.append(["Opération"] + [OPN[x["op"]] for x in cs])
            L += [["Tri"] + [TRI.get(x.get("tri"), "") for x in cs], ["Afficher"] + ["☐" if x.get("show") == 0 else "☑" for x in cs]]
        L.append(["Critères"] + [x.get("crit", "") for x in cs])
        return _blocks([{"table": {"head": [""] + [f"Colonne {i + 1}" for i in range(len(cs))], "rows": L}}])
    clean = lambda s: re.sub(r"\s+", " ", re.sub(r"[«»]", "", s)).strip()
    TYP = {"T": "Texte court", "N": "Numérique", "D": "Date/Heure"}
    tab = lambda h, rows: _blocks([{"table": {"head": h, "rows": rows}}])
    cor = lambda lb, q, x: f'<details class="ecp-c"><summary>{lb} ({pt(q["pts"])}) : {esc(q["txt"])}</summary>{x}</details>'
    suj = ""
    for i, s in enumerate(data["sujets"]):
        P = {q["id"]: q for q in s["pre"]}; D = "C:\\Bac2027\\123456"
        et = (cor("1)", P["base"], tab(["Réglage", "Réponse"], [["Nom du fichier", s["base"] + ".accdb"], ["Dossier", D]]))
              + cor("2) Tables", P["tab"], "".join(f'<p><b>{t["n"]}</b></p>' + tab(["Champ", "Type", "Taille", "Format", "Valide si"], [[f[0] + (" (clé primaire)" if f[0] in t["pk"] else ""), TYP[f[1]], f[2], f[3], f[5]] for f in t["champs"]]) for t in s["tables"]))
              + cor("2) Relations", P["rel"], '<ul class="ch-list">' + "".join(f"<li>{a}.{k} (1) → {b}.{k} (∞), avec l'intégrité référentielle.</li>" for a, b, k in s["rel"]) + "</ul>")
              + cor("3)", P["sai"], "".join(f'<p><b>{t["n"]}</b></p>' + tab([f[0] for f in t["champs"]], [[str(v).replace(".", ",") for v in r] for r in s["data"][t["n"]]]) for t in s["tables"])))
        ex = cor("5)", s["exp"], tab(["Réglage", "Réponse"], [["Objet à exporter", "Requête R1"], ["Nom du fichier", s["csv"]["nom"]], ["Séparateur de champs", "Point-virgule"], ["Noms des champs sur la première ligne", "Oui"], ["Symbole décimal", "Point"], ["Page de codes", "Unicode (UTF-8)"]]))
        fi = cor("1)", s["fic"], f'<p>Nouveau fichier, puis Enregistrer sous : « {s["pyn"]}.py » dans {D}.</p>')
        sch = "".join("<li><b>" + t["n"] + "</b> (" + ", ".join((f"<u>{f[0]}</u>" if f[0] in t["pk"] else f[0]) + ("#" if f[0] in t["fk"] else "") for f in t["champs"]) + f") : {esc(t['desc'])}.</li>" for t in s["tables"])
        rq = "".join(f'<details class="ecp-c"><summary>4) {q["id"]} ({pt(q["pts"])}) : {esc(q["txt"])}</summary>{grille(q)}<ul class="ch-list">' + "".join(f"<li>« {esc(clean(a))} » → {esc(b)}.</li>" for a, b in q["why"]) + "</ul></details>" for q in s["req"])
        pq = "".join(f'<details class="ecp-c"><summary>2) {q["id"]}) ({pt(q["pts"])}) {esc(q["txt"])}</summary>' + _blocks([{"pre": q["py"], "lang": "Python"}]) + f'<p>{esc(q["why"])}</p></details>' for q in s["pd"])
        suj += f'<h2>Sujet {i + 1} : {esc(s["titre"])}</h2><p>{esc(s["intro"])} Clé primaire soulignée, clé étrangère suivie de #.</p><ul class="ch-list">{sch}</ul><h3>Partie A : Access (13 points)</h3>{et}{rq}{ex}<h3>Partie B : Python et Pandas (7 points)</h3><p>Le fichier « {esc(s["csv"]["nom"])} » contient {esc(s["csv"]["src"])}. Touche une question pour voir la correction.</p>{fi}{pq}'
    faq = [("Comment s'entraîner aux requêtes Access sans installer Access ?", "Sur cette page : tu ajoutes les tables, tu remplis la grille (Champ, Tri, Afficher, Critères), puis tu touches Exécuter pour voir le résultat et Vérifier pour voir la case fausse. Tu peux aussi créer les tables, les relations et saisir les données. Ça marche sur téléphone. Avant l'épreuve, refais au moins un sujet dans le vrai Access, pour connaître ses menus."),
           ("Que contient l'épreuve pratique d'informatique du Bac Économie et Gestion ?", "Elle dure 1 heure et elle est notée sur 20, avec un coefficient de 0,5. La partie Access vaut 13 points : créer la base, les tables et les relations, saisir les données, créer les requêtes et exporter un résultat en CSV. La partie Python et Pandas vaut 7 points : créer le fichier, puis écrire les instructions."),
           ("Comment la note sur 20 est-elle calculée ?", "Avec le barème de 4 des 5 sujets pratiques de 2026 : Access 0,5 + 3 + 2,25 + 6 + 1,25 et Python 0,5 + 6,5. Le cinquième sujet partage autrement les 13 points d'Access. À l'intérieur d'une question, l'outil donne une partie des points selon ce qui est juste. C'est une note indicative : le jour du Bac, c'est le correcteur qui décide."),
           ("Où trouver la correction du Bac pratique informatique Éco 2026 et des années d'avant ?", "Ici, tu as 2 sujets blancs gratuits sur le modèle de 2026, avec leur correction. Les vrais sujets corrigés sont dans le livre Sahalha du Bac Éco : 7 sujets pratiques et 5 sujets théoriques complets, de 2022 à 2026."),
           ("Ces sujets sont-ils de vrais sujets du Bac ?", "Non. Ce sont des sujets originaux, écrits par Sahalha dans le style de l'épreuve pratique : les mêmes types de questions et les méthodes Pandas de l'annexe officielle."),
           ("Est-ce que mes réponses sont envoyées quelque part ?", "Non. La correction se fait dans ton téléphone ou ton ordinateur. Tes réponses restent sur ton appareil, pour que tu puisses continuer plus tard.")]
    les = "".join(f'<a class="chip-link" href="/chapitres/{x}/">{esc(CHAP_BY_SLUG[x]["name"])} <span>→</span></a>' for x in ("requetes-selection-access", "requetes-action-access", "pandas-premiers-pas", "manipuler-dataframe-pandas", "analyser-donnees-pandas") if x in CHAP_BY_SLUG)
    c = next(c for c in CLASSES if c["notif"] == "baceco")
    title = f"Bac pratique informatique Éco {BAC_AN} : Access et Pandas"
    desc = "Bac pratique informatique Économie et Gestion : 2 sujets blancs corrigés sur le modèle de 2026, exercices Access et Pandas à faire en ligne. Gratuit."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": ["WebApplication", "LearningResource"], "name": "Sujet blanc interactif Bac Économie et Gestion : Access et Pandas", "url": url, "description": desc, "inLanguage": "fr-TN", "applicationCategory": "EducationalApplication", "operatingSystem": "Tous", "browserRequirements": "JavaScript", "isAccessibleForFree": True,
         "educationalLevel": "4ème Économie et Gestion", "learningResourceType": "Exercices corrigés", "teaches": ["Tables et relations Access", "Requêtes Access", "Pandas"], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "TND"}, "publisher": {"@type": "EducationalOrganization", "@id": BASE + "/#org", "name": "Sahalha Teshel", "url": BASE + "/"}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": c["short"], "item": f"{BASE}/{c['slug']}/"}, {"@type": "ListItem", "position": 3, "name": "Sujet blanc Access et Pandas", "item": url}]}, faq_ld(faq)]}
    dj = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap ecp">
<div class="wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/{c['slug']}/">{esc(c['short'])}</a> › Bac pratique</nav>
<h1>Bac pratique informatique Éco {BAC_AN} <small>exercices Access et Pandas : 2 sujets blancs corrigés, à faire en ligne</small></h1>
<p class="ch-intro">L'épreuve pratique complète, sur 20 : crée la base, remplis les requêtes comme dans Access, puis passe à Pandas. Vérifie quand tu veux : tu vois la case fausse et pourquoi.</p>
<div class="eco" id="eco"><noscript>Active JavaScript pour répondre en ligne. Les deux sujets et leurs corrections sont juste en dessous.</noscript></div>
<script type="application/json" id="eco-data">{dj}</script>
<div class="ecp-t"><h2>Ce que tu travailles ici</h2><p>L'épreuve pratique dure 1 heure et elle est notée sur 20 : 13 points pour Access et 7 points pour Pandas. Chaque sujet suit la même grille : créer la base, les tables et les relations, saisir les données, écrire les requêtes, régler l'export en CSV, puis Python et Pandas. Pour aller plus vite, une partie des données est déjà saisie, et aucun vrai fichier n'est créé.</p>
{suj}
<h2>Revoir les cours</h2><div class="chap-links">{les}</div>
<section class="ch-faq faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions fréquentes</h2>{faq_block(faq)}</section></div>
</div></main>
{ch_sbar([c], True)}"""
    return (head(title, desc, path, "bac pratique informatique éco 2027, bac pratique économie gestion 2026, exercice requête access bac éco, exercices access corrigés, exercices pandas bac éco, bac blanc informatique économie gestion, sujet bac pratique informatique économie gestion, grille requête access en ligne, tunisie", ld) + body + footer()).replace("</head>", f'<link rel="stylesheet" href="/assets/eco.css?v={_V("eco.css")}">\n</head>', 1).replace("</body>", f'<script src="/assets/eco.js?v={_V("eco.js")}" defer></script>\n</body>', 1)

ALGO_PATH = "algorithme-programmation-tunisie/"
ALGO_1 = {"operations-elementaires": "Lire, écrire, affecter et calculer avec div et mod.", "si-sinon": "Choisir un traitement selon une condition.",
          "boucle-pour": "Répéter un traitement un nombre de fois connu.", "tableaux": "Ranger plusieurs valeurs sous un seul nom.",
          "repeter-tant-que": "Répéter quand le nombre de tours n'est pas connu.", "sous-programmes": "Découper un problème en fonctions et procédures.",
          "sous-programmes-et-tableaux": "Remplir, afficher, chercher le maximum avec des modules.", "algorithmes-arithmetiques": "Nombre premier, PGCD, PPCM, factorielle.",
          "algorithmes-de-recherche": "Trouver une valeur dans un tableau : séquentielle et dichotomique.", "tri-a-bulles": "Comparer deux cases voisines et les permuter.",
          "tri-par-selection": "Placer le plus petit élément en tête, puis recommencer.", "tri-par-insertion": "Décaler chaque élément jusqu'à sa place.",
          "qt-designer-bac-pratique": "Dessiner une fenêtre et la relier à un programme Python.", "matrices": "Ranger des valeurs en lignes et en colonnes.",
          "conversions-de-bases": "Passer de la base 10 à la base 2, 8 ou 16, et revenir.", "enregistrements": "Regrouper des champs de types différents.",
          "algorithmes-recurrents": "Calculer un terme à partir des précédents, comme Fibonacci.", "approximation-optimisation": "Calculer une valeur approchée de π, e ou √2.",
          "fichiers": "Garder les données après la fin du programme."}
def algo_page():
    """Algorithme et programmation : une page, deux parties (section scientifique / section informatique). Pas de Bac Éco ici."""
    path = ALGO_PATH; url = f"{BASE}/{path}"; cmap = {c["notif"]: c for c in CLASSES}
    lab = lambda k: {"bac": "Bac Sc"}.get(k, cmap[k].get("nav") or cmap[k]["short"])
    prevs = {"3sc": ["2sc"], "bac": ["2sc", "3sc"], "3info": ["2info"]}
    secs = [
        ("scientifique", "Section scientifique", "Math · Sciences exp · Technique", ["2sc", "3sc", "bac"],
         "Tu commences par les bases en 2ème. En 3ème, tu passes aux tableaux et aux sous-programmes. Au Bac, tu ajoutes les tris et l'épreuve pratique avec Qt Designer.",
         "Exemple : combien d'élèves ont la moyenne ?", "La fonction nb_admis compte les moyennes supérieures ou égales à 10 dans un tableau T de n réels. C'est un exercice du niveau 3ème.",
         {"algo": "Fonction nb_admis (T : Tab ; n : entier) : entier\nDébut\n  nb ← 0\n  Pour i de 0 à n - 1 Faire\n    Si T[i] ≥ 10 Alors\n      nb ← nb + 1\n    Fin Si\n  Fin Pour\n  Retourner nb\nFin",
          "py": "def nb_admis (T, n) :\n    nb = 0\n    for i in range(n) :\n        if T[i] >= 10 :\n            nb = nb + 1\n    return nb"},
         [["Tab (type)", "tableau de 40 réels"], ["nb, i", "entier"]], "Pour T = 12, 8.5, 15, 9, 10 et n = 5, la fonction retourne 3 : les moyennes 12, 15 et 10.",
         f'<a class="btn btn-main btn-sm" href="/{QT_PATH}">⏱ Sujets blancs du Bac pratique</a>'),
        ("informatique", "Section informatique", "Sciences de l'informatique", ["2info", "3info"],
         "Tu vois les tableaux et les sous-programmes dès la 2ème. En 3ème, tu vas plus loin : tris, matrices, enregistrements, fichiers et interfaces avec Qt Designer.",
         "Exemple : la somme de la diagonale d'une matrice", "La fonction somme_diag calcule la somme des éléments de la diagonale principale d'une matrice carrée M de n lignes et n colonnes. C'est un exercice du niveau 3ème.",
         {"algo": "Fonction somme_diag (n : entier ; M : Mat) : entier\nDébut\n  s ← 0\n  Pour i de 0 à n - 1 Faire\n    s ← s + M[i, i]\n  Fin Pour\n  Retourner s\nFin",
          "py": "def somme_diag (n, M) :\n    s = 0\n    for i in range(n) :\n        s = s + M[i][i]\n    return s"},
         [["Mat (type)", "tableau de 10 lignes * 10 colonnes d'entiers"], ["s, i", "entier"]], "Pour n = 3 et les lignes 3 5 1, puis 2 4 6, puis 7 0 8, la fonction retourne 3 + 4 + 8 = 15.", ""),
    ]
    slugs, parts = [], []
    for sid, name, sub, ks, lead, exh, exp, code, tdo, res, more in secs:
        blocks = ""
        for k in ks:
            c = cmap[k]; seen = {ch["slug"] for p in prevs.get(k, []) for ch in class_chaps(p)}; chs = class_chaps(k)
            new = [ch for ch in chs if ch["slug"] not in seen]; old = [ch for ch in chs if ch["slug"] in seen]
            slugs += [ch["slug"] for ch in chs if ch["slug"] not in slugs]
            cards = "".join(f'<a class="pc" href="/chapitres/{ch["slug"]}/"><span class="pc-n">{i:02d}</span><span class="pc-b"><b>{esc(ch["name"])}</b><span class="pc-t">{esc(ALGO_1[ch["slug"]])}</span></span><span class="pc-go">→</span></a>' for i, ch in enumerate(new, 1))
            rev = f'<p class="ap-rev">🔁 Tu révises aussi les {len(old)} cours {"de la 2ème" if k != "bac" else "des années précédentes"}.</p>' if old else ""
            blocks += (f'<section class="ap-c" id="c-{k}"><h3>{esc(c["short"])}</h3><div class="path-grid">{cards}</div>{rev}'
                       f'<p class="ap-l"><a href="/{c["slug"]}/#fiches">📄 Résumés PDF gratuits</a><a href="{voir(k)}">📘 Le livre {esc(lab(k))}</a></p></section>')
        chips = "".join(f'<button type="button" class="pt" data-k="{k}" aria-pressed="false">{esc(lab(k))}</button>' for k in ks)
        ex = _blocks([{"code": code}, {"table": {"caption": "Les objets à déclarer", "head": ["Objet / Type", "Type / Nature"], "rows": tdo}}])
        parts.append(f'''<section class="ap-s" id="{sid}" data-s="{sid}"><h2>{name} <small>{sub}</small></h2><p>{esc(lead)}</p>
<p class="path-q ap-q">Ta classe 👇</p><div class="path-tabs ap-k" role="group" aria-label="Ta classe">{chips}</div>
{blocks}
<h3>{esc(exh)}</h3><p>{esc(exp)}</p>{ex}<p class="ch-note">{esc(res)}</p>
<p class="ap-go"><a class="btn btn-light btn-sm" href="/traducteur-algorithme-python/">⇄ Traduire mon algorithme en Python</a>{more}</p></section>''')
    n = len(slugs); by = {ch["slug"]: ch for ch in CHAPS}
    faq = [
        ("Quelle est la différence entre un algorithme et un programme ?", "Un algorithme est la suite des étapes qui résolvent un problème, écrite avec des mots comme Lire, Si ou Pour. Un programme est la traduction de cet algorithme dans un langage que l'ordinateur exécute. Au lycée, ce langage est Python."),
        ("Est-ce que les deux sections étudient la même chose ?", "Les bases sont les mêmes : opérations, Si … Sinon, boucles, tableaux et sous-programmes. La section informatique voit les tableaux et les sous-programmes un an plus tôt, dès la 2ème, puis elle ajoute les matrices, les enregistrements et les fichiers en 3ème."),
        ("Je débute : par quel cours commencer ?", "Par les opérations élémentaires, puis Si … Sinon et la boucle Pour. Ce sont les trois premiers cours de la 2ème, dans les deux sections. Tous les autres cours s'appuient dessus."),
        ("Où trouver des exercices corrigés d'algorithme gratuits ?", "Chaque cours de cette page se termine par un exercice corrigé, en algorithme et en Python. Pour le Bac pratique scientifique, tu as aussi des sujets blancs à faire en ligne, avec la correction."),
        ("Je suis en Bac Sciences de l'informatique : ces cours sont pour moi ?", "Oui, pour réviser les cours de 2ème et de 3ème Info. Le Bac Sciences de l'informatique n'a pas encore sa page sur Sahalha."),
    ]
    title = "Algorithme et programmation en Tunisie : cours et exercices"
    desc = f"Algorithme et programmation au lycée en Tunisie : {n} cours gratuits avec exercices corrigés et Python, section scientifique et section informatique."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Algorithme et programmation au lycée en Tunisie", "url": url, "inLanguage": "fr-TN", "description": desc, "isPartOf": {"@type": "WebSite", "name": "Sahalha Teshel", "url": BASE + "/"},
         "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i, "name": by[x]["name"], "url": f"{BASE}/chapitres/{x}/"} for i, x in enumerate(slugs, 1)]}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": "Algorithme et programmation", "item": url}]}, faq_ld(faq)]}
    pick = "".join(f'<a class="ap-p" href="#{x[0]}" data-s="{x[0]}"><b>{x[1]}</b><small>{" · ".join(esc(lab(k)) for k in x[3])}</small></a>' for x in secs)
    cmp_ = _blocks([{"table": {"head": ["", "Section scientifique", "Section informatique"], "rows": [
        ["2ème", "Opérations, Si … Sinon, boucle Pour", "Les mêmes bases, puis tableaux, Répéter / Tant que et sous-programmes"],
        ["3ème", "Tableaux, Répéter / Tant que, sous-programmes, arithmétique, recherches", "Arithmétique, recherches, tris, matrices, enregistrements, fichiers, Qt Designer"],
        ["Bac", "Tris et Bac pratique avec Qt Designer", "Pas encore sur Sahalha"]]}}])
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap"><style>.ap-pk{{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 0 26px}}.ap-p{{display:block;padding:16px;border:2px solid var(--line);border-radius:16px;background:#fff;color:inherit;text-decoration:none;text-align:center}}.ap-p b{{display:block;font-size:17px;line-height:1.3}}.ap-p small{{display:block;margin-top:4px;font-size:14px;color:var(--muted)}}.ap-p.on{{border-color:var(--orange);background:#fff1e8}}.ap-s,.ap-c{{scroll-margin-top:84px}}.ap-s{{padding:0}}.ap-s>h2 small{{display:block;font-size:15px;font-weight:600;color:var(--muted)}}.ap-c{{margin:22px 0 0;padding:0}}.ap-q{{margin:14px 0 8px}}.ap-rev{{margin:10px 0 0;font-size:15px}}.ap-l,.ap-go{{display:flex;flex-wrap:wrap;gap:8px 20px;margin:10px 0 0}}.ap-l a{{display:inline-block;padding:8px 0;color:#a3401a;font-weight:700;font-size:15px}}.ap-go{{gap:10px;margin:14px 0 30px}}.ap-s .path-grid{{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}}</style>
<div class="wrap ch-wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Algorithme et programmation</span></nav>
<h1>Algorithme et programmation en Tunisie <small>{n} cours gratuits avec exercice corrigé, de la 2ème au Bac</small></h1>
<p class="ch-intro">Tu apprends à résoudre un problème étape par étape, puis à le programmer en Python, avec les conventions du lycée tunisien. Choisis ta section : tu vois seulement tes cours, dans l'ordre.</p>
<div class="ap-pk">{pick}</div>
{"".join(parts)}
<h2>C'est quoi un algorithme ?</h2>
<p>Un algorithme est une suite d'étapes qui résout un problème. Au lycée, tu l'écris d'abord sur papier, puis tu le traduis en Python pour l'exécuter. Voici le même exemple des deux côtés : il lit une moyenne et affiche le résultat.</p>
{_blocks([{"code": {"algo": 'Algorithme Resultat\nDébut\n  Écrire("Ta moyenne : ")\n  Lire(moy)\n  Si moy ≥ 10 Alors\n    Écrire("Admis")\n  Sinon\n    Écrire("Non admis")\n  Fin Si\nFin', "py": 'moy = float(input("Ta moyenne : "))\nif moy >= 10 :\n    print("Admis")\nelse :\n    print("Non admis")'}}, {"table": {"caption": "TDO (tableau de déclaration des objets)", "head": ["Objet", "Type / Nature"], "rows": [["moy", "réel"]]}}])}
<p class="ch-note">Si tu tapes 12.5, le programme affiche Admis. Si tu tapes 8, il affiche Non admis.</p>
<h2>Quelle différence entre les deux sections ?</h2>{cmp_}
<p>Tu es en Bac Économie et Gestion ? Ton programme, c'est Access et Pandas : <a href="/informatique-bac-economie-gestion/">va sur la page de ta classe</a>.</p>
<section class="ch-faq faq" aria-labelledby="faq-h"><h2 id="faq-h">Questions fréquentes</h2>{faq_block(faq)}</section>
</div></main>
{pick_sbar()}
<script>(function(){{var P=document.querySelectorAll(".ap-p"),S=document.querySelectorAll(".ap-s"),K=document.querySelectorAll(".ap-k .pt"),G={{}};K.forEach(function(b){{G[b.dataset.k]=b.closest(".ap-s").id}});
function sec(s){{P.forEach(function(a){{var o=a.dataset.s===s;a.classList.toggle("on",o);a.setAttribute("aria-current",o)}});S.forEach(function(x){{x.hidden=x.id!==s}})}}
function cls(k){{sec(G[k]);K.forEach(function(b){{var o=b.dataset.k===k;b.classList.toggle("on",o);b.setAttribute("aria-pressed",o)}});shBar(k)}}
function none(){{K.forEach(function(b){{b.classList.remove("on");b.setAttribute("aria-pressed",false)}});shBar("")}}
P.forEach(function(a){{a.addEventListener("click",function(e){{e.preventDefault();var on=document.querySelector(".ap-k .pt.on");sec(a.dataset.s);if(on&&G[on.dataset.k]!==a.dataset.s)none();try{{history.replaceState(null,"","#"+a.dataset.s)}}catch(x){{}}}})}});
K.forEach(function(b){{b.addEventListener("click",function(){{cls(b.dataset.k);try{{localStorage.setItem("sh-fcls",b.dataset.k);history.replaceState(null,"","#c-"+b.dataset.k)}}catch(x){{}}document.getElementById("c-"+b.dataset.k).scrollIntoView({{behavior:"smooth",block:"start"}})}})}});
var h=location.hash.slice(1),c=h.replace(/^c-/,""),m="";try{{m=localStorage.getItem("sh-fcls")||""}}catch(e){{}}
if(G[c]){{cls(c);var t=document.getElementById("c-"+c);setTimeout(function(){{t.scrollIntoView()}},60)}}else if(h==="scientifique"||h==="informatique"){{if(G[m]===h)cls(m);else sec(h)}}else if(G[m])cls(m);else sec("scientifique")}})()</script>"""
    return head(title, desc, path, "algorithme et programmation, algorithme programmation tunisie, algorithmique et programmation, cours algorithme tunisie, exercices algorithme corrigés, python lycée tunisie, section scientifique, section informatique", ld) + body + footer(True)

def guide_page():
    """Page pilier « Informatique au lycée en Tunisie » : qui on est, ce qu'on offre (gratuit / livres), le programme classe par classe."""
    path = "informatique-lycee-tunisie/"
    url = f"{BASE}/{path}"
    cmap = {c["notif"]: c for c in CLASSES}
    o = _S.get("offre") or {}
    # Classe d'avant dans la même section : ce qui est déjà vu = révision
    track = {}
    for sec in SECTIONS:
        ks = [k for k, *_ in sec["classes"]]
        for i, k in enumerate(ks): track[k] = ks[:i]
    base2 = {"3sc": ["2sc"], "bac": ["2sc", "3sc"], "3info": ["2info"]}
    tool = {"2sc": "Algorithme + Python", "2info": "Algorithme + Python", "3sc": "Algorithme + Python",
            "3info": "Algorithme + Python + Qt Designer", "bac": "Algorithme + Python + Qt Designer", "baceco": "Access + Python (Pandas)"}
    focus = {"2sc": "les bases : opérations, Si, boucle Pour", "2info": "les bases, les boucles, les tableaux et les sous-programmes",
             "3sc": "boucles Répéter / Tant que, tableaux, sous-programmes", "3info": "matrices, tris, enregistrements, fichiers, Qt",
             "bac": "tris, recherches, arithmétique, Bac pratique Qt", "baceco": "bases de données Access, requêtes, Pandas"}
    groups = [("Section scientifique", "Math · Sciences exp · Technique", ["2sc", "3sc", "bac"]),
              ("Section informatique", "Sciences de l'informatique", ["2info", "3info"]),
              ("Section économie et gestion", "Bac Éco", ["baceco"])]
    lab = lambda k: {"bac": "Bac Sc", "baceco": "Bac Éco"}.get(k, cmap[k].get("nav") or cmap[k]["short"])
    n_chap, n_fiche = len(CHAPS), len(FICHES)
    def price_from(k):
        F = FORMULES.get(k)
        return min((v[1] for o, v in F["opts"].items() if not o.split("|")[-1].startswith("pdf")), default=None) if F else None  # prix « à partir de » : formules imprimées seulement (pas de PDF seul)

    # 1) Sélecteur de classe (héros) et onglets
    pick = "".join(f'<div class="gp-grp"><span>{esc(g)}</span><div>' + "".join(
        f'<a class="gp-pick" href="#c-{k}" data-k="{k}"><b>{esc(lab(k))}</b><small>{esc(focus[k].split(",")[0])}</small></a>' for k in ks) + '</div></div>'
        for g, _, ks in groups)
    tabs = "".join(f'<button type="button" role="tab" class="gp-tab" data-k="{k}" aria-controls="c-{k}" aria-selected="false">{esc(lab(k))}</button>'
                   for _, _, ks in groups for k in ks)

    # 2) Un panneau par classe : le programme (liens vers les cours) + le livre
    panels = []
    for _, sub, ks in groups:
        for k in ks:
            c = cmap[k]; chs = class_chaps(k); prev = base2.get(k, [])
            seen = {ch["slug"] for p in prev for ch in class_chaps(p)}
            new = [ch for ch in chs if ch["slug"] not in seen]; old = [ch for ch in chs if ch["slug"] in seen]
            li = lambda lst, tag: "".join(f'<li><a href="/chapitres/{ch["slug"]}/">{esc(ch["name"])}</a>{tag}</li>' for ch in lst)
            prog = (f'<ol class="gp-ch">{li(new, "")}</ol>' +
                    (f'<p class="gp-rev">+ révision de {len(old)} cours vus avant : ' + ", ".join(f'<a href="/chapitres/{ch["slug"]}/">{esc(ch["name"])}</a>' for ch in old) + '</p>' if old else ""))
            pf = price_from(k)
            pts = "".join(f"<li>{esc(x)}</li>" for x in c["bookpts"][:3])
            cover = c["cover"].replace(".webp", "-600.webp")
            panels.append(f'''<div class="gp-panel" id="c-{k}" role="tabpanel" data-k="{k}">
<div class="gp-prog"><h3>Informatique {esc(c["short"])} <small>{esc(sub)}</small></h3>
<p class="gp-meta"><span>🧩 {esc(tool[k])}</span><span>📚 {len(chs)} cours en ligne</span><span>📄 {len(fiches_for(k))} fiches PDF</span></p>
<p class="gp-lead">{esc(c["lead"])}</p>
<p class="gp-l">{"Les nouveautés de l'année" if old else "Le programme de l'année"}</p>{prog}
<div class="gp-btns"><a class="btn btn-main btn-sm" href="/{c["slug"]}/#parcours">▶ Commencer les cours</a><a class="btn btn-sm btn-fiches" href="/{c["slug"]}/#fiches">📄 Résumés PDF gratuits</a></div></div>
<div class="gp-book"><img src="{cover}" alt="Livre Sahalha {esc(c["short"])} – algorithme et programmation" width="900" height="1200" loading="lazy" decoding="async">
<div><span class="gp-tag">📘 Le livre {esc(lab(k))}</span><ul class="checks">{pts}</ul>
{f'<p class="gp-price">à partir de <b>{dt(pf)}</b></p>' if pf else ""}<p class="gp-liv">🚚 Livraison gratuite · 💵 Paiement à la livraison</p>
<a class="btn btn-dark btn-sm" href="/offre/#{k}">Voir le livre et les prix →</a>{f'<a class="gp-feuil" href="/{c["slug"]}/#apercu">📖 Feuilleter des pages</a>' if c.get("apercu") else ""}</div></div>
</div>''')

    # 3) Tableau récapitulatif (aussi pour les extraits Google)
    rows = "".join(f'<tr><th scope="row"><a href="/{cmap[k]["slug"]}/">{esc(cmap[k]["short"])}</a></th><td>{esc(focus[k])}</td><td>{esc(tool[k])}</td></tr>' for _, _, ks in groups for k in ks)

    faq = [
        ("Qu'est-ce qu'on étudie en informatique au lycée en Tunisie ?", "De la 2ème au Bac, on apprend l'algorithmique et la programmation : écrire un algorithme pour résoudre un problème, puis le traduire en Python. En 3ème Info et au Bac scientifique, on ajoute les interfaces graphiques avec Qt Designer. En Bac Économie et Gestion, on travaille sur les bases de données avec Access, puis on analyse des données avec Python et Pandas."),
        ("Quel langage de programmation au lycée en Tunisie ?", "Python, dans toutes les sections. Chaque notion est d'abord écrite en algorithme, puis en Python. Au Bac pratique (section scientifique), on utilise Python avec Qt Designer."),
        ("En quelle classe commence l'algorithme ?", "En 2ème année secondaire (Sciences et Informatique) : opérations élémentaires, structures conditionnelles (Si / Sinon) et boucle Pour. La 3ème ajoute les boucles Répéter / Tant que, les tableaux et les sous-programmes, et le Bac les tris et les recherches."),
        ("Où trouver des cours et des exercices corrigés d'informatique gratuits ?", f"Sur Sahalha : {n_chap} cours en ligne gratuits, chacun avec un exemple déroulé et un exercice corrigé, et {n_fiche} fiches PDF de révision à télécharger. Choisis ta classe sur cette page pour voir ses cours."),
        ("Que contiennent les livres Sahalha ?", "Pour chaque classe : le résumé du cours, des séries d'exercices progressives avec toutes leurs corrections en algorithme et en Python, et selon la classe des devoirs ou des sujets Bac corrigés. Le livre est imprimé en couleur et livré gratuitement, avec le PDF inclus."),
        ("Comment réviser l'informatique pour les devoirs et le Bac ?", "Comprendre le principe de chaque notion, savoir écrire l'algorithme et son équivalent Python côte à côte, faire des exécutions à la main (tableaux de déroulement), puis s'entraîner sur des exercices corrigés, du plus simple aux sujets Bac."),
    ]
    faq_html = "".join(f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq)
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": "Informatique au lycée en Tunisie", "url": url, "inLanguage": "fr-TN",
         "description": "Cours gratuits, fiches PDF et livres d'informatique pour le lycée en Tunisie, de la 2ème au Bac : algorithme, Python, Access et Pandas.",
         "isPartOf": {"@type": "WebSite", "name": "Sahalha Teshel", "url": BASE + "/"},
         "publisher": {"@type": "EducationalOrganization", "name": "Sahalha Teshel", "url": BASE + "/"},
         "mainEntity": {"@type": "ItemList", "itemListElement": [
             {"@type": "ListItem", "position": i, "name": f"Informatique {cmap[k]['short']}", "url": f"{BASE}/{cmap[k]['slug']}/"}
             for i, k in enumerate([k for _, _, ks in groups for k in ks], 1)]}},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": "Informatique au lycée", "item": url}]},
        faq_ld(faq)]}
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="gp">
<section class="hero gp-hero"><div class="hero-blob b1"></div><div class="hero-blob b2"></div>
<div class="wrap">
<div class="crumbs"><a href="/">Accueil</a> › Informatique au lycée</div>
<h1>Informatique au lycée en Tunisie : <em>cours, exercices et livres</em></h1>
<p class="lead">De la 2ème au Bac : algorithme et Python, Access et Pandas en Bac Éco, expliqués en tunisien. Des cours gratuits pour comprendre, des livres corrigés pour t'entraîner.</p>
<span class="ar" lang="ar" dir="rtl">اختار القسم متاعك وابدا 👇</span>
<div class="gp-picker">{pick}</div>
<p class="gp-facts"><span>📚 {n_chap} cours gratuits</span><span>📄 {n_fiche} fiches PDF</span><span>📘 6 livres corrigés</span><span>✅ Programme officiel tunisien</span></p>
</div></section>

<section class="gp-offer"><div class="wrap">
<div class="center"><span class="eyebrow">Ce que Sahalha t'offre</span><h2>Tout pour réussir l'informatique au lycée</h2><p class="sub">Sahalha (<span lang="ar" dir="rtl">تسهال مع أكرم</span>), c'est Akram Taktak : l'informatique du lycée tunisien expliquée simplement, de la 2ème au Bac.</p></div>
<div class="gp-tiles">
<a class="gp-tile" href="/chapitres/"><span class="gp-badge free">Gratuit</span><i>📚</i><b>Cours en ligne</b><p>{n_chap} chapitres : explications, animations, algorithme + Python côte à côte et un exercice corrigé.</p><span class="gp-go">Voir les cours →</span></a>
<a class="gp-tile" href="#classes"><span class="gp-badge free">Gratuit</span><i>📄</i><b>Résumés PDF</b><p>L'essentiel de chaque cours sur 2 à 4 pages, avec les points « À retenir », à télécharger.</p><span class="gp-go">Choisir ma classe →</span></a>
<a class="gp-tile" href="{YT}" target="_blank" rel="noopener"><span class="gp-badge free">Gratuit</span><i>🎥</i><b>Vidéos et lives</b><p>Les notions du programme et les pièges du Bac en vidéo, en tunisien, sur YouTube.</p><span class="gp-go">La chaîne YouTube →</span></a>
<a class="gp-tile hot" href="/offre/"><span class="gp-badge">Livre</span><i>📘</i><b>Livres corrigés</b><p>Toutes les séries d'exercices et leurs corrections, des devoirs et des sujets Bac corrigés, pour ta classe.</p><span class="gp-go">Voir les livres →</span></a>
</div></div></section>

<section id="classes" class="gp-cls"><div class="wrap">
<div class="center"><span class="eyebrow">Ta classe, ton programme</span><h2>Le programme d'informatique classe par classe</h2><p class="sub">Choisis ta classe : tu vois ce que tu étudies cette année, avec un lien vers le cours gratuit de chaque chapitre, et le livre qui va avec.</p></div>
<div class="gp-tabs" role="tablist" aria-label="Classe">{tabs}</div>
<div class="gp-panels">{"".join(panels)}</div>
</div></section>

<section class="gp-how"><div class="wrap">
<div class="center"><span class="eyebrow">Comment ça marche</span><h2>3 étapes pour progresser</h2></div>
<ol class="gp-steps"><li><b>Comprends le cours</b><p>Lis le cours en ligne de ton chapitre et regarde la vidéo : le principe, l'algorithme et le Python.</p></li><li><b>Vérifie que tu as compris</b><p>Fais l'exercice corrigé du chapitre, puis révise avec la fiche PDF gratuite.</p></li><li><b>Entraîne-toi pour les devoirs</b><p>Avec le livre de ta classe : séries progressives, corrections pas à pas, devoirs et sujets Bac.</p></li></ol>
</div></section>

<section class="gp-sum"><div class="wrap">
<h2>L'informatique au lycée en un coup d'œil</h2>
<div class="gp-table"><table><thead><tr><th scope="col">Classe</th><th scope="col">Ce qu'on étudie</th><th scope="col">Outils</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="gp-note">Bac scientifique = 4ème Mathématiques, Sciences expérimentales et Sciences techniques. Bac Éco = 4ème Économie et Gestion. Le Bac Sciences de l'informatique aura bientôt sa page.</p>
<h2>Comment bien réviser l'informatique</h2>
<p>Pour les sections scientifique et informatique, tous les cours sont sur la page <a href="/{ALGO_PATH}">Algorithme et programmation en Tunisie</a>.</p>
<ul class="checks"><li>Comprendre le principe de chaque notion avant d'écrire le code.</li><li>Écrire l'algorithme et son équivalent Python côte à côte (en Bac Éco : la requête Access et le script Pandas).</li><li>Faire des exécutions à la main (tableaux de déroulement) : c'est demandé dans les devoirs.</li><li>S'entraîner sur des exercices corrigés, du plus simple aux sujets Bac.</li><li>Au Bac, préparer aussi la partie pratique sur machine (Python et Qt Designer).</li></ul>
</div></section>

<section class="faq gp-faq"><div class="wrap" style="max-width:820px">
<div class="center"><span class="eyebrow">Questions</span><h2>Questions fréquentes</h2></div>{faq_html}
</div></section>

<section class="gp-end"><div class="wrap"><div class="live">
<h2>Prêt(e) ? Choisis ta classe</h2><p class="sub">Commence par le cours gratuit de ton premier chapitre. Une question ? Écris-moi sur WhatsApp.</p>
<div class="gp-endpick">{"".join(f'<a href="/{cmap[k]["slug"]}/">{esc(lab(k))}</a>' for _, _, ks in groups for k in ks)}</div>
<div class="btns"><a class="btn btn-wa" href="{WA_DIRECT}" target="_blank" rel="noopener">💬 Une question sur WhatsApp</a></div>
</div></div></section>
</main>
<script>(function(){{var r=document.getElementById("classes");if(!r)return;var tabs=r.querySelectorAll(".gp-tab"),ps=r.querySelectorAll(".gp-panel");r.classList.add("js");
function show(k,scroll){{var ok=false;ps.forEach(function(p){{var a=p.dataset.k===k;p.hidden=!a;if(a)ok=true}});if(!ok)return;tabs.forEach(function(t){{var a=t.dataset.k===k;t.classList.toggle("on",a);t.setAttribute("aria-selected",a)}});if(scroll)r.scrollIntoView({{behavior:"smooth",block:"start"}})}}
tabs.forEach(function(t){{t.addEventListener("click",function(){{show(t.dataset.k);try{{history.replaceState(null,"","#c-"+t.dataset.k)}}catch(e){{}}}})}});
document.querySelectorAll(".gp-pick").forEach(function(a){{a.addEventListener("click",function(e){{e.preventDefault();show(a.dataset.k,true);try{{history.replaceState(null,"","#c-"+a.dataset.k)}}catch(e){{}}}})}});
var h=(location.hash.match(/^#c-(\\w+)/)||[])[1],m=null;try{{m=localStorage.getItem("sh-cls")}}catch(e){{}}
show(h&&document.getElementById("c-"+h)?h:(m&&document.getElementById("c-"+m)?m:"bac"),!!h)}})()</script>"""
    title = "Informatique lycée Tunisie : cours gratuits, exercices, Bac"
    desc = "Informatique au lycée en Tunisie, de la 2ème au Bac Sc et Bac Éco : choisis ta classe, suis les cours gratuits d'algorithme, Python, Access et Pandas."
    kw = "informatique lycée tunisie, cours informatique lycée tunisie, programme informatique lycée tunisie, algorithme lycée tunisie, algorithme et programmation, python lycée tunisie, exercices corrigés informatique, informatique 2ème 3ème bac, bac informatique tunisie, bac éco informatique"
    return head(title, desc, path, kw, ld) + body + footer(True)

def legal_page():
    path = "confidentialite/"
    maj = "10 décembre 2026"
    S = lambda t, *ps: f"<h2>{t}</h2>" + "".join(p if p.startswith("<ul") else f"<p>{p}</p>" for p in ps)
    art = "".join([
        S("1. Qui publie ce site",
          "<b>sahalha.tn</b> est publié par <b>Akram Taktak</b>, auteur des livres Sahalha (<span class=\"ar\">تسهال مع أكرم</span>), Tunisie.",
          f'Contact : WhatsApp <a href="{WA_DIRECT}" target="_blank" rel="noopener">23 235 642</a> · <a href="{FB}" target="_blank" rel="noopener">page Facebook Sahalha</a>.'),
        S("2. Hébergement",
          "Le site est hébergé par <b>GitHub Pages</b> (GitHub, Inc., San Francisco, États-Unis). Le nom de domaine sahalha.tn est enregistré chez OVHcloud. Toutes les pages sont servies en connexion sécurisée (HTTPS)."),
        S("3. Ce que le site collecte (et ce qu'il ne collecte pas)",
          "Le site ne demande <b>ni compte, ni mot de passe, ni nom, ni numéro de téléphone</b>. Il n'y a aucun formulaire. Tu peux lire tous les cours et télécharger les fiches sans rien donner.",
          "<ul class=\"retenir\">"
          "<li><b>Sur ton téléphone uniquement</b> : le site retient ta classe choisie et si tu as déjà fermé un message (« installer l'app », invitation). Ces petites informations restent dans ton navigateur et ne sont envoyées à personne.</li>"
          "<li><b>Mesure d'audience publicitaire</b> : nous utilisons le <b>pixel Meta</b> (Facebook, Instagram) et le <b>pixel TikTok</b>. Ils indiquent de façon anonyme combien de personnes visitent le site après une publicité, et quelles actions sont faites (page vue, temps de chargement de la page, ouverture du chat, clic vers WhatsApp). Meta et TikTok peuvent déposer leurs propres cookies, selon leurs politiques de confidentialité.</li>"
          "<li><b>Amélioration du site</b> : nous utilisons <b>Microsoft Clarity</b> pour comprendre comment le site est utilisé (clics, défilement, pages vues), sous forme de statistiques et d'enregistrements de navigation anonymes. Les champs de saisie sont masqués. Microsoft peut déposer ses propres cookies, selon sa politique de confidentialité.</li>"
          "<li><b>Notifications</b> (service OneSignal) : seulement si tu appuies sur « Activer » et acceptes. On enregistre alors ta classe et l'année scolaire, pour t'envoyer les lives et les nouvelles fiches de ta classe. Tu peux les couper à tout moment dans les réglages de ton navigateur.</li>"
          "<li><b>Assistant du site</b> : il répond directement dans ton navigateur ; ce que tu choisis n'est pas envoyé. Si tu cliques sur WhatsApp, tu écris directement à Sahalha sur WhatsApp.</li>"
          "<li><b>Commandes</b> : les livres se commandent sur la <b>boutique Sahalha</b> (Converty). Les informations de livraison (nom, téléphone, adresse) sont saisies sur la boutique et servent uniquement à livrer ta commande.</li>"
          "</ul>",
          "Nous ne vendons aucune donnée."),
        S("4. Élèves",
          "Le site s'adresse aux élèves du lycée. Il ne demande aucune information personnelle pour apprendre : les cours, fiches, vidéos et lives sont gratuits."),
        S("5. Tes droits",
          "Conformément à la loi organique tunisienne n° 2004-63 du 27 juillet 2004 sur la protection des données à caractère personnel, tu peux demander l'accès, la correction ou la suppression des informations qui te concernent (par exemple une commande ou un abonnement aux notifications) en écrivant sur WhatsApp au 23 235 642. Tu peux aussi saisir l'Instance nationale de protection des données personnelles (INPDP).",
          "Pour effacer ce que le site a gardé sur ton téléphone : réglages du navigateur → Paramètres des sites → sahalha.tn → Effacer les données."),
        S("6. Contenus et droits d'auteur",
          "Les cours, exercices, animations, fiches, vidéos et livres Sahalha sont la propriété d'Akram Taktak. Les fiches gratuites sont pour ton usage personnel : tu peux les télécharger, les imprimer et les partager avec le lien du site, mais pas les vendre ni les publier comme si elles venaient d'ailleurs.",
          "Les programmes et sujets officiels cités appartiennent au ministère de l'Éducation."),
    ])
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "Confidentialité et mentions légales", "url": f"{BASE}/{path}", "inLanguage": "fr-TN", "dateModified": "2026-12-12"}
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap"><div class="wrap ch-wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Confidentialité</span></nav>
<h1>Confidentialité et mentions légales <small>mis à jour le {maj}</small></h1>
<p class="ch-intro">En bref : tu peux tout lire sans compte et sans donner ton nom ni ton numéro. Le site mesure de façon anonyme les visites venant des publicités Facebook et TikTok, et t'envoie des notifications seulement si tu les actives.</p>
<article>{art}</article>
</div></main>"""
    return head("Confidentialité et mentions légales | Sahalha", "Qui publie sahalha.tn, ce que le site collecte (pixels Meta et TikTok, Microsoft Clarity, notifications), tes droits et les droits d'auteur des contenus Sahalha.", path, "sahalha confidentialité, mentions légales", ld) + body + footer()

ERR_PY = [  # (message, cause, correction, cours, code faux, code juste) : seulement des notions vues dans ce cours ; messages vérifiés avec Python 3.12
    ("IndentationError: expected an indented block after 'if' statement", "l'instruction sous le if n'est pas décalée vers la droite", "décale le bloc de 4 espaces : en Python, c'est le décalage qui remplace Alors, Sinon et Fin Si", "si-sinon",
     'if a > 0 :\nprint("positif")', 'if a > 0 :\n    print("positif")'),
    ("SyntaxError: invalid syntax. Maybe you meant '==' …", "un seul = dans la condition : = donne une valeur, == compare deux valeurs", "dans un if, on compare toujours avec ==", "si-sinon",
     'if x = 0 :\n    print("nul")', 'if x == 0 :\n    print("nul")'),
    ("SyntaxError: expected ':'", "les deux-points manquent à la fin de la ligne def", "termine toujours l'en-tête par deux-points", "sous-programmes",
     'def somme (a, b)\n    return a + b', 'def somme (a, b) :\n    return a + b'),
    ("Le programme affiche None", "return oublié : la fonction calcule le résultat mais ne le renvoie pas", "termine la fonction par return et le résultat", "sous-programmes",
     'def somme (a, b) :\n    s = a + b\nprint(somme(2, 3))   # None', 'def somme (a, b) :\n    s = a + b\n    return s\nprint(somme(2, 3))   # 5'),
    ('TypeError: can only concatenate str (not "int") to str', "input() donne toujours du texte : on ne peut pas ajouter un nombre à un texte", "convertis la saisie en nombre avec int()", "operations-elementaires",
     'n = input("n = ")\nprint(n + 1)', 'n = int(input("n = "))\nprint(n + 1)'),
    ("NameError: name 'note' is not defined", "le nom est mal écrit : pour Python, Note et note sont deux noms différents", "écris le nom exactement comme à sa création, majuscules comprises", "operations-elementaires",
     'Note = 12\nprint(note)', 'Note = 12\nprint(Note)'),
    ("ValueError: invalid literal for int() with base 10: '12a'", "int() reçoit un texte qui n'est pas un nombre entier (ici 12a)", "redemande la saisie tant que ch.isdecimal() est faux, puis convertis", "sous-programmes-et-tableaux",
     'ch = input("n = ")   # l\'élève tape 12a\nn = int(ch)', 'ch = input("n = ")\nwhile not ch.isdecimal() :\n    ch = input("n = ")\nn = int(ch)'),
    ("IndexError: index 5 is out of bounds for axis 0 with size 5", "la case T[5] n'existe pas : un tableau de 5 cases va de T[0] à T[4]", "le dernier indice est N-1 ; parcours avec range(N)", "tableaux",
     'T = array([0] * 5)\nprint(T[5])', 'T = array([0] * 5)\nfor i in range(5) :\n    print(T[i], end=" ")'),
    ("Le programme ne s'arrête jamais (aucun message)", "la variable de la condition ne change jamais dans la boucle : la condition reste vraie", "dans la boucle, fais évoluer la variable testée", "repeter-tant-que",
     'i = 1\nwhile i <= 5 :\n    print(i)', 'i = 1\nwhile i <= 5 :\n    print(i)\n    i = i + 1'),
]
AKRAM_FACTS = [("💼", "Senior data scientist dans une société internationale"),
               ("🎓", "Formateur professionnel en andragogie et pédagogie"),
               ("💻", "Formateur Python, Excel et Access dans plus de 10 centres de formation"),
               ("👩‍🎓", "Plus de 1000 élèves formés"),
               ("🏫", "Diplômé de Tunis Business School (Business Analytics), ancien élève du Lycée Pilote de Sfax")]
def akram_page():
    """Page auteur : qui écrit les cours (confiance Google / IA). Uniquement les faits donnés par Akram (mêmes que /offre/)."""
    path = "qui-est-akram/"
    url = f"{BASE}/{path}"
    desc = "Akram Taktak, créateur de Sahalha (تسهال مع أكرم) : senior data scientist, formateur Python, Excel et Access, plus de 1000 élèves formés. Auteur des cours et des livres Sahalha."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "ProfilePage", "@id": url, "url": url, "name": "Qui est Akram Taktak, créateur de Sahalha ?", "inLanguage": "fr-TN", "mainEntity": {"@id": BASE + "/#akram"},
         "isPartOf": {"@type": "WebSite", "name": "Sahalha Teshel", "url": BASE + "/"}},
        {"@type": "Person", "@id": BASE + "/#akram", "name": "Akram Taktak", "url": url, "jobTitle": "Senior data scientist",
         "description": "Créateur de Sahalha Teshel (تسهال مع أكرم), auteur des cours et des livres d'informatique Sahalha pour le lycée en Tunisie. Formateur Python, Excel et Access.",
         "alumniOf": [{"@type": "CollegeOrUniversity", "name": "Tunis Business School"}, {"@type": "HighSchool", "name": "Lycée Pilote de Sfax"}],
         "knowsAbout": ["Algorithmique", "Python", "Microsoft Access", "Pandas", "Excel", "Data science", "Pédagogie"],
         "sameAs": [YT, TIKTOK, FB, IG]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Accueil", "item": BASE + "/"}, {"@type": "ListItem", "position": 2, "name": "Qui est Akram", "item": url}]}]}
    facts = "".join(f"<li>{e} {esc(t)}</li>" for e, t in AKRAM_FACTS)
    cls = "".join(f'<li><a href="/{c["slug"]}/">{esc(c["short"])}</a> : {esc(c["book"])}</li>' for c in CLASSES)
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="chap"><div class="wrap ch-wrap">
<nav class="ch-bc" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <span>Qui est Akram</span></nav>
<h1>Akram Taktak, créateur de Sahalha <small><span class="ar" lang="ar" dir="rtl">تسهال مع أكرم</span></small></h1>
<div class="ch-bref"><b>En bref</b><p>Akram Taktak a créé Sahalha Teshel (<span class="ar" lang="ar" dir="rtl">تسهال مع أكرم</span>) pour expliquer l'informatique du lycée aux élèves tunisiens, de la 2ème année secondaire au Bac. Il écrit les cours de ce site, les fiches PDF, les vidéos et les livres Sahalha.</p></div>
<article class="ch-body">
<h2 id="parcours">Son parcours</h2>
<ul class="ch-list retenir">{facts}</ul>
<h2 id="sahalha">Ce qu'il a créé pour les élèves</h2>
<ul class="ch-list">
<li><a href="/chapitres/">{len(CHAPS)} cours gratuits</a> : algorithme et Python côte à côte, Access et Pandas en Bac Éco, chacun avec un exemple déroulé, les pièges fréquents et un exercice corrigé.</li>
<li><a href="/informatique-lycee-tunisie/">{len(FICHES)} fiches de révision PDF gratuites</a>, classe par classe.</li>
<li>Des vidéos et des lives expliqués en tunisien sur <a href="{YT}" target="_blank" rel="noopener">YouTube</a> et <a href="{TIKTOK}" target="_blank" rel="noopener">TikTok</a>.</li>
<li>Les livres Sahalha, un par classe (imprimés, PDF inclus) :<ul>{cls}</ul></li>
</ul>
<h2 id="contact">Le suivre ou lui écrire</h2>
<p><a href="{YT}" target="_blank" rel="noopener">YouTube</a> · <a href="{TIKTOK}" target="_blank" rel="noopener">TikTok</a> · <a href="{FB}" target="_blank" rel="noopener">Facebook</a> · <a href="{IG}" target="_blank" rel="noopener">Instagram</a> · <a href="{WA_DIRECT}" target="_blank" rel="noopener">WhatsApp : 23 235 642</a></p>
</article>
<div class="btns"><a class="btn btn-main" href="/chapitres/">📚 Voir les cours gratuits</a></div>
</div></main>"""
    return head("Qui est Akram Taktak, créateur de Sahalha ?", desc, path, "akram taktak, sahalha, تسهال مع أكرم, sahalha teshel, professeur informatique tunisie, formateur python tunisie", ld, og_type="profile") + body + footer()

def landing_page():
    global LP_PHOTOS
    try: LP_PHOTOS = json.load(open(os.path.join(OUT, 'content', 'photos.json'), encoding='utf-8'))
    except Exception: LP_PHOTOS = {}
    # cartes « ce que tu reçois » (scripts, corrections, sujets Bac…) glissées dans la galerie après les 2 premières photos
    try: LP_CARDS = json.load(open(os.path.join(OUT, 'content', 'cards.json'), encoding='utf-8'))
    except Exception: LP_CARDS = {}
    """Page d'atterrissage des publicités : 1) l'élève choisit sa classe 2) il voit SON livre, l'intérieur, l'offre et un seul bouton Commander."""
    path = "offre/"
    cmap = {c["notif"]: c for c in CLASSES}
    o = _S.get("offre") or {}
    rows = [("2ème", [("2sc", "Sciences", ""), ("2info", "Informatique", "")]),
            ("3ème", [("3sc", "Scientifique", "Math · Sc exp · Tech"), ("3info", "Informatique", "")]),
            ("Bac", [("bac", "Scientifique", "Math · Sc exp · Tech"), ("baceco", "Éco & Gestion", "")])]
    grid = "".join(f'<div class="lp-row"><b class="lp-yr">{y}</b>' + "".join(
        f'<button type="button" class="lp-cls" data-c="{k}"><span class="lp-pic"><img class="lp-bk" src="/img/offre/photos/{k}-cut.webp" alt="" width="200" height="250" decoding="async"></span><em class="lp-ct"><b class="lp-lv">{y}</b><span>{esc(lab)}</span>{f"<small>{esc(s)}</small>" if s else ""}</em><span class="lp-voir">Voir le livre →</span></button>'
        for k, lab, s in items if k in cmap) + '</div>' for y, items in rows)
    promo = esc(o.get("promo", ""))
    fin = o.get("fin") or ""  # vide : promo sans date (prolongée après le 31/12/2026), la ligne « limite » remplace le compte à rebours
    lim = f'<p class="lp-lim">📦 {esc(o["limite"])}</p>' if promo and not fin and o.get("limite") else ""
    trust = ('<ul class="lp-trust"><li>📘 Programme officiel</li>'
             + (f'<li>🚚 {esc(o["livraison"])}</li>' if o.get("livraison") else "")
             + (f'<li>💵 {esc(o["paiement"])}</li>' if o.get("paiement") else "")
             + (f'<li>📄 {esc(o["pdf"])}</li>' if o.get("pdf") else "") + '</ul>')
    def panel(c):
        k = c["notif"]
        small = c.get("cover", "").replace(".webp", "-600.webp")
        pts = "".join(f"<li>{esc(p)}</li>" for p in c.get("bookpts", []))
        pages = (c.get("pages_livre") or 0) + (c.get("pages_livre2") or 0)
        badge = f'<span class="lp-pages">{pages} pages{" · 2 tomes" if c.get("cover2") else ""}</span>' if pages else ""
        inside = LP_PAGES.get(k, [])
        ph = LP_PHOTOS.get(k, [])
        # Galerie « Le livre que tu vas recevoir » : une grande image à la fois, d'abord l'extérieur puis l'intérieur
        def _sl(cls, full, small, alt, w, h, lab=""):
            return (f'<button type="button" class="{cls} gal-s" data-full="{full}" aria-label="Agrandir : {esc(alt)}">'
                    f'<img src="{small}" srcset="{small} 480w, {full} 1000w" sizes="(max-width:640px) 88vw, 520px" alt="{esc(alt)}" width="{w}" height="{h}" loading="lazy" decoding="async">'
                    + (f'<b>{esc(lab)}</b>' if lab else "") + '<span class="gal-z">🔍</span></button>')
        phb = [_sl("lp-phb", f"/img/offre/photos/{n}.webp", f"/img/offre/photos/{n}-480.webp", f"Photo réelle du livre {c['short']}", w, h) for n, w, h in ph]
        pgb = [_sl("lp-pg", f"/img/offre/{n}.webp", f"/img/offre/{n}-480.webp", f"{t} – livre {c['short']}", 480, 679, t) for n, t in inside]
        cdb = [_sl("lp-phb gal-k", f"/img/offre/cards/{n}.webp", f"/img/offre/cards/{n}-480.webp", f"{t} – livre {c['short']}", 600, 700) for n, t in LP_CARDS.get(k, [])]
        # galerie racontée comme une histoire : le livre → j'apprends → je m'entraîne → je vérifie → (le Bac) → les fichiers → il est à moi
        def _st_page(t):
            if "Bac" in t or t.startswith("🎯"): return 4
            if t.startswith("✅"): return 3
            if t.startswith(("📘", "🐍", "📊")): return 1
            return 2  # exercices, devoirs, Qt Designer
        def _st_card(t):
            if t.startswith(("Scripts", "Fichiers")): return 5
            if t.startswith("Bac"): return 4
            if t.startswith("Correction"): return 3
            return 2
        seq = ([(0, x) for x in phb[:2]] + [(_st_page(t), x) for (n, t), x in zip(inside, pgb)]
               + [(_st_card(t), x) for (n, t), x in zip(LP_CARDS.get(k, []), cdb)] + [(9, x) for x in phb[2:]])
        seq.sort(key=lambda z: z[0])  # tri stable : l'ordre d'origine est gardé dans chaque étape
        mix = [x for _, x in seq]
        np0 = next((i for i, x in enumerate(mix) if 'class="lp-pg' in x), 0)  # index de la première page du livre
        if mix:
            tabs = (f'<div class="gal-tabs"><button type="button" class="on" data-i="0" data-g="f">📸 L\'extérieur <small>{len(phb)}</small></button>'
                    f'<button type="button" data-i="{len(phb)}" data-g="p">📖 L\'intérieur <small>{len(pgb)}</small></button></div>') if False else ""  # onglets retirés à la demande d'Akram
            dots = "".join(f'<i class="{"pg" if 'class="lp-pg' in x else ""}"></i>' for x in mix)
            # étiquettes : un tap montre ce qu'elles promettent (Clarity : des élèves les tapaient)
            has_menu = os.path.exists(os.path.join(OUT, f"img/offre/menu-{k}.webp"))
            cdef = [("spirale", "➰ Spirale métallique", f'data-i="{1 if len(phb) > 1 else 0}"'),
                    ("couleur", "🎨 Impression en couleur", f'data-i="{np0 if pgb else 0}"')]
            if pages: cdef.append(("pages", f"📄 {pages} pages", 'data-m="1"' if has_menu else f'data-i="{np0}"'))
            chips = "".join(f'<button type="button" data-t="{t}" {a}>{x}</button>' for t, x, a in cdef)
            photos_html = (f'<div class="lp-ph lp-gal" id="g-{k}"><p class="lp-h3">📦 Le livre que tu vas recevoir</p>{tabs}'
                           f'<div class="gal-stage"><div class="lp-car">{"".join(mix)}</div>'
                           f'<button type="button" class="gal-p" aria-label="Image précédente">‹</button><button type="button" class="gal-n" aria-label="Image suivante">›</button>'
                           f'<span class="gal-c">1 / {len(mix)}</span></div><div class="gal-dots" aria-hidden="true">{dots}</div>'
                           f'<p class="gal-chips">{chips}</p>'
                           + '<div class="gal-links">'
                           + (f'<a class="lp-more" href="/{c["slug"]}/#apercu" data-act="apercu">📖 Plus de pages →</a>' if pgb else "")
                           + (f'<a class="lp-more gal-menu" href="#m-{k}">📋 Voir le menu ↓</a>' if os.path.exists(os.path.join(OUT, f"img/offre/menu-{k}.webp")) else "")
                           + '</div></div>')
        else:
            photos_html = ""
        strip_html = ""
        vf = f"video/demo-{k}.mp4"
        play = (f'<button type="button" class="lp-play" data-v="/{vf}" data-poster="/video/demo-{k}.webp" aria-label="Voir la démo du livre en vidéo"><i aria-hidden="true">▶</i><span><em class="pl-m">🎬 Regarde la démo du livre</em><em class="pl-d">Voir la démo</em> · {49 if k == "bac" else 43} s</span></button>') if os.path.exists(os.path.join(OUT, vf)) else ""
        des = des2 = ""
        if k in FORMULES:  # prix de départ : l'option la moins chère hors packs vidéo
            # prix de la formule présélectionnée (pas « dès » le moins cher : évite l'effet « prix d'appel »)
            lo = FORMULES[k]["opts"][FORMULES[k]["def"]]
            lab = ("Pack 2\u00a0tomes imprimés" if FORMULES[k]["def"].startswith("pack") else "Livre imprimé\u00a0+\u00a0PDF") + " +\u00a0livraison\u00a0gratuite"
            des = (f'<a class="lp-des" href="#f-{k}" data-act="des"><small>{lab}</small><b>{dt(lo[1])}</b>'
                   f'{f"<s>{dt(lo[2])}</s>" if lo[2] > lo[1] else ""}<span>Voir l’offre ↓</span></a>')
            des2 = (f'<a class="lp-des lp-des2" href="#f-{k}" data-act="des"><small>{lab}</small> <b>{dt(lo[1])}</b>'
                    f'{f" <s>{dt(lo[2])}</s>" if lo[2] > lo[1] else ""} <span>· Voir l’offre ↓</span></a>')
        mf = f"img/offre/menu-{k}.webp"
        menu = (f'<div class="lp-menu" id="m-{k}"><p class="lp-h3">📋 Au menu · <small>ce qu\'il y a dans ton livre</small></p>'
                f'<img src="/{mf}" alt="Sommaire du livre {esc(c["short"])} : chapitres, séries et corrections" width="600" height="700" loading="lazy" decoding="async">'
                f'<p class="lp-menu-go"><a class="lp-more" href="/{c["slug"]}/#apercu" data-act="apercu_menu">📖 Feuilleter le menu en détail →</a></p></div>') if os.path.exists(os.path.join(OUT, mf)) else ""
        pk = {"2sc": "2eme-sciences", "2info": "2eme-informatique"}.get(k)
        P = "https://sahalha-teshel.converty.shop/product/pack-livre-"
        pack = (f'<p class="lp-pack">🎬 Existe aussi en pack avec cours vidéo :<br>'
                f'<a href="{P}imprime-cours-video-algorithme-programmation-{pk}" data-act="pack" target="_blank" rel="noopener">Livre imprimé + vidéo</a> · '
                f'<a href="{P}pdf-cours-video-algorithme-programmation-{pk}" data-act="pack" target="_blank" rel="noopener">PDF + vidéo</a></p>' if pk else "")
        return (f'<section class="lp-offer" id="o-{k}" data-c="{k}" data-p="{pages}" data-s="{esc(c["short"])}" data-n="{esc(c.get("nav") or c["short"])}" hidden>'
                f'<p class="lp-step">Étape 2 sur 2 · Ton livre</p>'
                f'<div class="lp-top"><div class="lp-col"><div class="lp-book"><img src="{small}" alt="{esc(c["book"])}" width="600" height="800" loading="lazy" decoding="async">{badge}{play}</div>{des}</div>'
                f'<div class="lp-info"><span class="lp-for">✅ Pour toi : {esc(c["short"])}</span><h2>{esc(c["book"])}</h2>{des2}<ul class="lp-pts">{pts}</ul></div></div>'
                f'{photos_html}{menu}{strip_html}'
                f'<div class="lp-buy">{"" if k in FORMULES else (f"<span class=lp-promo>🔥 {promo}</span>" if promo else "")}'
                f'<p class="lp-proof">✅ Déjà <b>+450 élèves</b> nous font confiance</p>'
                # Code -5 % (SAHALHA-5, créé sur Converty) : visible seulement pour qui revient après avoir choisi une classe lors d'une visite précédente (JS « RET »)
                f'<div class="lp-cpn" hidden><span class="cpn-t">🎁 Bon retour !</span><span><b>-5 % en plus</b> du -33 % avec le code <code>SAHALHA-5</code></span><ol class="cpn-st"><li><b>Copie</b> le code 📋</li><li>Appuie sur <b>Commander</b></li><li><b>Colle-le</b> dans « Code promo » avant de valider ta commande</li></ol><button type="button">📋 Copier le code</button></div>'
                f'{formule(c, promo, fin, imprime_seul=True, exam=True)}'
                # 2 façons de commander, côte à côte en importance : boutique (formulaire) ou WhatsApp (sans formulaire). WhatsApp masqué dans TikTok (html.in-tt).
                # (allègement) l'offre juste sous Commander, puis « ou » WhatsApp, puis un simple lien « parent » ; plus de ligne « Commande en 1 minute » (redite)
                f'{"<p class=lp-cd data-fin=" + fin + " hidden></p>" if promo and fin else lim}{"" if k in FORMULES else pack}'
                f'<div class="lp-alt"><p class="lp-or"><span>ou</span></p>'
                f'<a class="lp-wa lp-wa2" href="{WA_DIRECT}" data-act="wa" target="_blank" rel="noopener"><i aria-hidden="true">💬</i><span><b>Commander sur WhatsApp</b></span></a></div>'
                # Les parents paient : on envoie le livre + le prix + le lien à un parent (feuille de partage du téléphone / WhatsApp / copie)
                f'<div class="lp-pa"><button type="button" class="lp-ask-go" data-c="{k}">👨‍👩‍👧 Un parent paie ? <u>Envoie-lui le livre</u></button>'
                f'<div class="lp-ask-m" hidden><a class="ask-wa" target="_blank" rel="noopener">💬 WhatsApp</a><button type="button" class="ask-cp">🔗 Copier le lien</button><button type="button" class="ask-ot" hidden>📤 Partager… <small>(revient ici après)</small></button></div><p class="lp-ask-h" hidden></p></div></div>'
                f'<div class="lp-par"><details class="lp-why"><summary data-act="pourquoi">🤝 Pourquoi Sahalha ? <u>Voir</u></summary><ul><li><b>📈 Séries progressives</b> : on commence simple et on monte jusqu\'au niveau des devoirs.</li><li><b>📘 Programme officiel</b> tunisien de la classe, du cours aux exercices.</li><li><b>✅ Les corrections sont dans le livre</b> : on révise seul et on vérifie ses réponses.</li><li><b>💵 Paiement à la livraison</b>, livraison gratuite à domicile.</li></ul></details><details class="lp-who"><summary data-act="akram"><span>👨‍🏫 Qui est Akram, créateur de Sahalha Teshel ?</span> <u>Voir</u></summary><ul><li>💼 Senior data scientist dans une société internationale</li><li>🎓 Formateur professionnel en andragogie et pédagogie</li><li>💻 Formateur Python, Excel et Access dans plus de 10 centres de formation</li><li>👩‍🎓 Plus de 1000 élèves formés</li><li>🏫 Diplômé de Tunis Business School (Business Analytics), ancien élève du Lycée Pilote de Sfax</li></ul></details></div>'
                f'<ol class="lp-how"><li><b>1</b><span>Tu commandes en 1 minute</span></li><li><b>2</b><span>On te livre chez toi, gratuitement</span></li><li><b>3</b><span>Tu paies à la livraison{" + PDF inclus" if o.get("pdf") else ""}</span></li></ol>'
                f'<p class="lp-free">Pas encore sûr(e) ? <a href="/{c["slug"]}/" data-act="free">Essaie d\'abord les cours gratuits →</a></p>'
                f'<button type="button" class="lp-change">↺ Changer de classe</button></section>')
    panels = "".join(panel(cmap[k]) for _, items in rows for k, *_ in items if k in cmap)
    faq = [("Comment je reçois le livre ?", "Le livre imprimé est livré chez toi : livraison gratuite et paiement à la livraison, avec le PDF inclus."),
           ("C'est le programme officiel ?", "Oui : chaque livre suit le programme officiel tunisien de ta classe, avec le cours, des séries progressives et toutes les corrections."),
           ("Je peux poser une question avant de commander ?", "Oui, écris-nous sur WhatsApp au 23 235 642, on te répond.")]
    faq_html = "".join(f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq)
    js = """(function(){var ls={g:function(k){try{return localStorage.getItem(k)}catch(e){return null}},s:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var q=location.search,src=(q.match(/[?&]utm_source=([^&]+)/)||[])[1]||'site',camp=(q.match(/[?&]utm_campaign=([^&]+)/)||[])[1]||'offre';
/* suivi envoyé juste après l'affichage : le tap réagit tout de suite, les données restent identiques */
var T=function(n,p){shAfter(function(){try{window.fbq&&fbq('trackCustom',n,p)}catch(e){}try{window.ttq&&ttq.track('ClickButton',Object.assign({content_name:n},p))}catch(e){}})};
var bar=document.getElementById('lp-sbar'),cur=null;
/* Clarity : étiquettes pour filtrer enregistrements et heatmaps par classe, formule et étape (classe / formule / etape + événements classe_x, formule_x_y, boutique_x) */
window.clarity=window.clarity||function(){(window.clarity.q=window.clarity.q||[]).push(arguments)};
var CT=function(n,v){try{clarity('set',n,v)}catch(e){}},CE=function(n){try{clarity('event',n)}catch(e){}};
var ETP=['0-arrivee','1-classe','2-formule','3-boutique'],etp=0;function etape(i){if(i>etp){etp=i;CT('etape',ETP[i])}}
CT('etape',ETP[0]);CT('classe','aucune');
function fmTag(p){var f=p&&p.querySelector('.fm');if(!f)return'';var v=(f.dataset.c?f.dataset.c+'-':'')+(f.dataset.f==='pdf'?'pdf':'imprime')+(f.dataset.w?'-video':'');CT('formule',v);return v}
function clTag(k,p){CT('classe',k);CE('classe_'+k);etape(1);fmTag(p)}
document.addEventListener('click',function(e){var b=e.target.closest('.lp-offer .fm button[data-v]');if(b){var p=b.closest('.lp-offer'),k=p.id.slice(2);setTimeout(function(){var v=fmTag(p);etape(2);CE('formule_'+k+'_'+v.replace(/-/g,'_'))},0);return}
 var g=e.target.closest('.lp-offer .lp-go,#lp-sbar a,#lp-lb .lb-go,#lp-lb .lb-go2,#lp-vd .vd-cmd');if(g&&(cur||lk)){var k2=cur?cur.id.slice(2):lk;etape(3);CT('boutique',k2);CE('boutique_'+k2)}},true);

var sc=function(){if(scrollY>60){document.body.classList.add('lp-sc');removeEventListener('scroll',sc)}};addEventListener('scroll',sc,{passive:true});
function unBack(){var bk=document.querySelector('.lp-back'),sp=document.querySelector('.lp-hero .lp-step');if(bk){bk.remove();if(sp)sp.style.display=''}}
function show(k,scroll,back){var p=document.getElementById('o-'+k);if(!p)return;cur=p;if(back){CT('classe',k);CE('retour_'+k);fmTag(p)}else{clTag(k,p);unBack()}document.querySelectorAll('.lp-offer').forEach(function(x){x.hidden=x!==p});
document.querySelectorAll('.lp-cls').forEach(function(b){b.classList.toggle('on',b.dataset.c===k)});document.body.dataset.cname=p.dataset.s;document.body.classList.add('lp-chosen');ls.s('sh-cls',k);
bar.querySelector('b').textContent='Livre '+p.dataset.n;bar.querySelector('a').href=p.querySelector('.lp-go').href;
var u=location.pathname+location.search+'#'+k;try{if(scroll&&!document.getElementById('o-'+location.hash.slice(1)))history.pushState({cls:k},'',u);else history.replaceState(history.state,'',u)}catch(e){}if(scroll)setTimeout(function(){p.scrollIntoView({behavior:'smooth',block:'start'})},120)}
var warmed={};function warm(k){if(warmed[k])return;warmed[k]=1;var p=document.getElementById('o-'+k);if(!p)return;
p.querySelectorAll('img').forEach(function(i,j){if(j<3){i.loading='eager';var x=new Image();x.src=i.currentSrc||i.src}});
var l=document.createElement('link');l.rel='prefetch';l.href=p.querySelector('.lp-go').href.split('?')[0];document.head.appendChild(l)}
var later=function(f){setTimeout(f,0)};
document.querySelectorAll('.lp-cls').forEach(function(b){var w=function(){later(function(){warm(b.dataset.c)})};b.addEventListener('pointerdown',w,{passive:true});b.addEventListener('touchstart',w,{passive:true});
b.onclick=function(){var k=b.dataset.c;document.querySelectorAll('.lp-cls').forEach(function(x){x.classList.toggle('on',x===b)});
/* réaction immédiate : le bouton s'allume tout de suite, le reste suit juste après l'affichage */
requestAnimationFrame(function(){later(function(){warm(k);show(k,true);later(function(){T('ChoixClasse',{classe:k});""" + (CB_ON_CLASS_JS if CB_ON_CLASS else "") + """shVC(document.getElementById('o-'+k).dataset.s)})})})}});
function toList(){unBack();document.body.classList.remove('lp-chosen');cur=null;bar.classList.remove('up');document.getElementById('classes').scrollIntoView({behavior:'smooth',block:'center'})}
/* Retour du téléphone à l'étape 2 : revient au choix de la classe au lieu de quitter la page */
function navCls(){var h=location.hash.slice(1);if(document.getElementById('o-'+h)){if(!cur||cur.id!=='o-'+h)show(h,false)}else if(cur)toList()}
document.querySelectorAll('.lp-change').forEach(function(b){b.onclick=function(){if(history.state&&history.state.cls){history.back();return}toList();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}});
var fmT=T;
""" + FM_JS + """function toCard(k){var f=document.getElementById('f-'+k);if(!f)return false;lbClose&&lbClose();f.scrollIntoView({behavior:'smooth',block:'center'});f.classList.remove('flash');void f.offsetWidth;f.classList.add('flash');return true}
function order(){} /* clic boutique = ClickBoutique (app.js) ; AddToCart, InitiateCheckout et Purchase restent à Converty */
var vcs=function(){var d=document.documentElement;if((scrollY+innerHeight)/d.scrollHeight>=.5){removeEventListener('scroll',vcs);shVC(cur?cur.dataset.s:'')}};addEventListener('scroll',vcs,{passive:true});
document.querySelectorAll('.lp-des').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();var k=a.closest('.lp-offer').dataset.c;toCard(k);T('PrixDes',{classe:k})})});
/* WhatsApp : message pré-rempli avec la classe, la formule et le prix choisis */
document.querySelectorAll('.lp-offer .lp-wa').forEach(function(a){var P=a.closest('.lp-offer'),k=P.dataset.c,base=a.href.split('?')[0];
a.addEventListener('click',function(){var f=P.querySelector('.fm'),pdf=f&&f.dataset.f==='pdf',t=['Bonjour,','Je souhaite commander le livre Sahalha – '+P.dataset.s+'.',''];
if(f){var c=f.querySelector('.fm-c .on b'),v=f.dataset.f,w=f.dataset.w,pr=f.querySelector('.fm-new'),d=[];if(c)d.push(c.textContent.trim());d.push((v==='pdf'?'PDF':'imprimé + PDF')+(w?' + corrections en vidéo':''));t.push('📘 Formule : '+d.join(', '));if(pr&&pr.textContent)t.push('💰 Prix : '+pr.textContent.trim())}
if(RET)t.push('🎁 Code promo : '+CPN);t.push('','Mes coordonnées :','👤 Nom et prénom : ');if(!pdf)t.push('📍 Adresse de livraison : ');t.push('📞 Téléphone : ','','Merci.');a.href='https://api.whatsapp.com/send?phone='+base.split('/').pop()+'&text='+encodeURIComponent(t.join('\\n'));try{window.clarity&&clarity('event','whatsapp_'+k)}catch(e){}})});
/* Code SAHALHA-5 : visiteur qui revient après avoir déjà choisi une classe lors d'une visite précédente (sh-cls en mémoire au 1er chargement de la session) */
var CPN='SAHALHA-5',RET=(function(){try{var s=sessionStorage.getItem('sh-ret');if(s===null){s=localStorage.getItem('sh-cls')?'1':'0';sessionStorage.setItem('sh-ret',s)}return s==='1'}catch(e){return false}})();
function cpnPrix(f){var n=f.querySelector('.fm-new'),x=f.querySelector('.fm-cpn');if(!n)return;var v=parseFloat(n.textContent.replace(',','.'));if(!v)return;
if(!x){x=document.createElement('p');x.className='fm-cpn';var pr=f.querySelector('.fm-price');pr.parentNode.insertBefore(x,pr.nextSibling)}
var nv=Math.round(v*95)/100;
x.innerHTML='⚡ Avec ton code <b>'+CPN+'</b> (-5 %) : <b class="fm-cpn-p">'+nv.toFixed(1).replace('.',',')+' DT</b>';
var o=f.closest('.lp-offer');if(o)[].forEach.call(o.querySelectorAll('.lp-des'),function(d){var m=d.nextElementSibling;if(!m||!m.classList.contains('lp-cpnm')){m=document.createElement('a');m.href='#';m.className='lp-cpnm'+(d.classList.contains('lp-des2')?' lp-cpnm-2':'');d.parentNode.insertBefore(m,d.nextSibling);
m.addEventListener('click',function(e){e.preventDefault();toCpn(o);try{window.clarity&&clarity('event','coupon_mini_'+o.dataset.c)}catch(er){}})}
m.innerHTML='🎁 Ton code <b>'+CPN+'</b> : <b>'+nv.toFixed(1).replace('.',',')+' DT</b> au lieu de '+n.textContent.trim()+' · <u>Voir ↓</u>'})}
if(RET){document.querySelectorAll('.lp-cpn').forEach(function(c){c.hidden=false});
try{window.clarity&&clarity('set','coupon','vu')}catch(e){}
document.querySelectorAll('.lp-offer .fm').forEach(function(f){cpnPrix(f);f.addEventListener('click',function(){setTimeout(function(){cpnPrix(f)},0)})});
/* Commander : on copie le code tout seul, l'élève n'a qu'à le coller au paiement */
document.addEventListener('click',function(e){var g=e.target.closest('.lp-offer .lp-go,#lp-sbar a,#lp-lb .lb-go,#lp-lb .lb-go2,#lp-vd .vd-cmd');if(!g)return;fb(CPN);try{navigator.clipboard&&navigator.clipboard.writeText(CPN).catch(function(){})}catch(er){}
var o=g.closest('.lp-offer'),k=o?o.dataset.c:'';try{window.clarity&&clarity('event','coupon_auto_'+(k||'barre'))}catch(er){}document.querySelectorAll('.lp-cpn button').forEach(function(b){b.textContent='✅ Code copié ! Colle-le dans « Code promo »'})},true)}
document.querySelectorAll('.lp-cpn button').forEach(function(b){var lab=b.textContent;b.addEventListener('click',function(){var k=b.closest('.lp-offer').dataset.c;fb(CPN);try{navigator.clipboard&&navigator.clipboard.writeText(CPN).catch(function(){})}catch(e){}
b.textContent='✅ Copié ! Appuie sur Commander puis colle-le dans « Code promo »';try{window.clarity&&clarity('event','coupon_copie_'+k)}catch(e){}T('Coupon',{classe:k});setTimeout(function(){b.textContent=lab},9000)})});
/* Retour après partage : l'élève est parti dans WhatsApp / Messenger / Instagram. Quand il revient sur la page, on l'accueille et on le ramène à sa commande. */
function shOut(k,w){try{sessionStorage.setItem('sh_out',JSON.stringify({k:k,w:w,t:Date.now()}))}catch(e){}}
function shBack(){var o;try{o=JSON.parse(sessionStorage.getItem('sh_out')||'null')}catch(e){}if(!o||Date.now()-o.t<1500||Date.now()-o.t>36e5)return;sessionStorage.removeItem('sh_out');
var k=o.k,off=k&&k!=='accueil'&&document.getElementById('o-'+k),c=document.createElement('div');c.className='lp-merci';c.setAttribute('role','dialog');
c.innerHTML='<button type="button" class="lb-x" aria-label="Fermer">✕</button><b>'+(o.w==='parent'?'Message envoyé à ton parent ? Merci 🙏':'Lien envoyé ? Merci 🙏')+'</b><small>'+(o.w==='parent'?'Tu peux aussi commander directement : tu paies seulement à la livraison.':'Et toi, ton livre t\\'attend toujours.')+'</small><button type="button" class="btn btn-main lp-merci-go">'+(off?'🛒 Continuer ma commande':'👆 Choisir ma classe')+'</button>';
document.body.appendChild(c);try{window.clarity&&clarity('event','retour_partage_'+o.w);clarity('set','retour_partage',o.w)}catch(e){}T('RetourPartage',{classe:k,via:o.w});
c.querySelector('.lb-x').onclick=function(){c.remove()};
c.querySelector('.lp-merci-go').onclick=function(){c.remove();try{window.clarity&&clarity('event','retour_partage_go')}catch(e){}var g=off&&off.querySelector('.lp-go');if(g){g.scrollIntoView({block:'center'});g.classList.add('lp-pulse');setTimeout(function(){g.classList.remove('lp-pulse')},2400)}else window.scrollTo(0,0)}}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')shBack()});window.addEventListener('pageshow',shBack);window.addEventListener('focus',shBack);
/* Envoyer à mes parents : feuille de partage du téléphone si elle existe, menu : Partager (feuille du téléphone) / WhatsApp / copier. Rien de WhatsApp dans TikTok. Messenger et Instagram retirés : ils ne prennent pas le message. */
var TT=document.documentElement.classList.contains('in-tt');
try{window.clarity&&clarity('set','partage_natif',navigator.share?'oui':'non')}catch(e){}
document.querySelectorAll('.lp-ask-go').forEach(function(b){var P=b.closest('.lp-offer'),k=b.dataset.c,m=b.parentNode.querySelector('.lp-ask-m');
function msg(){var pr=P.querySelector('.fm-new'),f=P.querySelector('.fm'),pdf=f&&f.dataset.f==='pdf',u=location.origin+'/offre/?utm_source=partage&utm_medium=parent&utm_content='+k+'#'+k;
return{u:u,t:'Bonjour 👋\\nVoici le livre d\\'informatique dont j\\'ai besoin pour réviser ('+P.dataset.s+') 📘\\n'+(pr&&pr.textContent?'💰 Prix : '+pr.textContent+'\\n':'')+(pdf?'📄 Version PDF, envoyée après le paiement.':'🚚 Livraison gratuite à domicile, paiement à la réception.')+'\\nMerci de regarder 🙏'}}
function ev(v){try{window.clarity&&clarity('event','parent_'+v+'_'+k)}catch(e){}T('Parent',{classe:k,via:v});if(/whatsapp|ouvert|natif/.test(v))shOut(k,'parent')}
/* Copie du message (secours si une app ne garde que le lien) */
var H=b.parentNode.querySelector('.lp-ask-h');function cp(x){try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x).catch(function(){fb(x)});else fb(x)}catch(e){fb(x)}}
function hint(x){H.textContent=x;H.hidden=false}
b.addEventListener('click',function(){var d=msg();
var w=m.querySelector('.ask-wa');w.href='https://api.whatsapp.com/send?text='+encodeURIComponent(d.t+'\\n👉 '+d.u);w.hidden=TT;
m.querySelector('.ask-ot').hidden=!navigator.share;m.hidden=!m.hidden;if(!m.hidden)ev('menu')});
m.querySelector('.ask-wa').addEventListener('click',function(){ev('whatsapp')});
m.querySelector('.ask-ot').addEventListener('click',function(){var d=msg(),x=d.t+'\\n👉 '+d.u;cp(x);hint('📋 Message copié aussi : si seul le lien part, colle-le dans la conversation.');navigator.share({text:x}).then(function(){ev('envoye')},function(){});ev('natif')});
m.querySelector('.ask-cp').addEventListener('click',function(){var d=msg(),c=this,txt=d.t+'\\n👉 '+d.u,ok=function(){c.textContent='✅ Copié ! Colle-le à ton parent';ev('copie')};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,function(){fb(txt);ok()});else{fb(txt);ok()}})});
document.querySelectorAll('.lp-offer a[data-act]:not(.lp-des)').forEach(function(a){var k=a.closest('.lp-offer').dataset.c;
a.addEventListener('click',function(){if(a.dataset.act==='apercu')shVC(a.closest('.lp-offer').dataset.s);if(a.dataset.act==='order')order(k);else T(a.dataset.act==='pack'?'Pack':a.dataset.act==='apercu'?'Apercu':a.dataset.act==='wa'?'WhatsApp':'CoursGratuit',{classe:k})})});
/* barre du bas : ouvre le produit de la classe ; si l'élève a choisi une formule dans la carte, c'est cette formule */
/* toute la barre du bas est cliquable (des élèves tapaient sur le texte) */
bar.addEventListener('click',function(e){if(!e.target.closest('a')&&cur)bar.querySelector('a').click()});
bar.querySelector('a').addEventListener('click',function(e){if(!cur)return;var a=this,f=cur.querySelector('.fm'),g=cur.querySelector('.lp-go');a.href=g.href;if(g.dataset.value){a.dataset.value=g.dataset.value;a.dataset.fm=g.dataset.fm}});
var vis=false;if('IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){vis=e.isIntersecting})});document.querySelectorAll('.lp-go').forEach(function(g){io.observe(g)})}
addEventListener('scroll',function(){if(!cur)return;var r=cur.getBoundingClientRect();bar.classList.toggle('up',!vis&&r.top<innerHeight*.4) /* reste visible aussi sous l'offre (FAQ, pied de page) */},{passive:true});
document.querySelectorAll('.fm-ex').forEach(function(e){try{JSON.parse(e.dataset.ex).some(function(x){var n=Math.ceil((new Date(x[0]+'T00:00:00')-new Date())/864e5);if(n<1)return false;e.textContent=x[1];var b=document.createElement('b');b.textContent=x[2]+' '+n+' jour'+(n>1?'s':'')+(x[3]?' '+x[3]:'');e.appendChild(b);e.hidden=false;return true})}catch(_){}});
document.querySelectorAll('.lp-cd').forEach(function(e){var f=new Date(e.dataset.fin+'T23:59:59'),n=Math.ceil((f-new Date())/864e5);
if(n<1){document.querySelectorAll('.lp-promo,.lp-cd').forEach(function(x){x.hidden=true;x.style.display='none'});document.querySelectorAll('.lp-go,.lb-go,#lp-sbar a').forEach(function(x){x.textContent=x.closest('.fm')?'🛒 Commander':'💰 Voir les prix'});document.querySelectorAll('.fm').forEach(function(f){f.classList.add('fm-end');fmSet(f)});document.querySelectorAll('.lp-des s').forEach(function(x){x.hidden=true});var s=document.querySelector('#lp-sbar small');if(s)s.textContent='Livraison gratuite';return}
var dd=e.dataset.fin.split('-');e.textContent='⏳ Offre valable jusqu\u2019au '+dd[2]+'/'+dd[1]+(n<=10?' · plus que '+n+(n>1?' jours':' jour'):'');e.hidden=false});
var lb=document.getElementById('lp-lb'),li=lb.querySelector('img'),lc=lb.querySelector('.lb-c'),pg=[],pi=0,lk='';
var le=lb.querySelector('.lb-end'),lo=null,phm=false,pk=[],kc=[],np=0,N=function(){return pg.length+(phm?0:1)};
/* Fin de l'aperçu : ce qu'il y a dans le livre, le prix, et Commander (+ le code -5 % pour un visiteur qui revient) */
function lbEnd(){var ul=le.querySelector('.lb-inc'),pr=le.querySelector('.lb-pr'),cp=le.querySelector('.lb-cpn');ul.innerHTML='';
[].slice.call(lo.querySelectorAll('.lp-pts li'),0,3).forEach(function(x){var l=document.createElement('li');l.textContent=x.textContent.trim();ul.appendChild(l)});
var fp=lo.querySelector('.fm-price'),n=lo.querySelector('.fm-new'),c0=lo.querySelector('.lp-cpn'),v=n?parseFloat(n.textContent.replace(',','.')):0;pr.innerHTML=fp?fp.innerHTML:'';
var on=RET&&v>0&&c0&&!c0.hidden&&!!lo.querySelector('.fm-cpn');cp.hidden=!on;
if(on)cp.innerHTML='🎁 Ton code <b>'+CPN+'</b> : -5 % en plus → <b>'+(Math.round(v*95)/100).toFixed(1).replace('.',',')+' DT</b><ol class="cpn-st"><li><b>Copie</b> le code 📋</li><li>Appuie sur <b>Commander</b></li><li><b>Colle-le</b> dans « Code promo » avant de valider ta commande</li></ol><button type="button" class="lb-cpc">📋 Copier le code</button>';lbGo()}
function lbShow(){var end=!phm&&pi===pg.length;le.hidden=!end;li.hidden=end;lb.querySelector('.lb-go').hidden=end;lb.classList.toggle('at-end',end);
if(end){lc.textContent='';if(lo){le.querySelector('.lb-cov').src=lo.querySelector('.lp-book img').src;le.querySelector('.lb-t').innerHTML='Tu as vu '+np+' pages'+(lo.dataset.p>0?' sur '+lo.dataset.p:'')+'.<br><b>'+(lo.dataset.p>np?'Il te reste '+(lo.dataset.p-np)+' pages :':'La suite est dans le livre 📖')+'</b>';le.querySelector('.lb-sh').dataset.c=lo.dataset.c;lbEnd()}T('ApercuFin',{classe:lk})}
else{li.src=pg[pi];lb.classList.toggle('lb-ph',!pk[pi]&&!kc[pi]);lc.textContent=(pk[pi]?'📖 Page du livre · aperçu gratuit':kc[pi]?'🎁 Inclus avec ton livre':'📸 Photo réelle')+' · '+(pi+1)+' / '+pg.length}}
/* galerie : glisser, onglets extérieur/intérieur, points, compteur */
document.querySelectorAll('.gal-menu').forEach(function(a){a.onclick=function(e){var m=document.getElementById(a.getAttribute('href').slice(1));if(!m)return;e.preventDefault();m.scrollIntoView({behavior:'smooth',block:'start'});try{clarity('event','menu_'+a.closest('.lp-offer').dataset.c)}catch(x){}}});
document.querySelectorAll('.lp-gal').forEach(function(g){var c=g.querySelector('.lp-car'),sl=[].slice.call(c.children),ds=[].slice.call(g.querySelectorAll('.gal-dots i')),tb=[].slice.call(g.querySelectorAll('.gal-tabs button')),cn=g.querySelector('.gal-c'),k=g.closest('.lp-offer').dataset.c,seen=0;
function idx(){return c.clientWidth?Math.round(c.scrollLeft/c.clientWidth):0}
function go(i){i=Math.max(0,Math.min(sl.length-1,i));c.scrollTo({left:i*c.clientWidth,behavior:'smooth'})}
function upd(){var i=idx(),p=sl[i]&&sl[i].classList.contains('lp-pg');ds.forEach(function(d,j){d.classList.toggle('on',j===i)});cn.textContent=(i+1)+' / '+sl.length;
g.querySelector('.gal-p').disabled=i===0;g.querySelector('.gal-n').disabled=i===sl.length-1;tb.forEach(function(t){t.classList.toggle('on',(t.dataset.g==='p')===!!p)});
if(p&&!seen){seen=1;try{clarity('event','galerie_interieur_'+k)}catch(e){}}if(sl[i]&&sl[i].classList.contains('gal-k')&&!g._ks){g._ks=1;CE('galerie_atouts_'+k)}}
c.addEventListener('scroll',function(){clearTimeout(c._t);c._t=setTimeout(upd,60)},{passive:true});
tb.forEach(function(t){t.onclick=function(){go(+t.dataset.i)}});ds.forEach(function(d,j){d.onclick=function(){go(j)}});
g.querySelectorAll('.gal-chips button').forEach(function(b){b.onclick=function(){CE('etiquette_'+b.dataset.t+'_'+k);var a=b.dataset.m&&g.querySelector('.gal-menu');if(a){a.click();return}
var st=g.querySelector('.gal-stage'),r=st.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight)st.scrollIntoView({behavior:'smooth',block:'center'});go(+b.dataset.i);st.classList.remove('flash');void st.offsetWidth;st.classList.add('flash')}});
g.querySelector('.gal-p').onclick=function(){go(idx()-1)};g.querySelector('.gal-n').onclick=function(){go(idx()+1)};upd()});
document.querySelectorAll('.lp-offer').forEach(function(o){var g=o.querySelector('.lp-gal');if(!g)return;var to=function(e){if(e.target.closest('a'))return;e.preventDefault();g.scrollIntoView({behavior:'smooth',block:'start'});CE('voir_livre_'+o.dataset.c)};
o.querySelectorAll('.lp-info h2,.lp-info .lp-pts').forEach(function(x){x.addEventListener('click',to)})});
document.querySelectorAll('.lp-phb,.lp-pg').forEach(function(b){b.onclick=function(){var o=b.closest('.lp-offer'),its=[].slice.call(b.closest('.lp-strip,.lp-car').querySelectorAll('.lp-phb,.lp-pg'));lk=o.dataset.c;
pk=its.map(function(x){return x.classList.contains('lp-pg')});kc=its.map(function(x){return x.classList.contains('gal-k')});np=pk.filter(Boolean).length;phm=!np;pg=its.map(function(x){return x.dataset.full});pi=its.indexOf(b);lo=o;lbShow();
le.querySelector('.lb-more').href=o.querySelector('.lp-go').href;lbGo();lb.hidden=false;document.body.style.overflow='hidden';ovOpen(lbHide);
if(pk[pi]){T('Apercu',{classe:lk});shVC(o.dataset.s)}else{T('PhotosReelles',{classe:lk});try{clarity('event','photo_'+lk)}catch(e){}}}});
function lbHide(){var e=lb.classList.contains('at-end');lb.classList.remove('at-end');lb.hidden=true;document.body.style.overflow='';
/* fermé sur la dernière carte (✕, fond noir ou retour du téléphone) : on retrouve la même offre sur la page (prix, code, Commander) */
if(e&&lk){var f=document.getElementById('f-'+lk);if(f&&!toCpn(lo))setTimeout(function(){f.scrollIntoView({behavior:'smooth',block:'center'});f.classList.remove('flash');void f.offsetWidth;f.classList.add('flash')},60);if(f)CE('apercu_fin_ferme_'+lk)}}
/* Visiteur qui revient : remonter jusqu'au code -5 % (en haut de la carte d'achat), sous l'en-tête */
function toCpn(o){var c=o&&o.querySelector('.lp-cpn');if(!RET||!c||c.hidden)return false;setTimeout(function(){scrollTo({top:c.getBoundingClientRect().top+scrollY-76,behavior:'smooth'});c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash')},60);return true}function lbClose(){lbHide();ovDone(lbHide)}
/* Retour du téléphone : ferme la vidéo ou l'aperçu ouvert au lieu de quitter la page */
var ovl=null;try{history.scrollRestoration='manual'}catch(e){}
function ovOpen(c){if(ovl)return;ovl=c;try{history.pushState({ov:1},'',location.href)}catch(e){}}
function ovDone(c){if(ovl!==c)return;ovl=null;if(history.state&&history.state.ov)history.back()}
addEventListener('popstate',function(){if(!ovl){navCls();return}var c=ovl;ovl=null;c()});
li.addEventListener('click',function(e){var r=li.getBoundingClientRect();CE('visionneur_tap');(e.clientX<r.left+r.width/3?lb.querySelector('.lb-p'):lb.querySelector('.lb-n')).click()});
lb.querySelector('.lb-x').onclick=lbClose;lb.onclick=function(e){if(e.target===lb)lbClose()};
lb.querySelector('.lb-p').onclick=function(){pi=(pi+N()-1)%N();lbShow()};lb.querySelector('.lb-n').onclick=function(){pi=(pi+1)%N();lbShow()};
le.querySelector('.lb-more').addEventListener('click',function(e){T('PlusDetails',{classe:lk});if(toCard(lk))e.preventDefault()});
function shareData(k){var o=k&&document.getElementById('o-'+k),u=location.origin+'/offre/?utm_source=partage&utm_medium=ami&utm_content='+(k||'accueil')+(k?'#'+k:'');
return{u:u,t:'Chouf chnou l9it 👀 Kteb info '+(o?o.dataset.s:'2ème, 3ème w Bac')+' 📘👉'}}
/* Envoyer à un ami : menu Partager (feuille du téléphone) / WhatsApp / copier. Dans TikTok : copie seulement. */
function sCp(x){try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x).catch(function(){fb(x)});else fb(x)}catch(e){fb(x)}}
document.querySelectorAll('.lp-share').forEach(function(b){var lab=b.textContent,m=null,h=null;
function key(){return b.dataset.c||lk||''}
function ev(v){var k=key()||'accueil';T('Partage',{classe:k,via:v});try{window.clarity&&clarity('event','ami_'+v+'_'+k)}catch(e){}if(/whatsapp|ouvert|natif/.test(v))shOut(k,'ami')}
function full(){var d=shareData(key());return d.t+' '+d.u}
function hint(x){h.textContent=x;h.hidden=false}
function build(){m=document.createElement('div');m.className='lp-ask-m lp-ami-m';m.hidden=true;
m.innerHTML='<a class="ask-wa" target="_blank" rel="noopener">💬 WhatsApp</a><button type="button" class="ask-cp">🔗 Copier le lien</button><button type="button" class="ask-ot" hidden>📤 Partager… <small>(revient ici après)</small></button>';
h=document.createElement('p');h.className='lp-ask-h';h.hidden=true;b.after(m,h);
m.querySelector('.ask-wa').onclick=function(){ev('whatsapp')};
m.querySelector('.ask-ot').onclick=function(){var t=full();sCp(t);hint('📋 Message copié aussi : si seul le lien part, colle-le dans la conversation.');navigator.share({text:t}).then(function(){ev('envoye')},function(){});ev('natif')};
m.querySelector('.ask-cp').onclick=function(){var c=this;sCp(full());c.textContent='✅ Copié !';ev('copie');setTimeout(function(){c.textContent='🔗 Copier le lien'},3500)}}
b.onclick=function(){var t=full();
if(document.documentElement.classList.contains('in-tt')){sCp(t);b.textContent='✅ Lien copié ! Colle-le à ton ami';b.classList.add('done');ev('copie');setTimeout(function(){b.textContent=lab;b.classList.remove('done')},3500);return}
if(!m)build();
m.querySelector('.ask-wa').href='https://api.whatsapp.com/send?text='+encodeURIComponent(t);m.querySelector('.ask-ot').hidden=!navigator.share;
m.hidden=!m.hidden;if(!m.hidden)ev('menu')}});
function fb(u){var t=document.createElement('textarea');t.value=u;t.setAttribute('readonly','');t.style.position='fixed';t.style.top='0';t.style.opacity='0';t.style.fontSize='16px';document.body.appendChild(t);t.select();try{t.setSelectionRange(0,u.length)}catch(e){}try{document.execCommand('copy')}catch(e){}t.remove()}
/* bouton du visionneur : va directement à la boutique, avec la formule choisie dans la carte */
function lbGo(){var b=lb.querySelector('.lb-go'),g=lo&&lo.querySelector('.lp-go'),f=lo&&lo.querySelector('.fm-new');if(!g)return;b.href=g.href;if(g.dataset.value){b.dataset.value=g.dataset.value;b.dataset.fm=g.dataset.fm}var fm=g.dataset.fm||'',w=/pdfv$/.test(fm)?' le PDF + vidéo':/pdf$/.test(fm)?' le PDF':'';b.innerHTML='🛒 Commander'+w+(f&&f.textContent?' · <b>'+f.textContent+'</b>':(w?'':' ce livre'));var b2=le.querySelector('.lb-go2');b2.href=b.href;b2.innerHTML=b.innerHTML;if(b.dataset.value){b2.dataset.value=b.dataset.value;b2.dataset.fm=b.dataset.fm}}
lb.querySelector('.lb-go').addEventListener('click',function(){lbGo();T('VisionneurCommande',{classe:lk})});
le.querySelector('.lb-cpn').addEventListener('click',function(e){var b=e.target.closest('.lb-cpc');if(!b)return;fb(CPN);try{navigator.clipboard&&navigator.clipboard.writeText(CPN).catch(function(){})}catch(er){}
b.textContent='✅ Copié ! Appuie sur Commander puis colle-le';try{window.clarity&&clarity('event','coupon_copie_apercu_'+lk)}catch(er){}T('Coupon',{classe:lk,ou:'apercu'})});
le.querySelector('.lb-go2').addEventListener('click',function(){T('VisionneurCommande',{classe:lk,fin:1});CE('apercu_commande_'+lk)});
var vd=document.getElementById('lp-vd'),vv=vd.querySelector('video'),ve=vd.querySelector('.vd-end'),vk='';
/* Démo : prix et Commander de la formule choisie (même lien que la carte) ; « Changer de formule » seulement s'il y en a plusieurs */
function vdGo(o){var g=o.querySelector('.lp-go'),n=o.querySelector('.fm-new'),fp=o.querySelector('.fm-price'),c=ve.querySelector('.vd-cpn'),c0=o.querySelector('.lp-cpn'),v=n?parseFloat(n.textContent.replace(',','.')):0;
vd.querySelectorAll('.vd-cmd').forEach(function(b){b.href=g.href;['value','fm'].forEach(function(d){if(g.dataset[d])b.dataset[d]=g.dataset[d];else delete b.dataset[d]});b.innerHTML='🛒 Commander'+(v>0?' · <b>'+n.textContent+'</b>':'')});
ve.querySelector('.vd-n').textContent=o.querySelector('h2').textContent;ve.querySelector('.lb-pr').innerHTML=fp?fp.innerHTML:'';ve.querySelector('.vd-go').hidden=!o.querySelector('.fm button[data-v]');
var on=RET&&v>0&&c0&&!c0.hidden&&!!o.querySelector('.fm-cpn');c.hidden=!on;if(on)c.innerHTML='🎁 Avec ton code <b>'+CPN+'</b> : <b>'+(Math.round(v*95)/100).toFixed(1).replace('.',',')+'\u00a0DT</b><br><small>Colle-le dans « Code promo » avant de valider</small>'}
vd.querySelectorAll('.vd-cmd').forEach(function(b){b.addEventListener('click',function(){vv.pause();CE('demo_commande_'+vk);T('DemoCommande',{classe:vk})})});
function vdHide(){vv.pause();vd.hidden=true;document.body.style.overflow=''}function vdClose(){vdHide();ovDone(vdHide)}
document.querySelectorAll('.lp-play').forEach(function(b){b.onclick=function(){var o=b.closest('.lp-offer');vk=o.dataset.c;vdGo(o);CE('demo_'+vk);ve.hidden=true;vd.classList.remove('at-end');
if(vv.getAttribute('src')!==b.dataset.v){vv.poster=b.dataset.poster;vv.src=b.dataset.v}else vv.currentTime=0;vd.hidden=false;document.body.style.overflow='hidden';ovOpen(vdHide);
var pr=vv.play();if(pr&&pr.catch)pr.catch(function(){});T('Demo',{classe:vk});shVC(o.dataset.s)}});
vv.addEventListener('ended',function(){ve.hidden=false;vd.classList.add('at-end');CE('demo_fin_'+vk);T('DemoFin',{classe:vk})});
vd.querySelector('.vd-x').onclick=vdClose;vd.onclick=function(e){if(e.target===vd)vdClose()};
vd.querySelectorAll('.vd-go').forEach(function(b){b.onclick=function(){vdClose();toCard(vk)}});
vd.querySelector('.vd-rj').onclick=function(){ve.hidden=true;vd.classList.remove('at-end');vv.currentTime=0;vv.play()};
addEventListener('keydown',function(e){if(!vd.hidden&&e.key==='Escape')vdClose()});
addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')lbClose();if(e.key==='ArrowRight')lb.querySelector('.lb-n').click();if(e.key==='ArrowLeft')lb.querySelector('.lb-p').click()});
var sx=0;lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});lb.addEventListener('touchend',function(e){var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)(d<0?lb.querySelector('.lb-n'):lb.querySelector('.lb-p')).click()});
/* Rappel « choisis ta classe » : après NUDGE secondes visibles sans choix, ou quand on descend sous les classes sans choisir */
(function(){var NUDGE=30,rem=document.getElementById('lp-rem'),grid=document.getElementById('classes'),step=document.querySelector('.lp-hero .lp-step'),off=false,seen=0,shown=false;
var CL=function(n){try{window.clarity&&clarity('event',n)}catch(e){}};
var chosen=function(){return document.body.classList.contains('lp-chosen')};
var gridOut=function(){var r=grid.getBoundingClientRect();return r.bottom<60};
function wiggle(){[grid,step].forEach(function(x){if(!x)return;x.classList.remove('nudge');void x.offsetWidth;x.classList.add('nudge')});setTimeout(function(){grid.classList.remove('nudge');step&&step.classList.remove('nudge')},2600)}
function up(v){if(v&&!shown){shown=true;CL('rappel_classe_vu')}rem.classList.toggle('up',!!v)}
function check(){if(off||chosen()){up(false);return}up(gridOut())}
addEventListener('scroll',check,{passive:true});
var t=setInterval(function(){if(off||chosen()){clearInterval(t);return}if(document.hidden)return;if(++seen<NUDGE)return;clearInterval(t);
if(gridOut())up(true);else{wiggle();CL('rappel_classe_vu')}},1000);
rem.querySelectorAll('.lp-rem-c').forEach(function(b){b.onclick=function(){var k=b.dataset.c,c=document.querySelector('.lp-cls[data-c="'+k+'"]');CL('rappel_classe_clic');CL('rappel_'+k);up(false);if(c)c.click()}});
rem.querySelector('.lp-rem-x').onclick=function(){off=true;up(false)};
var ar=document.querySelector('.lp-hero .lp-ar');if(ar)ar.addEventListener('click',function(){if(chosen())return;CL('titre_tap');wiggle()});
document.querySelectorAll('.lp-cls').forEach(function(b){b.addEventListener('click',function(){up(false)})})})();
var h=location.hash.slice(1);if(h&&document.getElementById('o-'+h)){warm(h);show(h,false);/* lien direct vers une classe : on ouvre directement l'étape 2 */var y0=-1,go=function(){if(cur){/* ?formule : boutons « Commander » du site, droit sur la carte des formules */var fc=/[?&]formule=/.test(location.search)&&document.getElementById('f-'+h);if(fc)fc.scrollIntoView({block:'center'});else cur.scrollIntoView({block:'start'});y0=scrollY}};requestAnimationFrame(go);addEventListener('load',function(){setTimeout(function(){if(scrollY===y0)go()},50)},{once:true})}
else{var m=ls.g('sh-cls');if(m&&document.getElementById('o-'+m)){warm(m);show(m,false,1);var nb=document.createElement('button'),nw=document.createElement('b');nb.type='button';nb.className='lp-back';nw.textContent=cur.dataset.s;
nb.append('👋 Re-bonjour ! Ton livre ',nw,' est juste en dessous ↓');nb.onclick=function(){CE('retour_clic');if(cur)cur.scrollIntoView({behavior:'smooth',block:'start'})};var sp=document.querySelector('.lp-hero .lp-step');if(sp)sp.style.display='none';document.getElementById('classes').before(nb)}}})();"""
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": "Choisis ta classe – livres Sahalha", "url": f"{BASE}/{path}", "inLanguage": "fr-TN"}
    body = f"""{nav(path)}
<main data-clarity-unmask="true" id="main" class="lp">
<section class="lp-hero"><div class="wrap">
<p class="lp-ar">تقرا ولا تعرف شكون يقرا؟ 🎓<br><span>إختار القسم، و شوف كيفاه تسلكها في الانفو</span></p>
<h1>Informatique : <em>ton livre, ta classe</em></h1>
<p class="lp-step">Étape 1 sur 2 · 👇 Choisis la classe</p>
<div id="classes" class="lp-grid">{grid}</div>
{f'<p class="lp-promo lp-promo-h">🔥 {promo}</p>' + (f'<p class="lp-cd" data-fin="{fin}" hidden></p>' if fin else lim) if promo else ''}<div class="lp-friend">Un(e) ami(e) galère en info ? 🎓<button type="button" class="lp-share" data-c="">📲 Envoie-lui le livre</button></div>{trust}
</div></section>
<div class="wrap">{panels}</div>
<section class="lp-faq"><div class="wrap"><h2>Questions fréquentes</h2><div class="ch-faq">{faq_html}</div>
<p class="lp-wa"><a class="btn" href="{WA_DIRECT}" target="_blank" rel="noopener">💬 Une question ? WhatsApp</a></p></div></section>
</main>
<div id="lp-lb" class="lp-lb" hidden><button type="button" class="lb-x" aria-label="Fermer">✕</button><button type="button" class="lb-p" aria-label="Page précédente">‹</button><img alt="Page du livre"><button type="button" class="lb-n" aria-label="Page suivante">›</button><div class="lb-end" hidden><img class="lb-cov" alt="Couverture du livre" width="600" height="800"><p class="lb-t"></p><ul class="lb-inc"></ul><p class="lb-pr"></p><p class="lb-nt">💵 Tu paies à la livraison · 🚚 Livraison gratuite</p><div class="lb-cpn" hidden></div><a class="btn btn-main lb-go2" target="_blank" rel="noopener">🛒 Commander</a><a class="lb-more" target="_blank" rel="noopener">👀 Plus de détails</a><button type="button" class="lp-share lb-sh">📲 Envoyer à un ami</button></div><p class="lb-c"></p><a class="btn btn-main lb-go" target="_blank" rel="noopener">{"🛒 Commander" if promo else "💰 Voir les prix"}</a></div>
<div id="lp-vd" class="lp-vd" hidden><button type="button" class="vd-x" aria-label="Fermer la vidéo">✕</button><video playsinline controls preload="none"></video><div class="vd-end" hidden><p><b>Tu as vu la démo 👀</b><br><span class="vd-n"></span></p><p class="lb-pr"></p><p class="lb-nt">💵 Tu paies à la livraison · 🚚 Livraison gratuite</p><p class="vd-cpn" hidden></p><a class="btn btn-main vd-cmd" target="_blank" rel="noopener">🛒 Commander</a><button type="button" class="vd-re vd-go">Changer de formule</button><button type="button" class="vd-re vd-rj">↺ Revoir la vidéo</button></div><a class="btn btn-main vd-cmd vd-go2" target="_blank" rel="noopener">🛒 Commander</a></div>
<div id="lp-rem" class="lp-sbar lp-rem" role="region" aria-label="Choix de la classe"><span class="lp-rem-t"><b>👇 Choisis la classe</b><small>pour voir le livre et l'offre</small></span><button type="button" class="lp-rem-x" aria-label="Fermer le rappel">✕</button><div class="lp-rem-g"><button type="button" class="lp-rem-c" data-c="2sc"><b>2ème</b>Sc</button><button type="button" class="lp-rem-c" data-c="2info"><b>2ème</b>Info</button><button type="button" class="lp-rem-c" data-c="3sc"><b>3ème</b>Sc</button><button type="button" class="lp-rem-c" data-c="3info"><b>3ème</b>Info</button><button type="button" class="lp-rem-c" data-c="bac"><b>Bac</b>Sc</button><button type="button" class="lp-rem-c" data-c="baceco"><b>Bac</b>Éco</button></div></div>
<div id="lp-sbar" class="lp-sbar"><span><b>Livre</b><small>{"🔥 " + promo.split(" sur")[0] + " · Livraison gratuite" if promo else "Livraison gratuite"}</small></span><a class="btn btn-main" href="#" target="_blank" rel="noopener">{"🛒 Commander" if promo else "💰 Voir les prix"}</a></div>
<script>{js}</script>"""
    page = head("Livres Sahalha : choisis ta classe | Informatique lycée", "Choisis ta classe (2ème, 3ème, Bac) et découvre ton livre Sahalha d'informatique : cours, séries et corrections. Livraison gratuite, paiement à la livraison.", path, "livre informatique tunisie, livre algorithme bac", ld, robots="noindex", inline_css=True) + body + footer()
    fast = ('<link rel="preconnect" href="https://sahalha-teshel.converty.shop">\n'
            + "".join(f'<link rel="preload" href="/assets/fonts/{f}.woff2" as="font" type="font/woff2" crossorigin>\n'
                      for f in ("tajawal-arabic-700-normal", "tajawal-arabic-500-normal", "poppins-latin-800-normal")))
    return page.replace("<head>", "<head>\n" + fast, 1)

write("index.html", home())
for c in CLASSES: write(c["slug"] + "/index.html", class_page(c))
if CHAPS:
    write("chapitres/index.html", chapters_index())
    for ch in CHAPS: write("chapitres/" + ch["slug"] + "/index.html", chapter_page(ch))
    write("informatique-lycee-tunisie/index.html", guide_page())
    write("traducteur-algorithme-python/index.html", trad_page())
    write(ECO_PATH + "index.html", eco_page())
    write(QT_PATH + "index.html", qt_page())
    write(ALGO_PATH + "index.html", algo_page())
urls = [BASE + "/"] + [f"{BASE}/{c['slug']}/" for c in CLASSES] + [f"{BASE}/qui-est-akram/", f"{BASE}/confidentialite/"] + ([f"{BASE}/informatique-lycee-tunisie/", f"{BASE}/chapitres/", f"{BASE}/traducteur-algorithme-python/", f"{BASE}/{ECO_PATH}", f"{BASE}/{QT_PATH}", f"{BASE}/{ALGO_PATH}"] + [f"{BASE}/chapitres/{ch['slug']}/" for ch in CHAPS] if CHAPS else [])
# lastmod : la date ne change que si le contenu visible de la page (<main>) change, sinon Google ignore ces dates
_LMP = os.path.join(OUT, "content", "lastmod.json")
_LM = json.load(open(_LMP, encoding="utf-8")) if os.path.exists(_LMP) else {}
def _lastmod(u):
    f = os.path.join(OUT, u[len(BASE):].lstrip("/"), "index.html")
    try: m = re.search(r"<main.*?</main>", open(f, encoding="utf-8").read(), re.S); h = hashlib.md5((m.group(0) if m else "").encode("utf-8")).hexdigest()[:12]
    except OSError: return TODAY
    key = u[len(BASE):] or "/"
    if _LM.get(key, [None])[0] != h: _LM[key] = [h, TODAY]
    return _LM[key][1]
_sm = "".join(f"  <url><loc>{u}</loc><lastmod>{_lastmod(u)}</lastmod></url>\n" for u in urls)
write("content/lastmod.json", json.dumps(dict(sorted(_LM.items())), ensure_ascii=False, indent=1) + "\n")
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + _sm + "</urlset>\n")
# llms.txt : résumé du site pour les assistants IA (ChatGPT, Perplexity, Copilot…), liste des pages utiles
_ll = ["# Sahalha Teshel (تسهال مع أكرم)", "",
       "> Cours gratuits d'informatique pour les lycéens tunisiens, de la 2ème année secondaire au Bac : algorithmique et programmation Python (2ème, 3ème, Bac Math, Sciences expérimentales, Technique, 3ème Sciences de l'informatique), Access et Pandas pour le Bac Économie et Gestion. Par Akram Taktak. En français, avec des vidéos en tunisien.", "",
       "Chaque cours donne l'explication, l'algorithme et le programme Python côte à côte, un exemple déroulé pas à pas, les pièges fréquents et un exercice corrigé. Les fiches de révision PDF sont gratuites. Les livres Sahalha (imprimés, PDF inclus) contiennent les séries d'exercices et les sujets du Bac corrigés.", "",
       "## Par classe"] + [f"- [{c['short']}]({BASE}/{c['slug']}/): {c.get('meta') or c['desc']}" for c in CLASSES] + [
       "", "## Guide", f"- [Informatique au lycée en Tunisie]({BASE}/informatique-lycee-tunisie/): le programme classe par classe, les cours, les fiches et les livres",
       f"- [Algorithme et programmation au lycée en Tunisie]({BASE}/{ALGO_PATH}): les cours d'algorithme et de Python, section scientifique et section informatique, avec exemples et exercices corrigés",
       f"- [Tous les cours]({BASE}/chapitres/): les {len(CHAPS)} cours, avec recherche et filtre par classe", f"- [Traducteur Algorithme ⇄ Python]({BASE}/traducteur-algorithme-python/): convertit un algorithme en Python et un programme Python en algorithme (avec TDO), selon les conventions du lycée tunisien, et explique les erreurs", f"- [Sujet blanc Bac Éco : Access et Pandas]({BASE}/{ECO_PATH}): exercices interactifs du Bac Économie et Gestion, l'élève remplit la grille d'une requête Access ou écrit du code Pandas et l'outil corrige ; 2 sujets avec corrections", f"- [Bac pratique : Qt Designer et Python]({BASE}/{QT_PATH}): sujet blanc interactif du Bac Math, Sciences expérimentales et Technique, l'élève crée l'interface, écrit le programme Python et lance son application dans le navigateur ; note sur 20 et correction", "", "## Cours"] + [
       f"- [{ch['h1']}]({BASE}/chapitres/{ch['slug']}/): " + re.sub(r"\[\[[a-z0-9-]+\|([^\]]+)\]\]", r"\1", ch.get("bref") or ch["desc"]) for ch in CHAPS] + [
       "", "## Auteur", f"- [Akram Taktak]({BASE}/qui-est-akram/): créateur de Sahalha, senior data scientist, formateur Python, Excel et Access, plus de 1000 élèves formés", "", "## Liens", f"- [YouTube]({YT})", f"- [TikTok]({TIKTOK})", f"- [Facebook]({FB})", f"- [Instagram]({IG})"]
write("llms.txt", "\n".join(_ll) + "\n")
INDEXNOW_KEY = "94aab8db6f382271bf7f52a5c6bcb62b"  # clé IndexNow (Bing) : fichier public, pas un secret
write(f"{INDEXNOW_KEY}.txt", INDEXNOW_KEY)
write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {BASE}/sitemap.xml\n")
write("404.html", head("Page introuvable | Sahalha", "Page introuvable", "404.html", "sahalha", {"@context":"https://schema.org","@type":"WebPage","name":"404"}, robots="noindex") + nav("") + '<main data-clarity-unmask="true" id="main"><section class="hero phero"><div class="wrap" style="display:block"><h1>Oups, page introuvable</h1><p class="lead">Retourne à l\'accueil pour choisir ta classe.</p><div class="btns"><a class="btn btn-main" href="/">← Accueil</a></div></div></section></main>' + footer())
write("confidentialite/index.html", legal_page())
write("qui-est-akram/index.html", akram_page())
# Version de la page /offre/ : si un visiteur revient sur une copie périmée (onglet TikTok resté ouvert,
# cache du téléphone), la page le voit et se recharge toute seule une fois.
_lp = landing_page().replace("</body>", """<script>(function(){var B="__LPV__",K="lpv-rl",h=0;
/* adresse propre : on retire le _v ajouté pour forcer la nouvelle version */try{if(/[?&]_v=/.test(location.search)){var c=new URL(location.href);c.searchParams.delete('_v');history.replaceState(history.state,'',c.href)}}catch(e){}
function chk(){fetch("/offre/v.txt?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(v){v=v.trim();if(!v||v===B)return;var t=+(sessionStorage.getItem(K)||0);if(Date.now()-t<600000)return;sessionStorage.setItem(K,Date.now());try{var u=new URL(location.href);u.searchParams.set('_v',v);location.replace(u.href)}catch(e){location.reload()}}).catch(function(){})}
window.addEventListener("pageshow",chk);
document.addEventListener("visibilitychange",function(){if(document.hidden){h=Date.now();return}if(h&&Date.now()-h>1800000)chk()})})()</script>
</body>""", 1)
_lpv = hashlib.md5(_lp.encode("utf-8")).hexdigest()[:10]
write("offre/index.html", _lp.replace("__LPV__", _lpv))
write("offre/v.txt", _lpv + "\n")
write(".nojekyll", "")
print("OK", BASE)
