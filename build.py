#!/usr/bin/env python3
"""Gera index.html (PT) e en.html (EN), já com todo o texto, metadados e JSON-LD de cada idioma,
a partir de index.template.html + lang.js. Uso: python3 build.py . (não é publicado no site)."""
import json, re, sys, html, pathlib

root = pathlib.Path(sys.argv[1])
src = (root / "lang.js").read_text(encoding="utf-8")
body = src[src.index("window.I18N =") + len("window.I18N ="):].strip().rstrip(";")
body = re.sub(r'^\s{2}(pt|en): \{', r'"\1": {', body, flags=re.M)
data = json.loads(body)
BASE = "https://wrungo74-creator.github.io/ApexDigitalMZN/"
PAGES = {"pt": ("index.html", BASE, "pt_PT", "en_US"), "en": ("en.html", BASE + "en.html", "en_US", "pt_PT")}
tpl0 = (root / "index.template.html").read_text(encoding="utf-8")

def attr(v):
    return html.escape(v, quote=True)

def jsonld(d):
    org = {
        "@type": "ProfessionalService",
        "@id": BASE + "#organization",
        "name": "Apex Digital",
        "url": BASE,
        "logo": BASE + "apex-mark.png",
        "image": BASE + "og-image.jpg",
        "description": d["meta.schemaDesc"],
        "telephone": "+258843838675",
        "email": "apexdigital504@gmail.com",
        "areaServed": [{"@type": "Country", "name": "Moçambique" if d is data["pt"] else "Mozambique"}],
        "availableLanguage": ["pt", "en"],
        "contactPoint": [{"@type": "ContactPoint", "contactType": "customer service", "telephone": "+258843838675",
                          "email": "apexdigital504@gmail.com", "availableLanguage": ["pt", "en"]}],
        "sameAs": ["https://www.instagram.com/apexdigital.mz", "https://www.facebook.com/profile.php?id=61597242660320"],
        "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Apex Digital", "itemListElement": [
            {"@type": "Offer", "itemOffered": {"@type": "Service", "name": d[k]}} for k in ("s1.title", "s2.title", "s3.title", "s4.title")]},
    }
    site = {"@type": "WebSite", "@id": BASE + "#website", "url": BASE, "name": "Apex Digital",
            "inLanguage": ["pt", "en"], "publisher": {"@id": BASE + "#organization"}}
    doc = {"@context": "https://schema.org", "@graph": [org, site]}
    return '<script type="application/ld+json">\n  ' + json.dumps(doc, ensure_ascii=False, indent=2).replace("\n", "\n  ").replace("</", "<\\/") + "\n  </script>"

def render(lang):
    fname, url, loc, alt = PAGES[lang]
    d = data[lang]
    tpl = tpl0
    tpl = tpl.replace("@@LANG@@", lang).replace("@@URL@@", url).replace("@@OGLOCALE@@", loc).replace("@@OGALT@@", alt).replace("@@JSONLD@@", jsonld(d))
    tpl = re.sub(r"\{\{list:([\w.]+)\}\}", lambda m: "".join(f"<li>{html.escape(i)}</li>" for i in d[m.group(1)]), tpl)
    tpl = re.sub(r'(\w[\w-]*)="\{\{([\w.]+)\}\}"', lambda m: f'{m.group(1)}="{attr(d[m.group(2)])}"', tpl)
    def repl_text(m):
        v = d[m.group(1)]
        return v if "<" in v else html.escape(v, quote=False)
    tpl = re.sub(r"\{\{([\w.]+)\}\}", repl_text, tpl)
    # botão do idioma activo
    tpl = tpl.replace('data-lang="pt" aria-pressed="true"', 'data-lang="pt" aria-pressed="%s"' % str(lang == "pt").lower())
    tpl = tpl.replace('data-lang="en" aria-pressed="false"', 'data-lang="en" aria-pressed="%s"' % str(lang == "en").lower())
    missing = re.findall(r"\{\{[^}]+\}\}|@@\w+@@", tpl)
    assert not missing, missing
    (root / fname).write_text(tpl, encoding="utf-8")
    return tpl

for lg in ("pt", "en"):
    tpl = render(lg)

used = set(re.findall(r'data-i18n(?:-html|-list|-aria|-placeholder|-content)?="([\w.]+)"', tpl))
for lang in ("pt", "en"):
    gone = sorted(k for k in used if k not in data[lang])
    assert not gone, (lang, gone)
assert set(data["pt"]) == set(data["en"]), set(data["pt"]) ^ set(data["en"])
print("ok:", len(used), "chaves usadas;", len(data["pt"]), "textos por idioma; geradas index.html e en.html")
