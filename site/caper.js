/*
 * The logo, moving. The R's leg grows into an arm, loops over the name and taps the B on the
 * shoulder. The B looks round, finds nobody there, and turns back.
 *
 * The finished logo is what's in the page's own markup, so it's right before this runs and if it
 * never does. Everything here is measured in the logo's own units: a letter is 210 tall and a
 * stroke is 54 wide.
 */
const SVG = "http://www.w3.org/2000/svg";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** How far t is from a to b, from 0 to 1. */
const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const smooth = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const cubeIn = (v) => v * v * v;
/** Goes a little too far, then settles. */
const spring = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.4 * Math.pow(v - 1, 3) + 1.4 * Math.pow(v - 1, 2));
const set = (el, k, v) => { if (el.getAttribute(k) !== String(v)) el.setAttribute(k, v); };

/** Where everything is in the drawing. `arm` and `leg` are the same seven points, stretched out and tucked in. */
const LOGO = {"LB":[[0.0,-210.0,148.0,0.0],[164.0,-210.0,218.0,0.0],[234.0,-210.0,444.0,-0.0],[0.0,30.0,194.4,240.0],[207.7,30.0,393.7,240.0],[409.7,30.0,565.7,240.0],[581.7,30.0,747.7,240.0],[762.3,30.0,917.3,240.0]],"arm":[[825.35,143.0],[871.35,143.0],[877.35,165.0],[889.35,186.0],[901.35,205.0],[919.35,213.0],[949.35,213.0]],"leg":[[839.35,143.0],[856.35,148.0],[866.85,156.5],[874.6,168.25],[882.35,180.0],[887.35,195.0],[893.35,213.0]],"rest":"C991.4 213.0 1010.3 179.0 1010.3 97.0 V-313.3 C1010.3 -399.3 964.3 -437.3 906.3 -437.3 L817.2 -437.3 C792.8 -437.3 768.5 -431.9 745.6 -421.6 C722.8 -411.2 701.4 -395.8 682.9 -376.7 C664.4 -357.5 648.8 -334.5 636.8 -309.4 C624.8 -284.4 616.5 -257.3 612.2 -230.2 C607.9 -203.0 607.5 -175.9 610.9 -150.9 C614.3 -125.8 621.3 -102.9 631.2 -83.7 C641.1 -64.5 653.7 -49.1 668.0 -38.8 C682.2 -28.4 697.9 -23.0 713.7 -23.0","V":"M713.7 -23.0 C729.4 -23.0 745.2 -28.4 759.4 -38.8 C773.6 -49.1 786.3 -64.5 796.2 -83.7 C806.0 -102.9 813.1 -125.8 816.4 -150.9 C819.8 -175.9 819.5 -203.0 815.2 -230.2 C810.9 -257.3 802.6 -284.4 790.6 -309.4 C778.6 -334.5 762.9 -357.5 744.4 -376.7 C725.9 -395.8 704.6 -411.2 681.7 -421.6 C658.9 -431.9 634.5 -437.3 610.2 -437.3 L176.0 -437.3 C44.0 -437.3 -53.2 -405.0 -30.7 -349.3","C":"M818.5 -197.8 C817.6 -218.3 814.3 -239.4 808.8 -260.0 C803.3 -280.6 795.4 -300.8 785.5 -319.5 C775.5 -338.3 763.4 -355.8 749.7 -371.0 C735.9 -386.3 720.4 -399.4 703.7 -409.8 C687.0 -420.2 669.2 -427.8 650.8 -432.3","S":"M713.7 -23.0 C725.0 -23.0 736.4 -25.8 747.1 -31.2 C757.9 -36.7 768.1 -44.8 777.2 -55.2 C786.3 -65.7 794.2 -78.5 800.7 -93.2 C807.1 -107.8 812.0 -124.3 815.1 -142.0 C818.1 -159.6 819.3 -178.5 818.5 -197.8","GB":[[635.8,277.1,682.8,322.7],[697.4,277.9,743.5,322.0],[762.0,277.9,808.9,322.0],[831.2,277.9,864.9,322.0],[881.4,277.1,917.3,322.7]],"tip":[46.0,-200.0],"wrist":[-30.73,-349.33],"hide":520};

/** When things happen, in seconds. */
const AT = { twitch: 1, leg: 1.4, reach: 1.72, tap: 3.52, tapAgain: 3.93, slip: 4.04, look: 4.2, back: 5.26, creep: 5.5, last: 6.24, games: 6.5, rest: 7.4 };
/** How thick the B is when you see it from the side. */
const DEEP = 58;

function makeCaper(svg) {
  const all = (k) => [...svg.querySelectorAll(`[data-k="${k}"]`)], one = (k) => all(k)[0];
  const under = one("u"), cut = one("c"), over = one("v"), hand = one("h"), letters = all("l"), theR = one("r"), ticks = all("t"), games = all("g");
  // the B's side, which only shows while it's turning
  const side = Array.from({ length: 14 }, () => {
    const p = letters[0].cloneNode();
    p.setAttribute("data-k", "s"); p.setAttribute("fill", "#DDB886"); p.setAttribute("visibility", "hidden");
    letters[0].before(p);
    return p;
  });

  const pathOf = (d) => { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", d); return p; };
  const lengthOf = (d) => pathOf(d).getTotalLength();
  /** The R's leg, from tucked in (0) to stretched out (1). */
  const leg = (m) => {
    const p = LOGO.arm.map(([x, y], i) => { const [a, b] = LOGO.leg[i]; return `${(a + (x - a) * m).toFixed(1)} ${(b + (y - b) * m).toFixed(1)}`; });
    return `M${p[0]}C${p.slice(1, 4).join(" ")}C${p.slice(4, 7).join(" ")}`;
  };
  const whole = leg(1) + LOGO.rest, first = pathOf(whole), second = pathOf(LOGO.V);
  const legLong = lengthOf(leg(1)), firstLong = lengthOf(whole), cutLong = lengthOf(LOGO.C), cutFrom = firstLong + lengthOf(LOGO.S), END = firstLong + lengthOf(LOGO.V);
  const at = (s) => (s <= firstLong ? first.getPointAtLength(s) : second.getPointAtLength(s - firstLong));
  const degrees = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  // the hand's drawn a few degrees off the line it's on, so it eases into that at the end
  const end = at(END), off = { turn: 68 - degrees(at(END - 5), end), x: LOGO.wrist[0] - end.x, y: LOGO.wrist[1] - end.y };

  const show = (el, on) => set(el, "visibility", on ? "visible" : "hidden");
  const drawn = (el, n) => { set(el, "stroke-dasharray", `${Math.max(0, n).toFixed(1)} 9999`); show(el, n > 0.2); };
  const place = (el, x, y, sx, sy = sx) => set(el, "transform", `translate(${x} ${y}) scale(${Math.max(sx, 0.0001).toFixed(4)} ${Math.max(sy, 0.0001).toFixed(4)}) translate(${-x} ${-y})`);
  const foot = (b) => [(b[0] + b[2]) / 2, b[3]];

  /** How far round the B has turned. 0 faces right, 180 faces left. */
  const turned = (t) => {
    if (t < AT.look || t > 5.95) return 0;
    if (t < 4.54) return 156 * spring(part(t, AT.look, 4.54));
    if (t < AT.back) { const v = part(t, 4.54, AT.back); return 156 - 20 * Math.sin(v * Math.PI * 2) * Math.sin(v * Math.PI); }
    return 156 * (1 - spring(part(t, AT.back, 5.62)));
  };
  const leaning = (t) => (-8 * smooth(part(t, 4.36, 4.62)) + 7 * smooth(part(t, 4.8, 4.98)) - 9 * smooth(part(t, 5, 5.18))) * (1 - smooth(part(t, AT.back, 5.5)));
  const flinch = (t, when) => { const p = part(t, when, when + 0.3); return p > 0 && p < 1 ? Math.sin(p * Math.PI) * Math.exp(-p * 1.6) : 0; };

  function theB(t, pop, keep) {
    const b = LOGO.LB[0], [x, y] = foot(b), half = (b[2] - b[0]) / 2;
    const hit = (flinch(t, AT.tap) * 0.9 + flinch(t, AT.tapAgain) + flinch(t, AT.last) * 0.55) * keep;
    const sx = pop * (1 + 0.11 * hit), sy = pop * (1 - 0.2 * hit);
    const a = (turned(t) * keep * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), sideways = Math.abs(si) > 0.004;
    side.forEach((p) => show(p, sideways));
    if (!sideways) return place(letters[0], x, y, sx, sy);
    const hop = (Math.sin(part(t, AT.look, 4.5) * Math.PI) * 16 + Math.sin(part(t, AT.back, 5.56) * Math.PI) * 12) * keep, near = co >= 0 ? -1 : 1;
    // keep it clear of the I while it's facing the other way
    const x2 = x - (co < 0 ? Math.max(0, -co * half + (DEEP / 2) * Math.abs(si) - half) - co * 4 : 0);
    const slice = (el, z) => set(el, "transform", `translate(${x2.toFixed(2)} ${(y - hop).toFixed(2)}) rotate(${(leaning(t) * keep).toFixed(2)}) translate(${((z * DEEP) / 2 * si).toFixed(2)} 0) scale(${(sx * co).toFixed(4)} ${sy.toFixed(4)}) translate(${-x} ${-y})`);
    side.forEach((p, i) => slice(p, -near * (1 - (2 * i) / side.length)));
    slice(letters[0], near);
  }

  const pops = (t, i) => spring(part(t, 0.04 + i * 0.055, 0.34 + i * 0.055));
  function name(t, keep = 1) {
    theB(t, pops(t, 0), keep);
    LOGO.LB.slice(1).forEach((b, i) => place(i < 6 ? letters[i + 1] : theR, ...foot(b), pops(t, i + 1)));
  }

  /** The arm, s along its line. At the start of it there's only the R's leg, tucked in by however much `m` says. */
  function arm(s, m, turn = 0, legIn = 1) {
    if (s <= legLong + 0.01) {
      set(under, "d", leg(m)); set(under, "stroke-dasharray", "none"); show(under, legIn > 0.02); place(under, ...foot(LOGO.LB[7]), legIn);
      drawn(cut, 0); drawn(over, 0); show(hand, false);
      return;
    }
    set(under, "d", whole); under.removeAttribute("transform");
    drawn(under, Math.min(s, firstLong + 2)); drawn(over, s - firstLong); drawn(cut, Math.min(cutLong, s - cutFrom));
    const p = at(s), near = part(s, END - 64, END), size = spring(part(s - legLong, 20, 260));
    show(hand, size > 0.02);
    set(hand, "transform", `translate(${(p.x + off.x * near).toFixed(2)} ${(p.y + off.y * near).toFixed(2)}) rotate(${(degrees(at(Math.max(0, s - 5)), at(Math.min(END, s + 0.01))) + off.turn * near + turn).toFixed(2)}) scale(${size.toFixed(3)})`);
  }

  function marks(v) { ticks.forEach((el) => { show(el, v > 0.3); place(el, ...LOGO.tip, v); }); }
  function gamesAt(v) { games.forEach((el, i) => { const n = typeof v === "function" ? v(i) : v; show(el, n > 0.01); place(el, ...foot(LOGO.GB[i]), n); }); }

  /** How far the arm's got at a time. */
  function reach(t) {
    const { hide } = LOGO;
    if (t < AT.leg) return 0;
    if (t < AT.reach) return legLong;
    if (t < 3.38) return legLong + (END - 64 - legLong) * smooth(Math.pow(part(t, AT.reach, 3.3), 0.92));
    if (t < 3.56) return END - 64 + 64 * cubeIn(part(t, 3.38, AT.tap));
    if (t < AT.tapAgain) return END - 52 * Math.sin(part(t, 3.56, AT.tapAgain) * Math.PI);
    if (t < AT.creep) return END - hide * smooth(part(t, AT.slip, 4.36));
    if (t < 6.1) return END - hide + (hide - 64) * smooth(part(t, AT.creep, 6.1));
    return END - 64 + 64 * cubeIn(part(t, 6.1, AT.last));
  }

  // once "Games" has turned up it stays, until the whole thing's played again from the start
  let arrived = false;
  return {
    REST: AT.rest,
    /** For the sound, which follows the same moves (sound.js). */
    AT, END, reach, turned,
    /** How high the arm's end is, from 0 at the foot of the R to 1 along the top. */
    high: (s) => clamp((213 - at(s).y) / 650, 0, 1),
    /** When the leg's stretched right out and the arm's about to go. */
    REACH: AT.reach,
    LEG_LONG: legLong,
    /** Everything, as it is at a time. */
    draw(t) {
      name(t);
      const s = reach(t), m = t < AT.leg ? 0.3 * Math.sin(part(t, AT.twitch, 1.22) * Math.PI) : smooth(part(t, AT.leg, AT.reach));
      const wave = t < 3.4 ? 9 * Math.sin(t * 22) * part(s, legLong, legLong + 300) * part(END - s, 64, 420) : 46 * spring(part(t, 4.34, 4.64)) * (1 - smooth(part(t, 5.45, 5.7)));
      arm(s, m, wave, pops(t, 7));
      marks(t >= AT.last ? spring(part(t, AT.last, 6.42)) : t >= AT.tapAgain ? spring(part(t, AT.tapAgain, 4.03)) * (1 - part(t, 4.06, 4.14)) : spring(part(t, AT.tap, 3.64)) * (1 - part(t, 3.66, 3.72)));
      if (t < 1) arrived = false;
      gamesAt(arrived ? 1 : (i) => spring(part(t, AT.games + i * 0.055, AT.games + 0.32 + i * 0.055)));
    },
    /** Lets go. From wherever it was at time t, the arm goes back into the R as v goes from 0 to 1. The name stays. */
    letGo(t, v) {
      const from = reach(t), past = part(v, 0.68, 1);
      name(Math.max(t, 0.8), 1 - part(v, 0, 0.6));
      arm(v < 0.68 ? Math.max(legLong, from - (from - legLong) * cubeIn(v / 0.68)) : legLong, v < 0.68 ? (from ? 1 : 0) : Math.pow(1 - past, 2) * Math.cos(past * 9));
      marks(0); gamesAt(1); arrived = true;
    },
    /** Only the leg, from tucked in to stretched out. */
    stretch(m) { arm(legLong, m); },
    /** The page's own line has the leg while the arm's off down the page. */
    lend() { show(under, false); },
  };
}
