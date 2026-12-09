#!/usr/bin/env python3
"""Gera index.html (em português, para SEO e para quem não tem JavaScript)
a partir de index.template.html + lang.js. Não é publicado no site."""
import json, re, sys, html, pathlib

root = pathlib.Path(sys.argv[1])
src = (root / "lang.js").read_text(encoding="utf-8")
body = src[src.index("window.I18N =") + len("window.I18N ="):].strip().rstrip(";")
body = re.sub(r'^\s{2}(pt|en): \{', r'"\1": {', body, flags=re.M)
data = json.loads(body)
pt = data["pt"]

tpl = (root / "index.template.html").read_text(encoding="utf-8")

def attr(v):
    return html.escape(v, quote=True)

def repl_list(m):
    return "".join(f"<li>{html.escape(i)}</li>" for i in pt[m.group(1)])

tpl = re.sub(r"\{\{list:([\w.]+)\}\}", repl_list, tpl)

# valores dentro de atributos (content="..." / placeholder="..." / aria-label="...")
tpl = re.sub(r'(\w[\w-]*)="\{\{([\w.]+)\}\}"', lambda m: f'{m.group(1)}="{attr(pt[m.group(2)])}"', tpl)
# texto
def repl_text(m):
    k = m.group(1)
    v = pt[k]
    return v if "<" in v else html.escape(v, quote=False)
tpl = re.sub(r"\{\{([\w.]+)\}\}", repl_text, tpl)

missing = re.findall(r"\{\{[^}]+\}\}", tpl)
assert not missing, missing
(root / "index.html").write_text(tpl, encoding="utf-8")

# verificação: todas as chaves usadas existem nos dois idiomas
used = set(re.findall(r'data-i18n(?:-html|-list|-aria|-placeholder|-content)?="([\w.]+)"', tpl))
for lang in ("pt", "en"):
    gone = sorted(k for k in used if k not in data[lang])
    assert not gone, (lang, gone)
assert set(data["pt"]) == set(data["en"]), set(data["pt"]) ^ set(data["en"])
print("ok:", len(used), "chaves usadas;", len(pt), "textos por idioma")
