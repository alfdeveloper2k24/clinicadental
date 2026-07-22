/* =============================================================
   main.js — Clínica Dental Dra. Natalia Buitrón López
   IIFE, vanilla JS puro. Sin GSAP/Lenis/Three — cero dependencias
   de red, funciona igual en file:// y en cualquier hosting.
   ============================================================= */
(function () {
  "use strict";

  const data = window.__BRAND__ || {};
  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const $$ = (sel, scope) => Array.from((scope || document).querySelectorAll(sel));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const escHTML = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "] failed:", e); }
  }

  /* NOTA: los servicios, FAQs y datos de contacto están escritos
     directamente en cada HTML (no se generan por JS). Así el contenido
     crítico se ve siempre, incluso con JS desactivado o si esta librería
     falla al cargar. `window.__BRAND__` (manifest.js) queda como fuente
     de referencia única para cuando edites esos datos a mano. */

  /* ---------- Nav ---------- */
  function initNav() {
    const nav = $(".nav");
    if (!nav) return;
    const onScroll = () => {
      if (scrollY > 60) nav.classList.add("is-scrolled");
      else nav.classList.remove("is-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Highlight current page link
    const path = location.pathname.split("/").pop() || "index.html";
    $$(".nav-link, .mobile-menu a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (href === path || (path === "" && href === "index.html")) a.classList.add("is-active");
    });
  }

  function initMobileMenu() {
    const burger = $("[data-menu-open]");
    const closeBtn = $("[data-menu-close]");
    const menu = $("[data-mobile-menu]");
    if (!burger || !menu) return;
    const open = () => { menu.classList.add("is-open"); document.body.style.overflow = "hidden"; };
    const close = () => { menu.classList.remove("is-open"); document.body.style.overflow = ""; };
    burger.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    $$("a", menu).forEach((a) => a.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveals() {
    const els = $$("[data-reveal]");
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-revealed");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px -2% 0px" }
    );
    els.forEach((el) => io.observe(el));

    // Safety net: reveal anything still hidden after 6s
    setTimeout(() => {
      $$("[data-reveal]:not(.is-revealed)").forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight) el.classList.add("is-revealed");
      });
    }, 6000);
  }

  /* ---------- Tilt (fine-pointer only) ---------- */
  function initTilt() {
    if (!fineHover) return;
    $$(".service-card, .why-card, .caso-card").forEach((card) => {
      const MAX = 6;
      let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
      card.classList.add("has-tilt");
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tx = -py * MAX; ty = px * MAX;
        if (!raf) raf = requestAnimationFrame(loop);
      });
      card.addEventListener("mouseleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
      function loop() {
        cx += (tx - cx) * 0.15; cy += (ty - cy) * 0.15;
        card.style.setProperty("--rx", cx.toFixed(2) + "deg");
        card.style.setProperty("--ry", cy.toFixed(2) + "deg");
        raf = Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05 ? requestAnimationFrame(loop) : null;
      }
    });
  }

  /* ---------- FAQ accordion ---------- */
  function initAccordion() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-accordion-trigger]");
      if (!trigger) return;
      const item = trigger.closest("[data-accordion-item]");
      const wasOpen = item.classList.contains("is-open");
      item.parentElement.querySelectorAll("[data-accordion-item]").forEach((it) => {
        it.classList.remove("is-open");
        it.querySelector("[data-accordion-trigger]").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ---------- Before / after slider ---------- */
  function initBeforeAfter() {
    $$("[data-ba]").forEach((slider) => {
      const range = slider.querySelector('input[type="range"]');
      const after = slider.querySelector(".ba-after");
      const handle = slider.querySelector(".ba-handle");
      if (!range || !after) return;
      const update = () => {
        const v = range.value + "%";
        after.style.setProperty("--ba-pos", v);
        slider.style.setProperty("--ba-pos", v);
        if (handle) handle.style.left = v;
      };
      range.addEventListener("input", update);
      update();
    });
  }

  /* ---------- Contact form (simulado — ver nota en contacto.html) ---------- */
  function initContactForm() {
    const form = $("[data-contact-form]");
    const success = $("[data-contact-success]");
    if (!form || !success) return;
    const submitBtn = form.querySelector('[type="submit"]');
    const msg = $("[data-contact-success-msg]");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.classList.contains("is-sending")) return;
      if (!form.reportValidity()) return;

      form.classList.add("is-sending");
      submitBtn.disabled = true;
      await new Promise((r) => setTimeout(r, 650 + Math.random() * 450));

      const firstName = (form.elements.name.value || "").trim().split(/\s+/)[0] || "";
      if (msg) msg.textContent = `${firstName ? firstName + ", h" : "H"}emos recibido tu mensaje. Te contactaremos en breve al teléfono o email indicado.`;

      form.classList.add("is-sent");
      success.setAttribute("aria-hidden", "false");
      success.classList.add("is-visible");
    });
  }

  /* ---------- Scroll progress (subtle, non-intrusive) ---------- */
  function initScrollProgress() {
    const bar = $("[data-scroll-progress]");
    if (!bar) return;
    let raf = null;
    function update() {
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? scrollY / max : 0;
      bar.style.transform = `scaleX(${pct})`;
      raf = null;
    }
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ---------- Boot ---------- */
  function boot() {
    safe(initNav, "initNav");
    safe(initMobileMenu, "initMobileMenu");
    safe(initReveals, "initReveals");
    safe(initTilt, "initTilt");
    safe(initAccordion, "initAccordion");
    safe(initBeforeAfter, "initBeforeAfter");
    safe(initContactForm, "initContactForm");
    safe(initScrollProgress, "initScrollProgress");

    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
