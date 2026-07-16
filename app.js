/* ══════════════════════════════════════════════════════════════
   Comportamiento de la página (nav, contadores, tilt).
   Sin handlers inline: todo con addEventListener.
   Sin cookies ni localStorage.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------- 1. Header: opacar al hacer scroll ---------- */
  var header = document.getElementById('site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- 2. Menú móvil (hamburguesa) ---------- */
  var toggle = document.getElementById('nav-toggle');
  var menu = document.getElementById('nav-menu');
  if (toggle && menu) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.classList.toggle('open', open);
    };
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // Cerrar al elegir un enlace o pulsar Escape
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ---------- 3. Contadores animados en viewport ----------
     El HTML ya trae el valor final (SEO / no-JS / reduced-motion).
     Con motion permitido, animamos desde 0 al entrar en pantalla. */
  var counters = document.querySelectorAll('[data-count-to]');
  // El separador de miles sigue el idioma de la página: es-CO → 1.000 · en-US → 1,000
  var LOCALE = /^en/i.test(document.documentElement.lang || 'es') ? 'en-US' : 'es-CO';
  var formatNumber = function (n, group) {
    return group ? Math.round(n).toLocaleString(LOCALE) : String(Math.round(n));
  };
  var runCounter = function (el) {
    var target = parseFloat(el.getAttribute('data-count-to'));
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var group = el.getAttribute('data-group') === 'true';
    var duration = 1400, start = null;
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      // easeOutCubic
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + formatNumber(target * eased, group) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (counters.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      // Dejar el valor final tal cual está en el HTML.
    } else {
      var cObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      counters.forEach(function (c) { cObs.observe(c); });
    }
  }

  /* ---------- 4. Scroll-reveal (entrada al hacer scroll) ----------
     El estado oculto SOLO lo aplica JS: sin JS o con reduce-motion todo
     queda visible. Escalonado leve por posición dentro del contenedor. */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var revealEls = document.querySelectorAll(
      '.section-head, .metric, .family-title, .card, .services-edge, ' +
      '.step, .about-copy, .creds li, .contact-cta'
    );
    revealEls.forEach(function (el) {
      el.classList.add('reveal');
      if (el.parentElement) {
        var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.transitionDelay = Math.min(idx, 6) * 60 + 'ms';
      }
    });
    var rObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('in');
        obs.unobserve(el);
        // Al terminar la entrada, quitar las clases reveal para que la
        // transición de 'transform' no interfiera con el tilt de las tarjetas.
        el.addEventListener('transitionend', function handler() {
          el.classList.remove('reveal', 'in');
          el.style.transitionDelay = '';
          el.removeEventListener('transitionend', handler);
        });
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { rObs.observe(el); });
  }

  /* ---------- 5. Tilt pseudo-3D de las tarjetas ----------
     Se calcula rotateX/rotateY según la posición del cursor,
     limitado a 6°. Desactivado en touch y reduced-motion.
     Nota: escribir element.style vía CSSOM NO viola la CSP
     (style-src solo bloquea <style> y atributos style inline en HTML). */
  if (!reduceMotion && !isTouch) {
    var MAX = 6; // grados
    var cards = document.querySelectorAll('[data-tilt]');
    cards.forEach(function (card) {
      card.style.transformStyle = 'preserve-3d';
      var onMove = function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;   // 0..1
        var py = (e.clientY - r.top) / r.height;   // 0..1
        var ry = (px - 0.5) * (MAX * 2);           // rotación en Y
        var rx = (0.5 - py) * (MAX * 2);           // rotación en X
        card.style.transform =
          'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
      };
      var reset = function () {
        card.style.transform = 'perspective(900px) rotateX(0) rotateY(0) translateY(0)';
      };
      card.addEventListener('pointermove', onMove);
      card.addEventListener('pointerleave', reset);
      card.addEventListener('blur', reset, true);
    });
  }
})();
