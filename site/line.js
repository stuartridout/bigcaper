/*
 * One line, all the way down. Scroll, and the arm lets go of the B, goes back into the R, and
 * comes out again as a line that runs the whole length of the page. It loops between the games
 * and finishes on the last button.
 *
 * It's decoration. It's behind the words, it's hidden from screen readers, and the page says
 * everything without it. Anybody who's asked for less motion gets it already drawn.
 */
(() => {
  const $ = (q) => document.querySelector(q);
  const logo = $("#logo"), page = $(".page"), again = $("#again"), sounds = $("#sound"), ends = $("#ends"), sections = [...document.querySelectorAll("[data-stop]")];
  if (!logo || !page || !ends) return;
  const caper = makeCaper(logo), sound = makeSound(caper), still = matchMedia("(prefers-reduced-motion: reduce)");
  const RED = "#FF5A45", STROKE = 54, HAND = 176 * 0.95;

  const make = (tag, attrs, into) => { const el = document.createElementNS(SVG, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); into?.append(el); return el; };
  const back = make("svg", { class: "line", "aria-hidden": "true", focusable: "false" }), front = make("svg", { class: "line hand", "aria-hidden": "true", focusable: "false" });
  page.append(back, front);
  const glove = make("g", { visibility: "hidden" }, front);
  for (const p of logo.querySelector('[data-k="h"]').children) glove.append(p.cloneNode());

  /* ---------- where it goes ---------- */

  let bits = [], total = 0, scale = 1;

  /** Works the whole line out from where things are on the page now. */
  function plan() {
    const box = page.getBoundingClientRect(), of = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, foot: r.bottom - box.top }; };
    const drawing = of(logo), view = logo.viewBox.baseVal;
    scale = drawing.w / view.width;
    const inPage = ([x, y]) => [drawing.x + (x - view.x) * scale, drawing.y + (y - view.y) * scale];
    const w = STROKE * scale, wide = box.width >= 900, turn = w * (wide ? 2.1 : 1.9);
    const lanes = of($("#lanes")), right = wide ? lanes.x + lanes.w : box.width - Math.max(18, w * 1.45), left = lanes.x;
    const stops = sections.map((el) => ({ ...of(el), ground: getComputedStyle(el).backgroundColor }));

    back.replaceChildren(); bits = []; total = 0;
    let d = "", from = 0;
    const cut = w * 1.44;
    /** Ends one bit of line and says how far down the page somebody's got when the hand's there. */
    const finish = (y, start, sideways = 0) => {
      const el = make("path", { d, fill: "none", stroke: RED, "stroke-width": w.toFixed(2), "stroke-linecap": "round", visibility: "hidden" }, back), long = el.getTotalLength();
      bits.push({ el, long, from, y, sideways });
      from += long; d = `M${start}`;
    };

    // corners first. A leg is from one to the next, and a leg can have a loop on it
    const path = [];
    const [ax, ay] = inPage(LOGO.arm[6]);
    // it comes straight out of the R. If the R's keeping its arm, it comes in from off the edge instead
    if (still.matches) path.push([box.width + w, stops[0].foot + turn * 1.4], [right, stops[0].foot + turn * 1.4]);
    else path.push([ax, ay], [right, ay]);
    const last = () => path[path.length - 1], loops = [];
    const hang = w * (wide ? 1.95 : 2);
    if (wide) {
      let side = right;
      stops.slice(1, 3).forEach((s) => {
        const y = s.foot - hang * 1.25, to = side === right ? left : right;
        path.push([side, y], [to, y]);
        loops.push({ leg: path.length - 2, c: (left + right) / 2, ground: s.ground, sag: hang });
        side = to;
      });
    } else stops.slice(1, 3).forEach((s) => loops.push({ y: s.foot - w * 2.6, ground: s.ground, sag: hang }));

    const b = of(ends), over = 10 * scale, tipX = b.x + b.w * (wide ? 0.5 : 0.42), wrist = b.y + over - HAND * scale;
    path.push([last()[0], wrist - turn], [tipX, wrist - turn], [tipX, wrist]);
    if (!wide) loops.forEach((l) => { l.leg = path.length - 4; l.c = l.y; });

    const unit = ([x1, y1], [x2, y2]) => { const n = Math.hypot(x2 - x1, y2 - y1) || 1; return [(x2 - x1) / n, (y2 - y1) / n]; };
    const gap = (i) => Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    const round = path.map((_, i) => (i === 0 || i === path.length - 1 ? 0 : Math.min(turn, gap(i - 1) / (i === 1 ? 1 : 2), gap(i) / (i === path.length - 2 ? 1 : 2))));
    const n = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

    if (still.matches) d = `M${n(...path[0])}`;
    else {
      const a = LOGO.arm.map((p) => n(...inPage(p)));
      d = `M${a[0]}C${a.slice(1, 4).join(" ")}C${a.slice(4, 7).join(" ")}`;
    }
    for (let i = 0; i < path.length - 1; i++) {
      const u = unit(path[i], path[i + 1]);
      for (const l of loops.filter((l) => l.leg === i)) {
        // a rolling loop, the same shape as the logo's. `on` is along the line and `off` is to one side
        const qq = w * 2.83, pp = qq * 0.215, across = Math.abs(u[0]) > 0.5;
        const spot = (t) => { const on = pp * (t - Math.PI) - qq * Math.sin(t - Math.PI), off = l.sag * (1 - Math.cos(t)); return across ? [l.c + u[0] * on, path[i][1] + off] : [path[i][0] - off, l.c + u[1] * on]; };
        const speed = (t) => { const on = pp - qq * Math.cos(t - Math.PI), off = l.sag * Math.sin(t); return across ? [u[0] * on, off] : [-off, u[1] * on]; };
        const curve = (a, z, k = 6) => { let o = ""; const dt = (z - a) / k; for (let j = 0; j < k; j++) { const p = a + j * dt, q = p + dt, [x1, y1] = spot(p), [x2, y2] = spot(q), [vx, vy] = speed(p), [wx, wy] = speed(q); o += `C${n(x1 + (vx * dt) / 3, y1 + (vy * dt) / 3)} ${n(x2 - (wx * dt) / 3, y2 - (wy * dt) / 3)} ${n(x2, y2)}`; } return o; };
        d += `L${n(...spot(0))}${curve(0, Math.PI)}`;
        const mid = spot(Math.PI);
        finish(mid[1], n(...mid), across ? Math.abs(mid[0] - path[i][0]) : w * 4);
        // the gap that makes it look as if it goes over itself
        const under = make("path", { d: `M${n(...spot(Math.PI * 1.45))}${curve(Math.PI * 1.45, Math.PI * 1.93, 5)}`, fill: "none", stroke: l.ground, "stroke-width": cut.toFixed(2), visibility: "hidden" }, back);
        bits[bits.length - 1].cut = { el: under, long: under.getTotalLength(), after: make("path", { d: `M${n(...mid)}${curve(Math.PI, Math.PI * 1.45)}` }).getTotalLength() };
        d += curve(Math.PI, Math.PI * 2);
        finish(spot(Math.PI * 2)[1], n(...spot(Math.PI * 2)), w * 5);
      }
      const r = round[i + 1], [x, y] = path[i + 1], e = [x - u[0] * r, y - u[1] * r];
      d += `L${n(...e)}`;
      if (i === path.length - 2) { finish(y, ""); break; }
      const v = unit(path[i + 1], path[i + 2]), f = [x + v[0] * r, y + v[1] * r], k = r * 0.4477;
      d += `C${n(x - u[0] * k, y - u[1] * k)} ${n(x + v[0] * k, y + v[1] * k)} ${n(...f)}`;
      finish(f[1], n(...f), Math.abs(u[0]) > 0.5 ? Math.abs(path[i + 1][0] - path[i][0]) : 0);
    }
    total = from;

    // and how far they'll have scrolled when it gets to each. Going down keeps up with them. Going across
    // takes a while of its own, half before it's level with where they're looking and half after
    const eye = innerHeight * 0.62, most = Math.max(60, box.height - innerHeight - 6), takes = (o) => Math.max(o.sideways, o.long * 0.25) * 0.3;
    let was = 24;
    for (const o of bits) { const level = o.y - eye; was = Math.max(level, was + takes(o)); o.until = was - Math.max(0, was - level) / 2; }
    let roof = most;
    for (let i = bits.length - 1; i >= 0; i--) { bits[i].until = Math.max(24, Math.min(bits[i].until, roof)); roof = bits[i].until - takes(bits[i]); }
    bits.forEach((o, i) => { o.start = i ? bits[i - 1].until : 24; });
    shown = -1;
  }

  /** How much line there should be when the page is scrolled this far. */
  function wanted(y) {
    let s = 0;
    for (const o of bits) { if (y >= o.until) { s = o.from + o.long; continue; } return y <= o.start ? s : o.from + (o.long * (y - o.start)) / (o.until - o.start || 1); }
    return s;
  }

  let shown = -1;
  function paint(s, wag = 0) {
    if (Math.abs(s - shown) < 0.05 && !wag) return;
    shown = s;
    let tip = null;
    for (const o of bits) {
      const has = clamp(s - o.from, 0, o.long), whole = has >= o.long;
      set(o.el, "stroke-dasharray", whole ? "none" : `${has.toFixed(1)} 99999`);
      set(o.el, "visibility", has > 0.5 ? "visible" : "hidden");
      if (has > 0.5) tip = [o, has];
      if (o.cut) { const c = clamp(s - o.from - o.long - o.cut.after, 0, o.cut.long); set(o.cut.el, "stroke-dasharray", `${c.toFixed(1)} 99999`); set(o.cut.el, "visibility", c > 0.5 ? "visible" : "hidden"); }
    }
    if (!tip) return set(glove, "visibility", "hidden");
    const [o, has] = tip, p = o.el.getPointAtLength(has), q = has > 3 ? o.el.getPointAtLength(has - 3) : null, next = q ? null : o.el.getPointAtLength(has + 3);
    const a = q ? Math.atan2(p.y - q.y, p.x - q.x) : Math.atan2(next.y - p.y, next.x - p.x), grow = spring(part(s, 90 * scale, 330 * scale));
    set(glove, "visibility", grow > 0.02 ? "visible" : "hidden");
    set(glove, "transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((a * 180) / Math.PI + wag).toFixed(1)}) scale(${(scale * grow).toFixed(4)})`);
  }

  /* ---------- what it's doing ---------- */

  let doing = "logo", t = 0, gone = 0, leg = 0, long = 0, tapped = 0, was = 0, frame = 0, waiting = false;
  const say = () => { const playing = doing === "logo" && t < caper.REST; again.textContent = playing ? "Skip this bit" : "Do that again"; };
  const LETTING_GO = 0.6, TAPPING = 0.75;

  function step(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - was) / 1000 || 0.016);
    was = now;
    const away = scrollY > 24;
    let more = true;
    if (doing === "logo") {
      if (away) { doing = "letting go"; gone = 0; sound.letGo(caper.reach(t), LETTING_GO); say(); }
      else if (t < caper.REST) { t = Math.min(caper.REST, sound.time() ?? t + dt); caper.draw(t); if (t === caper.REST) { say(); more = false; } }
      else more = false;
    } else if (doing === "letting go") {
      gone = Math.min(1, gone + dt / LETTING_GO);
      caper.letGo(t, gone);
      if (gone === 1) { doing = "stretching"; leg = 0; }
    } else if (doing === "stretching") {
      leg = Math.min(1, leg + dt / 0.2);
      caper.stretch(smooth(leg));
      if (leg === 1) { doing = "line"; long = caper.LEG_LONG * scale; }
    } else {
      const least = caper.LEG_LONG * scale, to = Math.max(least, away ? wanted(scrollY) : 0), left = to - long;
      long = Math.abs(left) < 0.4 ? to : long + left * (1 - Math.exp(-dt * (away ? 8 : 14)));
      if (!away && long - least < 6) { paint(0); doing = "logo"; t = caper.REACH; sound.caper(t); caper.draw(t); say(); }
      else {
        caper.lend();
        // it's there. Tap, tap
        const there = away && total - long < 1;
        if (there && tapped < 1) { if (!tapped) { ends.classList.add("tapped"); sound.taps(TAPPING / 2); } tapped = Math.min(1, tapped + dt / TAPPING); }
        else if (!there && total - long > innerHeight * 0.3) { tapped = 0; ends.classList.remove("tapped"); }
        const lift = there && tapped < 1 ? Math.abs(Math.sin(tapped * Math.PI * 2)) * 26 * Math.max(0.6, scale) : 0;
        paint(Math.max(0, long - lift), Math.min(9, Math.abs(left) * 0.05) * Math.sin(now * 0.021));
        more = to !== long || (there && tapped < 1) || !away;
      }
    }
    if (more) go();
  }
  function go() { if (!frame && !waiting) frame = requestAnimationFrame(step); }
  function rest() { was = performance.now(); go(); }

  function start() {
    plan();
    if (still.matches) { cancelAnimationFrame(frame); frame = 0; doing = "still"; caper.draw(caper.REST); paint(total); sound.turnOff(); again.hidden = sounds.hidden = true; return; }
    again.hidden = false; sounds.hidden = !sound.can;
    if (scrollY > 24) { doing = "line"; caper.letGo(caper.REST, 1); long = Math.max(caper.LEG_LONG * scale, wanted(scrollY)); caper.lend(); paint(long); }
    else { doing = "logo"; paint(0); }
    say(); rest();
  }

  function fromTheTop() {
    // from further down the arm would let go again straight away
    if (scrollY > 24) scrollTo({ top: 0, behavior: "instant" });
    t = 0; doing = "logo"; paint(0); sound.caper(0); say(); rest();
  }
  again.addEventListener("click", () => {
    if (doing === "logo" && t < caper.REST) { t = caper.REST; sound.hush(); caper.draw(t); say(); return; }
    fromTheTop();
  });
  // it's off until somebody asks for it, and asking for it plays the whole thing again
  sounds.addEventListener("click", () => {
    if (sound.on) sound.turnOff(); else { sound.turnOn(); fromTheTop(); }
    sounds.classList.toggle("on", sound.on);
    sounds.querySelector("span").textContent = sound.on ? "Hush" : "Hear it";
  });
  addEventListener("scroll", () => { if (doing !== "still") { if (!frame) was = performance.now(); go(); } }, { passive: true });
  document.addEventListener("visibilitychange", () => { waiting = document.hidden; if (waiting) sound.hold(); else sound.carryOn(); if (!waiting && doing !== "still") rest(); });
  still.addEventListener("change", () => { t = 0; start(); });
  // before the page is measured, because they take up room
  if (!still.matches) { again.hidden = false; sounds.hidden = !sound.can; }
  let size = "";
  new ResizeObserver(() => {
    const now = `${page.offsetWidth} ${page.offsetHeight} ${innerHeight > innerWidth ? "" : innerHeight}`;
    if (now === size) return;
    const fresh = !size;
    size = now;
    if (fresh) return start();
    plan();
    if (doing === "still") paint(total); else { if (doing === "line") long = Math.max(caper.LEG_LONG * scale, wanted(scrollY)); paint(doing === "line" ? long : 0); rest(); }
  }).observe(page);
})();
