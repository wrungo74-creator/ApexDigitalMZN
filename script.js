/* =========================================================
   APEX DIGITAL — script.js
   Depende de lang.js (textos PT/EN).
   ========================================================= */
"use strict";

/* ---------- 1. Contactos (editar aqui) ----------
   Deixa "" enquanto não tiveres o contacto: o site mostra "em breve".
   Quando preencheres, o email e as redes sociais aparecem
   automaticamente na secção de contactos e no rodapé. */
const CONTACT = {
  whatsapp: "258876838675",   // WhatsApp (mensagens do formulário)
  calls: "258843838675",      // número para chamadas
  email: "apexdigital504@gmail.com",
  instagram: "https://www.instagram.com/apexdigital.mz",
  facebook: "https://www.facebook.com/profile.php?id=61597242660320"
};

const DEFAULT_LANG = "pt";
const SUPPORTED = ["pt", "en"];

/* ---------- 2. Utilitários ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const waUrl = (message) => `https://wa.me/${CONTACT.whatsapp}` + (message ? `?text=${encodeURIComponent(message)}` : "");

let currentLang = DEFAULT_LANG;
const t = (key) => {
  const dict = (window.I18N && window.I18N[currentLang]) || {};
  const fallback = (window.I18N && window.I18N[DEFAULT_LANG]) || {};
  return key in dict ? dict[key] : (fallback[key] !== undefined ? fallback[key] : key);
};

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (text !== undefined) node.textContent = text;
  return node;
}

function trapFocus(container, event) {
  if (event.key !== "Tab") return;
  const items = $$(FOCUSABLE, container).filter((n) => n.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

/* ---------- 3. Arranque ---------- */
document.addEventListener("DOMContentLoaded", () => {
  $$("[data-year]").forEach((n) => { n.textContent = new Date().getFullYear(); });
  initLanguage();
  initIntro();
  initHeader();
  initMobileMenu();
  initReveal();
  initActiveNav();
  initServiceButtons();
  initPortfolioFilters();
  initProjectDialog();
  initGallery();
  initForm();
  initWhatsAppFloat();
  renderContacts();
});

/* ---------- 4. Idiomas ---------- */
function initLanguage() {
  // Cada idioma tem a sua página: index.html (PT) e en.html (EN). O idioma vem do <html lang>.
  const pageLang = SUPPORTED.includes(document.documentElement.lang) ? document.documentElement.lang : DEFAULT_LANG;
  const PAGES = { pt: "./", en: "en.html" };

  $$("[data-lang]").forEach((btn) => btn.addEventListener("click", () => {
    const target = btn.dataset.lang;
    if (target === pageLang) return;
    try { localStorage.setItem("apex-lang", target); } catch (e) { /* ignora */ }
    window.location.href = PAGES[target] + window.location.hash;
  }));

  setLanguage(pageLang);
}

function setLanguage(lang) {
  if (!SUPPORTED.includes(lang) || !window.I18N) return;
  currentLang = lang;
  document.documentElement.lang = lang;

  $$("[data-i18n]").forEach((n) => { n.textContent = t(n.dataset.i18n); });
  $$("[data-i18n-html]").forEach((n) => { n.innerHTML = t(n.dataset.i18nHtml); });
  $$("[data-i18n-list]").forEach((ul) => {
    const items = t(ul.dataset.i18nList);
    ul.replaceChildren(...items.map((text) => el("li", {}, text)));
  });
  $$("[data-i18n-aria]").forEach((n) => n.setAttribute("aria-label", t(n.dataset.i18nAria)));
  $$("[data-i18n-placeholder]").forEach((n) => n.setAttribute("placeholder", t(n.dataset.i18nPlaceholder)));
  $$("[data-i18n-content]").forEach((n) => n.setAttribute("content", t(n.dataset.i18nContent)));

  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));

  // Elementos cujo texto depende do estado
  updateMenuLabel();
  $$(".field-error[data-err-key]").forEach((p) => { p.textContent = t(p.dataset.errKey); });
  const contactWa = $("#contact-wa");
  if (contactWa) contactWa.href = waUrl(t("wa.hello"));
  const floatWa = $("#whatsapp-float");
  if (floatWa) floatWa.href = waUrl(t("wa.hello"));
  const dialog = $("#project-dialog");
  if (dialog && dialog.dataset.project) fillProjectDialog(dialog.dataset.project);
  const gal = $("#gallery-dialog");
  if (gal && gal.open) fillGallery();
  renderContacts();
}

/* ---------- 5. Cabeçalho ---------- */
function initHeader() {
  const header = $("#site-header");
  const bar = $("#scroll-progress");
  if (!header) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    if (bar) bar.style.transform = `scaleX(${progress})`;
    header.classList.toggle("is-compact", window.scrollY > 40);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
}

/* ---------- 6. Menu móvel ---------- */
function updateMenuLabel() {
  const toggle = $("#menu-toggle");
  if (!toggle) return;
  const open = toggle.getAttribute("aria-expanded") === "true";
  toggle.setAttribute("aria-label", t(open ? "menu.close" : "menu.open"));
}

function initMobileMenu() {
  const toggle = $("#menu-toggle");
  const menu = $("#mobile-menu");
  if (!toggle || !menu) return;

  const setOpen = (open, { returnFocus = true } = {}) => {
    toggle.setAttribute("aria-expanded", String(open));
    updateMenuLabel();
    menu.hidden = !open;
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("no-scroll", open);
    if (open) { const first = $("a", menu); if (first) first.focus(); }
    else if (returnFocus) toggle.focus();
  };

  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  $$("a", menu).forEach((link) => link.addEventListener("click", () => setOpen(false, { returnFocus: false })));

  document.addEventListener("keydown", (event) => {
    if (menu.hidden) return;
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "Tab") {
      const items = [toggle, ...$$(FOCUSABLE, menu)];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  window.matchMedia("(min-width: 1024px)").addEventListener("change", (mq) => {
    if (mq.matches && !menu.hidden) setOpen(false, { returnFocus: false });
  });
}

/* ---------- 7. Animações de entrada ---------- */
function initReveal() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window) || reducedMotion.matches) {
    items.forEach((n) => n.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach((n) => {
    const siblings = n.parentElement ? $$(":scope > .reveal", n.parentElement) : [];
    const index = siblings.indexOf(n);
    if (index > 0) n.style.transitionDelay = `${Math.min(index, 4) * 70}ms`;
    io.observe(n);
  });
}

/* ---------- 8. Link activo na navegação ---------- */
function initActiveNav() {
  const links = $$('.main-nav a, .mobile-menu a[href^="#"]:not(.btn)');
  const sections = ["inicio", "servicos", "portfolio", "sobre", "contacto"].map((id) => document.getElementById(id)).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => {
        const active = a.getAttribute("href") === `#${entry.target.id}`;
        a.classList.toggle("is-active", active);
        if (active) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => io.observe(s));
}

/* ---------- 9. Botões "Solicitar orçamento" dos serviços ---------- */
function initServiceButtons() {
  $$("[data-quote]").forEach((btn) => btn.addEventListener("click", () => {
    const select = $("#f-service");
    if (select) select.value = btn.dataset.quote;
    const contact = $("#contacto");
    if (contact) contact.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
    const name = $("#f-name");
    if (name) window.setTimeout(() => name.focus({ preventScroll: true }), reducedMotion.matches ? 0 : 650);
  }));
}

/* ---------- 10. Portefólio: filtros ---------- */
function initPortfolioFilters() {
  const buttons = $$(".pf-filter");
  const cards = $$("#pf-grid .pf-card");
  const empty = $("#pf-empty");
  buttons.forEach((btn) => btn.addEventListener("click", () => {
    const filter = btn.dataset.filter;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    let visible = 0;
    cards.forEach((card) => {
      const show = filter === "all" || card.dataset.cat === filter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (empty) empty.hidden = visible > 0;
  }));
}

/* ---------- 11. Janela de projecto ---------- */
const PROJECT_BADGES = { p2: "pf.badgeOwn", p3: "pf.badgeConcept" };
let lastTrigger = null;

/* Galeria de flyers: para acrescentar um flyer, copia os ficheiros .webp para o repositório,
   acrescenta uma linha aqui e as chaves pf.fN.title / pf.fN.desc em lang.js (PT e EN). */
const FLYERS = [
  { img: "flyer-urban-district.webp", key: "pf.f1" },
  { img: "flyer-aroma-cafe.webp", key: "pf.f2" },
  { img: "flyer-dripstore.webp", key: "pf.f3" }
];
let galIndex = 0;

function fillGallery() {
  const f = FLYERS[galIndex];
  const img = $("#gal-img");
  img.src = f.img;
  img.alt = `${t("pf.galAlt")}: ${t(f.key + ".title")}`;
  $("#gal-title").textContent = t(f.key + ".title");
  $("#gal-desc").textContent = t(f.key + ".desc");
  $("#gal-count").textContent = `${galIndex + 1} / ${FLYERS.length}`;
  FLYERS.forEach((x, i) => { if (Math.abs(i - galIndex) === 1) new Image().src = x.img; });
}

function initGallery() {
  const dialog = $("#gallery-dialog");
  if (!dialog) return;
  const go = (d) => { galIndex = (galIndex + d + FLYERS.length) % FLYERS.length; fillGallery(); };
  const close = () => { if (typeof dialog.close === "function" && dialog.open) dialog.close(); else dialog.removeAttribute("open"); };
  $$("[data-gallery]").forEach((btn) => btn.addEventListener("click", () => {
    lastTrigger = btn;
    galIndex = 0;
    fillGallery();
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    document.body.classList.add("no-scroll");
    $(".dialog-close", dialog).focus();
  }));
  $("#gal-prev").addEventListener("click", () => go(-1));
  $("#gal-next").addEventListener("click", () => go(1));
  $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", close));
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "ArrowRight") go(1);
    else trapFocus(dialog, e);
  });
  let x0 = null;
  const fig = $(".gal-fig", dialog);
  fig.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  fig.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("no-scroll");
    if (lastTrigger) lastTrigger.focus();
  });
}

function fillProjectDialog(id) {
  $("#project-badge").textContent = t(PROJECT_BADGES[id] || "pf.badgeDemo");
  $("#project-title").textContent = t(`pf.${id}.title`);
  $("#project-desc").textContent = t(`pf.${id}.desc`);
}

function initProjectDialog() {
  const dialog = $("#project-dialog");
  if (!dialog) return;
  const close = () => { if (typeof dialog.close === "function" && dialog.open) dialog.close(); else dialog.removeAttribute("open"); };

  $$("[data-project]").forEach((btn) => btn.addEventListener("click", () => {
    if (!btn.dataset.project || btn.tagName === "DIALOG") return;
    lastTrigger = btn;
    dialog.dataset.project = btn.dataset.project;
    fillProjectDialog(btn.dataset.project);
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    document.body.classList.add("no-scroll");
    const closeBtn = $(".dialog-close", dialog);
    if (closeBtn) closeBtn.focus();
  }));

  $$("[data-close]", dialog).forEach((b) => b.addEventListener("click", close));
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener("keydown", (e) => trapFocus(dialog, e));
  dialog.addEventListener("close", () => {
    delete dialog.dataset.project;
    document.body.classList.remove("no-scroll");
    if (lastTrigger) lastTrigger.focus();
  });
}

/* ---------- 12. Formulário de orçamento (abre o WhatsApp) ---------- */
function initForm() {
  const form = $("#quote-form");
  const ok = $("#form-ok");
  if (!form || !ok) return;

  const fields = {
    name: { input: $("#f-name"), error: $("#e-name"), key: "form.errName", valid: (v) => v.trim().length >= 2 },
    email: { input: $("#f-email"), error: $("#e-email"), key: "form.errEmail", valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
    service: { input: $("#f-service"), error: $("#e-service"), key: "form.errService", valid: (v) => v !== "" },
    country: { input: $("#f-country"), error: $("#e-country"), key: "form.errCountry", valid: (v) => v !== "" },
    details: { input: $("#f-details"), error: $("#e-details"), key: "form.errDetails", valid: (v) => v.trim().length >= 10 }
  };

  const show = (field, message) => {
    if (message) {
      field.error.dataset.errKey = field.key;
      field.error.textContent = t(field.key);
      field.input.setAttribute("aria-invalid", "true");
    } else {
      delete field.error.dataset.errKey;
      field.error.textContent = "";
      field.input.removeAttribute("aria-invalid");
    }
  };

  Object.values(fields).forEach((field) => {
    const clear = () => { if (field.valid(field.input.value)) show(field, false); };
    field.input.addEventListener("input", clear);
    field.input.addEventListener("change", clear);
  });

  const optionText = (select) => select.options[select.selectedIndex].textContent.trim();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    Object.values(fields).forEach((field) => {
      const valid = field.valid(field.input.value);
      show(field, !valid);
      if (!valid && !firstInvalid) firstInvalid = field.input;
    });
    if (firstInvalid) { firstInvalid.focus(); return; }

    const company = $("#f-company").value.trim();
    const lines = [
      t("msg.intro"),
      "",
      `${t("msg.name")}: ${fields.name.input.value.trim()}`,
      `${t("msg.email")}: ${fields.email.input.value.trim()}`
    ];
    if (company) lines.push(`${t("msg.company")}: ${company}`);
    lines.push(
      `${t("msg.service")}: ${optionText(fields.service.input)}`,
      `${t("msg.country")}: ${optionText(fields.country.input)}`,
      `${t("msg.details")}: ${fields.details.input.value.trim()}`
    );
    const url = waUrl(lines.join("\n"));

    $("#ok-fallback").href = url;
    form.hidden = true;
    ok.hidden = false;
    ok.focus();
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) { /* o botão de reserva fica visível na confirmação */ }
  });

  $("#ok-new").addEventListener("click", () => {
    form.reset();
    ok.hidden = true;
    form.hidden = false;
    $("#f-name").focus();
  });
}

/* ---------- 13. WhatsApp flutuante ---------- */
function initWhatsAppFloat() {
  const btn = $("#whatsapp-float");
  const contact = $("#contacto");
  if (!btn || !contact || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(([entry]) => btn.classList.toggle("is-hidden", entry.isIntersecting), { threshold: 0.15 });
  io.observe(contact);
}

/* ---------- 14. Email e redes sociais (só aparecem quando preenchidos) ---------- */
function renderContacts() {
  const emailRow = $("#info-email dd");
  if (emailRow) {
    if (CONTACT.email) {
      emailRow.replaceChildren(el("a", { href: `mailto:${CONTACT.email}` }, CONTACT.email));
    }
  }

  const socials = [["Instagram", CONTACT.instagram], ["Facebook", CONTACT.facebook]].filter(([, url]) => url);
  const socialRow = $("#info-social dd");
  if (socialRow && socials.length) {
    socialRow.replaceChildren(...socials.flatMap(([name, url], i) => [
      i ? document.createTextNode(" · ") : null,
      el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, name)
    ].filter(Boolean)));
  }

  // Rodapé: remove o que foi acrescentado antes e volta a acrescentar
  const footer = $("#footer-contact");
  if (footer) {
    $$("[data-dynamic]", footer).forEach((n) => n.remove());
    if (CONTACT.email) footer.appendChild(el("a", { href: `mailto:${CONTACT.email}`, "data-dynamic": "" }, CONTACT.email));
    if (socials.length) {
      footer.appendChild(el("p", { class: "footer-label", "data-dynamic": "", style: "margin-top:12px" }, t("footer.social")));
      socials.forEach(([name, url]) => footer.appendChild(el("a", { href: url, target: "_blank", rel: "noopener noreferrer", "data-dynamic": "" }, `${name} ↗`)));
    }
  }
}


/* ---------- Introdução: logótipo ~2 s, depois boas-vindas com botão "Continuar" ---------- */
function initIntro() {
  const root = document.documentElement;
  const intro = $("#intro");
  if (!intro) return;
  if (!root.classList.contains("intro-on")) { intro.remove(); return; }

  const card = $(".intro-card", intro);
  const btn = $("#intro-btn", intro);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const page = [$(".site-header"), $("#conteudo"), $(".site-footer"), $(".whatsapp-float"), $(".skip-link")].filter(Boolean);
  intro.hidden = false;
  document.body.classList.add("no-scroll");
  page.forEach((n) => n.setAttribute("inert", ""));

  let shown = false;
  const showCard = () => {
    if (shown) return; shown = true;
    card.classList.add("is-in");
    btn.focus({ preventScroll: true });
  };
  const timer = setTimeout(showCard, reduce ? 0 : 2200);

  const finish = () => {
    clearTimeout(timer);
    try { sessionStorage.setItem("apex-intro", "1"); } catch (e) { /* ignora */ }
    page.forEach((n) => n.removeAttribute("inert"));
    document.body.classList.remove("no-scroll");
    intro.classList.add("is-leaving");
    setTimeout(() => { root.classList.remove("intro-on"); intro.remove(); }, reduce ? 0 : 500);
  };
  btn.addEventListener("click", finish);
  intro.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { showCard(); finish(); }
    else if (e.key === "Tab") { e.preventDefault(); showCard(); btn.focus(); }
  });
  // toque no logótipo não bloqueia: quem tiver pressa pode saltar
  $(".intro-logo", intro).addEventListener("click", showCard);
}
