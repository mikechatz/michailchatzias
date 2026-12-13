/* ==========================================================================
   side-projects/side-projects.js — the Side Projects page.
   (The language switcher and the menu are in ../subpage.js.)

   1. The focus window: a project taken off the shelf (open, close, previous / next, keys, swipe)
   2. Title-screen intro
   3. Start (a project can be opened straight from the address: side-projects/#zelda)
   ========================================================================== */
(function () {
  "use strict";

  const $  = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const root    = document.documentElement;
  const reduced = (function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } })();

  const items   = $$(".sp-item");                      // the buttons, in page order (the order of Previous / Next)
  const focus   = $("#sp-focus");
  const sheet   = $("#sp-sheet");
  const body    = $("#sp-body");
  const closeEl = $("#sp-close");
  const prevEl  = $("#sp-prev");
  const nextEl  = $("#sp-next");
  const countEl = $("#sp-count");
  if (!items.length || !focus) return;

  const details = {};
  $$(".sp-detail").forEach(d => { details[d.dataset.id] = d; });

  const pad = n => String(n).padStart(2, "0");
  let cur = -1;               // the open project (index in items), -1 when closed
  let opener = null;          // the button to return to
  let closeTimer = 0;

  /* ---------- 1. The focus window ---------- */

  // The picture of a project: a copy of its object (disc, cartridge, card or diskette) from the page.
  function ensureVisual(i) {
    const d = details[items[i].dataset.open];
    const vis = $(".sp-visual", d);
    if (vis.firstElementChild) return vis;
    const fig = $(".sp-fig", items[i]);
    const fly = document.createElement("span");
    fly.className = "sp-fly";
    fly.appendChild(fig.cloneNode(true));
    vis.appendChild(fly);
    return vis;
  }

  function show(i, animate) {
    cur = i;
    const id = items[i].dataset.open;
    Object.keys(details).forEach(k => { details[k].hidden = (k !== id); });
    const d = details[id];
    ensureVisual(i);
    countEl.textContent = pad(i + 1) + " / " + pad(items.length);
    prevEl.disabled = (i === 0);
    nextEl.disabled = (i === items.length - 1);
    focus.setAttribute("aria-label", $(".sp-name", items[i]).textContent);
    body.scrollTop = 0;
    d.classList.remove("is-in");
    if (animate && !reduced) { void d.offsetWidth; d.classList.add("is-in"); }
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
  }

  // The object slides from its place on the page to its place in the window.
  function fly(i) {
    if (reduced) return;
    const d = details[items[i].dataset.open];
    const flyEl = $(".sp-fly", d);
    const from = $(".sp-obj", items[i]);
    const to = flyEl && $(".sp-obj", flyEl);
    if (!flyEl || !from || !to || !flyEl.animate) return;
    try {
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      if (!b.width) return;
      const dx = (a.left + a.width / 2) - (b.left + b.width / 2);
      const dy = (a.top + a.height / 2) - (b.top + b.height / 2);
      const s = a.width / b.width;
      flyEl.animate(
        [{ transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }, { transform: "none" }],
        { duration: 650, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
    } catch (e) {}
  }

  function open(i, from) {
    clearTimeout(closeTimer);
    const wasOpen = !focus.hidden && focus.classList.contains("is-open");
    if (from) opener = from;
    focus.hidden = false;
    root.classList.add("sp-lock");
    show(i, wasOpen);
    if (!wasOpen) {
      void focus.offsetWidth;                         // (so the fade starts from nothing)
      focus.classList.add("is-open");
      fly(i);
    }
    try { closeEl.focus({ preventScroll: true }); } catch (e) { closeEl.focus(); }
  }

  function close() {
    if (cur < 0) return;
    cur = -1;
    focus.classList.remove("is-open");
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    const done = () => {
      focus.hidden = true;
      root.classList.remove("sp-lock");
      if (opener && document.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); } }
    };
    if (reduced) done(); else closeTimer = setTimeout(done, 300);
  }

  function step(delta) {
    const j = cur + delta;
    if (cur < 0 || j < 0 || j >= items.length) return;
    show(j, true);
    // keep the page behind the window on the project that is open, so closing returns to it
    opener = items[j];
  }

  items.forEach((btn, i) => btn.addEventListener("click", () => open(i, btn)));
  closeEl.addEventListener("click", close);
  prevEl.addEventListener("click", () => step(-1));
  nextEl.addEventListener("click", () => step(1));
  $(".sp-focus-bg", focus).addEventListener("click", close);

  document.addEventListener("keydown", e => {
    if (cur < 0 || e.defaultPrevented) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "ArrowLeft")  { e.preventDefault(); step(-1); return; }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1);  return; }
    if (e.key === "Tab") {                            // Tab stays inside the window
      const f = $$("a[href], button:not([disabled])", sheet).filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // A sideways swipe moves to the next or the previous project.
  (function swipe() {
    let x0 = 0, y0 = 0, on = false;
    sheet.addEventListener("touchstart", e => {
      if (!e.touches || e.touches.length !== 1) { on = false; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; on = true;
    }, { passive: true });
    sheet.addEventListener("touchend", e => {
      if (!on || !e.changedTouches || !e.changedTouches.length) return;
      on = false;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();

  // A button that has no address yet does nothing.
  sheet.addEventListener("click", e => {
    const a = e.target.closest("a.is-pending");
    if (a) e.preventDefault();
  });

  /* ---------- 2. Title-screen intro ----------
     The page starts as a black screen with the title in the middle. The word travels to the page's title
     (same place, same size) while the black fades; then side-projects.css draws the line under it and
     puts the discs down one after another. Timings in ms; change them here.
     Returns a promise that settles once the page is showing. */
  function intro() {
    return new Promise(resolve => {
      const overlay = $("#sp-intro");
      const title   = $(".sp-title");
      if (!overlay || !title || !root.classList.contains("sp-intro-on")) { resolve(); return; }

      const HOLD = 0;          // the word sits in the middle for this long before it moves
      const MOVE = 700;        // how long it takes to travel to its place
      const FADE = 800;        // how long the black takes to fade away (it starts just after the move begins)

      const finish = () => {
        root.classList.add("sp-landed");              // shows the real title, exactly under the word, and starts the discs
        overlay.remove();
        resolve();
      };

      const begin = () => {
        window.scrollTo(0, 0);
        const bg   = overlay.firstElementChild;
        const r    = title.getBoundingClientRect();
        const word = title.cloneNode(true);           // the same text, in the language in use
        word.removeAttribute("id");
        word.className = "sp-intro-word";
        const cs = getComputedStyle(title);             // copy the real title's size, so phone and desktop both match
        Object.assign(word.style, {
          position: "fixed", left: r.left + "px", top: r.top + "px", opacity: "0",
          fontSize: cs.fontSize, letterSpacing: cs.letterSpacing
        });
        overlay.appendChild(word);

        const w = word.getBoundingClientRect();         // the word at its real size and place
        // as big as the title screens of Works and Gallery show their word (1.7 x the Gallery's title); never wider than the screen
        const target = 1.7 * Math.min(104, Math.max(38, innerWidth * 0.076));
        const k = Math.min(target / parseFloat(cs.fontSize), (innerWidth * 0.88) / w.width);
        word.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", fill: "forwards" });

        // from the middle of the screen, bigger, to the title's own place and size
        const dx = innerWidth  / 2 - (w.left + w.width  / 2);
        const dy = innerHeight / 2 - (w.top  + w.height / 2);
        const from = "translate(" + dx + "px," + dy + "px) scale(" + k + ")";
        word.style.transform = from;
        setTimeout(() => {
          word.animate([{ transform: from }, { transform: "none" }],
                       { duration: MOVE, easing: "cubic-bezier(0.65, 0, 0.2, 1)", fill: "forwards" });
          bg.animate([{ opacity: 1 }, { opacity: 0 }],
                     { duration: FADE, delay: 60, easing: "ease-in-out", fill: "forwards" }).onfinish = finish;
        }, HOLD + 300);
      };

      // wait for the fonts, so the word is measured in its real typeface (but never longer than 0.8 s)
      Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise(res => setTimeout(res, 800))
      ]).then(begin).catch(finish);                   // (if anything in here ever fails, the page simply appears)
    });
  }

  /* ---------- 3. Start ---------- */
  intro().then(() => {
    const id = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    const i = items.findIndex(b => b.dataset.open === id);
    if (i >= 0) open(i, items[i]);
  });
})();
