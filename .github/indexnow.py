"""Après chaque reconstruction : signale à Bing (IndexNow) les pages qui ont changé.
Ne fait jamais échouer le workflow."""
import glob, json, re, subprocess, sys, urllib.request

BASE = "https://sahalha.tn"
try:
    key = next(f[:-4] for f in glob.glob("*.txt")
               if re.fullmatch(r"[0-9a-f]{32}\.txt", f) and open(f).read().strip() == f[:-4])
    in_sitemap = set(re.findall(r"<loc>([^<]+)</loc>", open("sitemap.xml", encoding="utf-8").read()))
    rng = sys.argv[1] if len(sys.argv) > 1 else "HEAD~1..HEAD"
    changed = subprocess.run(["git", "diff", "--name-only", rng], capture_output=True, text=True, check=True).stdout.split()
    urls = sorted({BASE + "/" + f[:-len("index.html")] for f in changed if f.endswith("index.html")} & in_sitemap)
    if not urls:
        print("IndexNow : aucune page du sitemap n'a changé"); sys.exit(0)
    body = json.dumps({"host": "sahalha.tn", "key": key, "keyLocation": f"{BASE}/{key}.txt", "urlList": urls}).encode()
    if "--dry" in sys.argv:
        print("IndexNow (test) :", *urls, sep="\n  "); sys.exit(0)
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    print("IndexNow :", urllib.request.urlopen(req, timeout=30).status, f"({len(urls)} pages)", *urls, sep="\n  ")
except SystemExit:
    raise
except Exception as e:
    print("IndexNow : non envoyé –", e)
