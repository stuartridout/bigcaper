/*
 * What the caper sounds like. There are no sound files. It's all made here, from the same moves
 * the logo makes, so the whistle goes up when the hand goes up and the taps land when it does.
 *
 * It's off until somebody presses the button. Browsers won't let a page make a noise before that,
 * and it'd be rude anyway.
 */

/** Plays the caper on `ctx`, into `out`. It starts at `when`, from `from` seconds in. Gives back what's playing, so it can be stopped. */
function playCaper(ctx, out, caper, when, from = 0) {
  const { AT, END, LEG_LONG } = caper, kit = soundKit(ctx, out), at = (t) => when + t - from;
  const speed = (t) => Math.abs(caper.reach(t + 0.01) - caper.reach(t - 0.01)) / 0.02;
  const wiggle = (t) => 1 + 0.02 * Math.sin(t * 22);
  /** Only what's still to come. A sound that's part way through when it starts isn't missed, it's joined. */
  const slide = (a, b, o) => { const start = Math.max(a, from); if (b - start > 0.04) kit.slide(at(start), start, b, o); };
  const hit = (t, play) => { if (t >= from) play(at(t)); };

  // the leg stirs, then stretches
  slide(AT.twitch, 1.22, { pitch: (t) => 190 + 90 * Math.sin(part(t, AT.twitch, 1.22) * Math.PI), loud: (t) => 0.2 * Math.sin(part(t, AT.twitch, 1.22) * Math.PI) });
  slide(AT.leg, AT.reach, { pitch: (t) => 170 + 90 * smooth(part(t, AT.leg, AT.reach)), loud: (t) => 0.34 * Math.sin(part(t, AT.leg, AT.reach + 0.05) * Math.PI * 0.62) * (1 - 0.8 * part(t, AT.reach - 0.08, AT.reach)), rubber: 0.5 });
  // off it goes: up the side, over the top, round the loop and back up. The whistle's as high as the hand is
  slide(AT.reach, 3.4, {
    pitch: (t) => { const s = caper.reach(t); return 250 * Math.pow(2, 1.5 * caper.high(s) + (0.3 * (s - LEG_LONG)) / END) * wiggle(t); },
    loud: (t) => (0.12 + 0.38 * Math.sqrt(Math.min(1, speed(t) / 2600))) * part(t, AT.reach, AT.reach + 0.05) * (1 - part(t, 3.2, 3.4)), breath: 0.5,
  });
  hit(AT.tap, (w) => kit.tap(w, 0.9));
  hit(AT.tapAgain, (w) => kit.tap(w, 1, 1.06));
  // it's off, quick
  slide(AT.slip, 4.38, { pitch: (t) => 980 * Math.pow(2, -1.5 * smooth(part(t, AT.slip, 4.36))), loud: (t) => 0.46 * Math.pow(Math.sin(part(t, AT.slip, 4.38) * Math.PI), 0.6), breath: 1.1 });
  // the B looks round. Who's there?
  const round = (t) => caper.turned(t) / 156;
  const boing = (a, sign, size) => slide(a, a + 0.52, {
    pitch: (t) => 175 * Math.pow(2, 0.95 * round(t)) * (1 + 0.11 * Math.exp(-(t - a) * 7) * Math.sin((t - a) * 2 * Math.PI * 21 * sign)),
    loud: (t) => size * Math.min(1, (t - a) / 0.015) * Math.exp(-(t - a) * 5.2) * (1 - part(t, a + 0.42, a + 0.52)), wood: true,
  });
  boing(AT.look, 1, 0.8);
  hit(4.5, (w) => kit.thud(w, 0.3));
  boing(AT.back, -1, 0.62);
  hit(5.56, (w) => kit.thud(w, 0.34));
  // back it creeps, on tiptoe, for one more
  slide(AT.creep, 6.1, {
    pitch: (t) => 400 * Math.pow(2, 0.85 * part(t, AT.creep, 6.1)),
    loud: (t) => 0.26 * Math.pow(Math.abs(Math.sin(part(t, AT.creep, 6.1) * Math.PI * 3)), 0.8), breath: 0.4,
  });
  hit(AT.last, (w) => kit.tap(w, 0.85, 1.12));
  return kit;
}

/** The arm shooting back into the R, from however far out it was. It takes `long` seconds, and it's home at 0.68 of the way. */
function playLetGo(ctx, out, caper, when, far, long) {
  const kit = soundKit(ctx, out), home = long * 0.68, out_ = clamp((far - caper.LEG_LONG) / (caper.END - caper.LEG_LONG), 0, 1);
  if (out_ < 0.02) return kit;
  const go = (t) => Math.pow(t / home, 3);
  kit.slide(when, 0, home, { pitch: (t) => 240 * Math.pow(2, (0.5 + 1.5 * out_) * (1 - go(t))), loud: (t) => (0.24 + 0.3 * (t / home)) * Math.min(1, t / 0.03) * (1 - part(t, home - 0.03, home)), breath: 1.2 });
  // and it twangs when it gets there
  kit.tap(when + home, 0.7, 0.72);
  kit.slide(when + home, 0, 0.4, { pitch: (t) => 150 * (1 + 0.2 * Math.exp(-t * 8) * Math.sin(t * 2 * Math.PI * 17)), loud: (t) => 0.6 * Math.min(1, t / 0.008) * Math.exp(-t * 9) * (1 - part(t, 0.32, 0.4)), wood: true });
  return kit;
}

/** The few noises everything's made from. */
function soundKit(ctx, out) {
  const bus = new GainNode(ctx), going = [];
  bus.connect(out);
  const keep = (node) => { going.push(node); return node; };
  const chain = (...nodes) => { nodes.reduce((a, b) => (a.connect(b), b)); return nodes[nodes.length - 1]; };
  // a second of hiss, the same one every time
  const hiss = soundKit.hiss?.sampleRate === ctx.sampleRate ? soundKit.hiss : (soundKit.hiss = (() => {
    const b = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate }), d = b.getChannelData(0);
    let n = 7;
    for (let i = 0; i < d.length; i++) { n = (n * 16807) % 2147483647; d[i] = (n / 2147483647) * 2 - 1; }
    return b;
  })());
  const WHISTLE = [0, 1, 0.16, 0.09, 0.03], WOOD = [0, 1, 0.42, 0.3, 0.16, 0.1, 0.05];
  const wave = (n) => new PeriodicWave(ctx, { real: n.map(() => 0), imag: n });

  /** A note that slides about. `pitch` and `loud` say what it's doing at a time, from a to b. */
  function slide(when, a, b, { pitch, loud, breath = 0, rubber = 0, wood = false }) {
    const long = b - a, steps = Math.max(8, Math.ceil(long * 200)), curve = (f) => Float32Array.from({ length: steps + 1 }, (_, i) => f(a + (long * i) / steps));
    const hz = curve(pitch), vol = curve(loud);
    vol[0] = 0; vol[steps] = 0;
    const amount = new GainNode(ctx, { gain: 0 });
    amount.gain.setValueCurveAtTime(vol, when, long);
    amount.connect(bus);
    const note = keep(new OscillatorNode(ctx, { periodicWave: wave(wood ? WOOD : WHISTLE), frequency: hz[0] }));
    note.frequency.setValueCurveAtTime(hz, when, long);
    chain(note, new BiquadFilterNode(ctx, { type: "lowpass", frequency: wood ? 1500 : 3200, Q: 0.5 }), new GainNode(ctx, { gain: wood ? 0.8 : 0.5 }), amount);
    note.start(when); note.stop(when + long);
    if (breath) {
      const air = keep(new AudioBufferSourceNode(ctx, { buffer: hiss, loop: true })), band = new BiquadFilterNode(ctx, { type: "bandpass", Q: 3, frequency: hz[0] * 2 });
      band.frequency.setValueCurveAtTime(hz.map((f) => f * 2), when, long);
      chain(air, band, new GainNode(ctx, { gain: breath * 0.5 }), amount);
      air.start(when); air.stop(when + long);
    }
    if (rubber) {
      // rubber squeaks because it sticks and lets go, over and over, faster and faster
      const stick = keep(new OscillatorNode(ctx, { type: "sawtooth", frequency: 38 }));
      stick.frequency.setValueCurveAtTime(curve((t) => 38 + 60 * part(t, a, b)), when, long);
      chain(stick, new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1150, Q: 5 }), new GainNode(ctx, { gain: rubber }), amount);
      stick.start(when); stick.stop(when + long);
    }
  }

  /** A sound that starts at once and dies away. */
  function ring(when, hz, gain, long, drop = 1, type = "sine") {
    const o = keep(new OscillatorNode(ctx, { type, frequency: hz })), g = new GainNode(ctx, { gain: 0 });
    o.frequency.setValueAtTime(hz, when); o.frequency.exponentialRampToValueAtTime(hz * drop, when + long);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + 0.002); g.gain.exponentialRampToValueAtTime(0.0008, when + long); g.gain.linearRampToValueAtTime(0, when + long + 0.01);
    chain(o, g, bus); o.start(when); o.stop(when + long + 0.02);
  }

  /** A gloved finger on something hollow. */
  function tap(when, size = 1, tune = 1) {
    ring(when, 520 * tune, 0.5 * size, 0.09, 0.86);
    ring(when, 1240 * tune, 0.2 * size, 0.045, 0.9);
    ring(when, 190 * tune, 0.62 * size, 0.13, 0.6);
    const click = keep(new AudioBufferSourceNode(ctx, { buffer: hiss })), g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0.5 * size, when); g.gain.exponentialRampToValueAtTime(0.001, when + 0.018);
    chain(click, new BiquadFilterNode(ctx, { type: "bandpass", frequency: 2100, Q: 0.9 }), g, bus);
    click.start(when, 0.1); click.stop(when + 0.02);
  }

  /** The B coming down after its little hop. */
  const thud = (when, size = 1) => ring(when, 130, size, 0.12, 0.55);

  return { slide, tap, thud, bus, stop() { const now = ctx.currentTime; bus.gain.setTargetAtTime(0, now, 0.012); going.forEach((n) => { try { n.stop(now + 0.08); } catch { /* it had finished */ } }); } };
}

/** A speaker for the page: everything goes through here, and comes out even and in a small room. */
function soundOut(ctx) {
  const level = new GainNode(ctx, { gain: 0.6 }), even = new DynamicsCompressorNode(ctx, { threshold: -14, knee: 10, ratio: 3, attack: 0.004, release: 0.12 });
  const long = Math.round(ctx.sampleRate * 0.22), room = new AudioBuffer({ length: long, sampleRate: ctx.sampleRate, numberOfChannels: 2 });
  for (let c = 0, n = 11; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < long; i++) { n = (n * 16807) % 2147483647; d[i] = ((n / 2147483647) * 2 - 1) * Math.exp((-7 * i) / long); } }
  level.connect(even); even.connect(ctx.destination);
  const wet = new GainNode(ctx, { gain: 0.16 });
  level.connect(new ConvolverNode(ctx, { buffer: room })).connect(wet).connect(even);
  return level;
}

/** The sound on the page. line.js says when, and asks it what time it is, so that the picture keeps up with the sound. */
function makeSound(caper) {
  let ctx = null, out = null, on = false, now = null;
  const Context = window.AudioContext;
  const hush = () => { now?.kit.stop(); now = null; };
  const start = (play) => { hush(); now = { ...play(ctx.currentTime + 0.05), asked: performance.now() }; };
  return {
    can: Boolean(Context && window.AudioBufferSourceNode),
    get on() { return on; },
    /** Only ever from a press. */
    turnOn() {
      if (!ctx) {
        // an iPhone on silent mutes a page. Somebody who's pressed this wants to hear it
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* an older one */ }
        ctx = new Context(); out = soundOut(ctx);
      }
      on = true; ctx.resume().catch(() => {});
    },
    turnOff() { on = false; hush(); setTimeout(() => { if (!on) ctx?.suspend().catch(() => {}); }, 200); },
    caper(from) { if (on) start((when) => ({ kit: playCaper(ctx, out, caper, when, from), when, from, timed: true })); },
    letGo(far, long) { if (on) start((when) => ({ kit: playLetGo(ctx, out, caper, when - 0.04, far, long) })); },
    /** Two on the button at the foot of the page. */
    taps(gap) { if (on) start((when) => { const kit = soundKit(ctx, out); kit.tap(when - 0.05 + gap, 0.9); kit.tap(when - 0.05 + gap * 2, 1, 1.06); return { kit }; }); },
    hush,
    /** Where the caper's got to, going by what's coming out of the speaker. Nothing if there's no sound to go by. */
    time() {
      if (!now?.timed) return null;
      // it takes a moment to wake up. If it doesn't, the picture carries on without it
      if (ctx.state !== "running") { if (performance.now() - now.asked < 600) return now.got ?? now.from; hush(); return null; }
      return (now.got = Math.max(now.from, now.from + ctx.currentTime - now.when - Math.min(0.4, ctx.outputLatency || 0)));
    },
    hold() { ctx?.suspend().catch(() => {}); },
    carryOn() { if (!on) return; if (now) now.asked = performance.now(); ctx?.resume().catch(() => {}); },
  };
}
