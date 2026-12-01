/* Gruyères Tours : interactions sobres (diaporama, récit des étapes, apparitions, parallaxe légère) */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* En-tête : opaque après le haut de page */
  var header = document.querySelector(".site-header");
  function onScrollHeader() { header.classList.toggle("is-solid", window.scrollY > 40); }
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* Menu mobile et choix de langue */
  var menuBtn = document.querySelector(".menu-btn");
  var lang = document.querySelector(".lang");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }
  menuBtn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  document.querySelectorAll(".mobile-panel a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); lang.open = false; } });
  document.addEventListener("click", function (e) { if (lang.open && !lang.contains(e.target)) lang.open = false; });

  /* Images différées du diaporama : chargées après la page */
  function loadDeferred() {
    document.querySelectorAll("img[data-srcset]").forEach(function (img) {
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute("data-srcset");
    });
  }
  if (document.readyState === "complete") setTimeout(loadDeferred, 300);
  else window.addEventListener("load", function () { setTimeout(loadDeferred, 300); });

  /* Diaporama d'ouverture */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var dots = Array.prototype.slice.call(document.querySelectorAll(".slide-dots button"));
  var capNum = document.querySelector(".slide-num");
  var capName = document.querySelector(".slide-name");
  var current = 0, timer = null, DURATION = 7000;
  function show(i) {
    slides[current].classList.remove("is-active");
    dots[current].setAttribute("aria-selected", "false");
    current = (i + slides.length) % slides.length;
    slides[current].classList.add("is-active");
    dots[current].setAttribute("aria-selected", "true");
    capNum.textContent = String(current + 1).padStart(2, "0");
    capName.textContent = slides[current].dataset.cap;
  }
  function play() {
    clearInterval(timer);
    if (reduce) return;
    root.style.setProperty("--slide-ms", DURATION + "ms");
    timer = setInterval(function () { show(current + 1); }, DURATION);
  }
  dots.forEach(function (d, i) { d.addEventListener("click", function () { show(i); play(); }); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) clearInterval(timer); else play(); });
  if (slides.length) play();

  /* Apparitions au défilement */
  var revealables = document.querySelectorAll("[data-reveal], [data-unveil]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }
  /* La photo de fond d'une scène se pose doucement à l'arrivée */
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-near", en.isIntersecting); });
    }, { threshold: 0.02 });
    document.querySelectorAll(".scene").forEach(function (s) { near.observe(s); });
  }

  /* Récit des étapes : l'image suit le texte */
  var steps = Array.prototype.slice.call(document.querySelectorAll(".story-step"));
  var storyImgs = Array.prototype.slice.call(document.querySelectorAll(".story-img"));
  var activeStep = -1;
  function updateStory() {
    var mid = window.innerHeight / 2, best = 0, bestDist = Infinity;
    steps.forEach(function (s, k) {
      var r = s.getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestDist) { bestDist = d; best = k; }
    });
    if (best === activeStep) return;
    activeStep = best;
    steps.forEach(function (s, k) { s.classList.toggle("is-active", k === best); });
    storyImgs.forEach(function (m, k) { m.classList.toggle("is-active", k === best); });
  }
  if (steps.length) {
    var storyTick = false;
    window.addEventListener("scroll", function () {
      if (!storyTick) { storyTick = true; requestAnimationFrame(function () { updateStory(); storyTick = false; }); }
    }, { passive: true });
    window.addEventListener("resize", updateStory);
    updateStory();
  }

  /* Parallaxe légère des grandes images */
  var layers = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  if (layers.length && !reduce) {
    var ticking = false;
    function update() {
      var vh = window.innerHeight;
      layers.forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.bottom < 0 || box.top > vh) return;
        var progress = (box.top + box.height / 2 - vh / 2) / vh; // de -1 à 1 environ
        var shift = Math.max(-7.5, Math.min(7.5, progress * parseFloat(el.dataset.parallax) * -60));
        var img = el.querySelector("img");
        if (img) img.style.transform = "translate3d(0," + shift.toFixed(2) + "%,0)";
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* Formulaire de demande : envoi sans quitter la page */
  var form = document.getElementById("request-form");
  if (form) {
    var status = form.querySelector(".form-status");
    var todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.querySelectorAll('input[type="date"]').forEach(function (d) { d.min = todayIso; });
    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData) return; // sans JavaScript moderne : envoi classique puis page « merci »
      e.preventDefault();
      if (form.querySelector('[name="_honey"]').value) return;
      var data = {};
      new FormData(form).forEach(function (value, key) {
        if (key === "_next") return;
        data[key] = data[key] ? data[key] + ", " + value : value;
      });
      status.classList.remove("is-error");
      status.textContent = form.dataset.sending;
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      fetch(form.dataset.ajax, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (res.ok && String(res.body.success) === "true") {
            status.textContent = form.dataset.ok;
            form.reset();
            form.classList.add("is-sent");
          } else {
            throw new Error(res.body && res.body.message);
          }
        })
        .catch(function () {
          status.classList.add("is-error");
          status.textContent = form.dataset.err;
          btn.disabled = false;
        });
    });
  }

  /* Visionneuse : agrandit les photos des galeries */
  var links = document.querySelectorAll("[data-lightbox]");
  if (links.length) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = '<button type="button" aria-label="Fermer">×</button><figure><img alt=""><p></p></figure>';
    document.body.appendChild(box);
    var bigImg = box.querySelector("img"), bigCap = box.querySelector("p"), closeBtn = box.querySelector("button");
    function closeBox() { box.classList.remove("is-open"); document.body.style.overflow = ""; }
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        bigImg.src = a.getAttribute("href");
        bigImg.alt = a.dataset.lightbox;
        bigCap.textContent = a.dataset.lightbox;
        box.classList.add("is-open");
        document.body.style.overflow = "hidden";
        closeBtn.focus();
      });
    });
    box.addEventListener("click", function (e) { if (e.target === box || e.target === closeBtn) closeBox(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBox(); });
  }

  /* Boutons aimantés : suivent doucement le pointeur */
  if (finePointer && !reduce) {
    document.querySelectorAll("[data-magnet]").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18;
        var y = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  }
})();

/* Mesure d'audience sans cookie (01.12.2026), rangée dans la même base que gruyeres-tickets.com.
   Rien n'est gardé sur l'appareil. Un visiteur venu du site de billets apporte son numéro de visite (?gtv=)
   pour qu'on suive son parcours d'un site à l'autre ; le numéro est retiré de l'adresse aussitôt. */
(function () {
  "use strict";
  var q = new URLSearchParams(location.search);
  try {
    if (q.get("notrack") === "1") localStorage.setItem("gt-notrack", "1");
    if (q.get("notrack") === "0") localStorage.removeItem("gt-notrack");
    if (localStorage.getItem("gt-notrack") === "1") return;
  } catch (e) {}
  var gtv = /^[a-z0-9]{4,12}$/.test(q.get("gtv") || "") ? q.get("gtv") : "";
  if (gtv && history.replaceState) {
    q.delete("gtv");
    var s = q.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }
  var V = gtv || Math.random().toString(36).slice(2, 10), done = {}, t0 = Date.now(), maxScroll = 0;
  var URL_E = "https://www.gruyeres-tickets.com/api/e";
  function ref() {
    try { var h = document.referrer ? new URL(document.referrer).hostname : ""; return h === location.hostname ? "" : h; } catch (e) { return ""; }
  }
  function src() {
    if (gtv) return "from_gt";
    var u = ["utm_source", "utm_medium", "utm_campaign"].map(function (k) { return q.get(k) || ""; }).join("|").replace(/^\|+$/, "");
    return u || (q.get("gclid") ? "gads" : "");
  }
  function send(ev, d) {
    try {
      var body = JSON.stringify({ ev: ev, v: V, p: "/tours" + location.pathname, l: document.documentElement.lang, d: d == null ? null : String(d),
        r: ev === "t_view" ? ref() : null, u: ev === "t_view" ? src() : null, w: window.innerWidth });
      var blob = new Blob([body], { type: "text/plain" });  // text/plain : pas de demande préalable entre les deux sites
      if (navigator.sendBeacon) navigator.sendBeacon(URL_E, blob);
      else fetch(URL_E, { method: "POST", body: body, keepalive: true, mode: "no-cors" });
    } catch (e) {}
  }
  function once(ev, d) { if (done[ev]) return; done[ev] = 1; send(ev, d); }

  send("t_view");
  window.addEventListener("scroll", function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0) maxScroll = Math.max(maxScroll, Math.round(100 * window.scrollY / h));
  }, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a) return;
    var h = a.getAttribute("href") || "";
    if (/gruyeres-tickets\.com/.test(h)) send("t_click", "tickets:" + h.replace(/^https?:\/\/[^/]+/, ""));
    else if (/^mailto:/.test(h)) send("t_click", "mail");
    else if (/^tel:/.test(h)) send("t_click", "tel");
    else if (/wa\.me|whatsapp/.test(h)) send("t_click", "whatsapp");
    else if (/^https?:/.test(h) && a.hostname !== location.hostname) send("t_click", "out:" + a.hostname);
  });
  var f = document.getElementById("request-form");
  if (f) f.addEventListener("submit", function () { once("t_form"); });  // le contenu du formulaire n'est jamais envoyé ici
  document.addEventListener("toggle", function (e) {
    if (e.target.tagName === "DETAILS" && e.target.open) {
      var s = e.target.querySelector("summary");
      send("t_faq", s ? s.textContent.slice(0, 90) : "");
    }
  }, true);
  function leave() { once("t_leave", Math.round((Date.now() - t0) / 1000) + "s|" + maxScroll + "%"); }
  window.addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") leave(); });
})();
