// PLAN_FORGED Stage 6 — WebAudio synth kit (zero asset budget: every sound is generated).
// Pure event -> sound mapping: this module NEVER reads or mutates sim state. It consumes
// the {tick, slice, event} rows the engines already emit (event vocabulary = the audit
// trail), so determinism rule 5 holds: audio is a pure projection of state transitions.
//
// The melt-roar -> tap-quiet contrast (PLAN_FORGED): while an EAF heat burns, a continuous
// filtered-noise roar plays; when the heat taps, the roar ducks hard and a bright chime
// marks the pour. That drop in level IS the sound of tapping.

export type SoundCue = 'clang' | 'thud' | 'alarm' | 'chime' | 'roar_on' | 'roar_off' | 'confirm';

export interface AudioKit {
  play(cue: SoundCue): void;
  setMuted(m: boolean): void;
  muted(): boolean;
}

// Browsers block audio until a user gesture; the kit stays dormant until unlock().
export function createAudioKit(): AudioKit {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let roarGain: GainNode | null = null;
  let roarNodes: AudioScheduledSourceNode[] = [];
  let muted = false;

  try { muted = typeof localStorage !== 'undefined' && localStorage.getItem('steelx-mute') === '1'; } catch { /* private mode */ }

  function ensure(): boolean {
    if (muted) return false;
    if (ctx) return true;
    const AC = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC() as AudioContext;
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  /** Call from any first user gesture (pointerdown) — unlocks the context. */
  function unlock(): void { if (!muted && ctx && ctx.state === 'suspended') void ctx.resume(); }

  function noiseBuffer(seconds: number): AudioBuffer {
    const b = ctx!.createBuffer(1, Math.max(1, Math.floor(ctx!.sampleRate * seconds)), ctx!.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function env(g: GainNode, t0: number, peak: number, attack: number, decay: number): void {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  }

  function clang(): void {
    // Metallic hit: inharmonic partials over a noise snap (build confirm / equipment).
    const t = ctx!.currentTime;
    for (const [f, a] of [[440, 0.18], [1173, 0.12], [2137, 0.07]] as Array<[number, number]>) {
      const o = ctx!.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      const g = ctx!.createGain();
      env(g, t, a, 0.004, 0.28);
      const hp = ctx!.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 300;
      o.connect(g).connect(hp).connect(master!);
      o.start(t); o.stop(t + 0.35);
    }
    const n = ctx!.createBufferSource();
    n.buffer = noiseBuffer(0.06);
    const ng = ctx!.createGain();
    env(ng, t, 0.12, 0.002, 0.05);
    const bp = ctx!.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2600;
    n.connect(ng).connect(bp).connect(master!);
    n.start(t);
  }

  function thud(): void {
    // Placement thud: low sine drop + short filtered noise (dust-and-concrete feel).
    const t = ctx!.currentTime;
    const o = ctx!.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    const g = ctx!.createGain();
    env(g, t, 0.5, 0.006, 0.3);
    o.connect(g).connect(master!);
    o.start(t); o.stop(t + 0.4);
    const n = ctx!.createBufferSource();
    n.buffer = noiseBuffer(0.12);
    const ng = ctx!.createGain();
    env(ng, t, 0.25, 0.003, 0.1);
    const lp = ctx!.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    n.connect(ng).connect(lp).connect(master!);
    n.start(t);
  }

  function alarm(): void {
    // Two-tone plant alarm (trip / starvation): short, never looping.
    const t = ctx!.currentTime;
    [660, 520].forEach((f, i) => {
      const o = ctx!.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = ctx!.createGain();
      env(g, t + i * 0.18, 0.22, 0.01, 0.16);
      o.connect(g).connect(master!);
      o.start(t + i * 0.18); o.stop(t + i * 0.18 + 0.2);
    });
  }

  function chime(): void {
    // Bright bell for milestone completions (heat tapped, cast closed, order shipped).
    const t = ctx!.currentTime;
    for (const [f, a] of [[1318, 0.16], [1975, 0.1], [2637, 0.06]] as Array<[number, number]>) {
      const o = ctx!.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx!.createGain();
      env(g, t, a, 0.005, 0.6);
      o.connect(g).connect(master!);
      o.start(t); o.stop(t + 0.7);
    }
  }

  function confirm(): void {
    // Small UI blip for build confirmation (before the physical thud lands).
    const t = ctx!.currentTime;
    const o = ctx!.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(780, t + 0.09);
    const g = ctx!.createGain();
    env(g, t, 0.16, 0.005, 0.12);
    o.connect(g).connect(master!);
    o.start(t); o.stop(t + 0.2);
  }

  function roarOn(): void {
    if (roarGain) return; // already roaring — one arc furnace, one roar
    const t = ctx!.currentTime;
    roarGain = ctx!.createGain();
    roarGain.gain.setValueAtTime(0.0001, t);
    roarGain.gain.exponentialRampToValueAtTime(0.16, t + 1.2); // fade the arc up over ~1s
    const lp = ctx!.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 480; lp.Q.value = 0.7;
    const n = ctx!.createBufferSource();
    n.buffer = noiseBuffer(2);
    n.loop = true;
    // Slow arc-current wobble on the roar level (subtle, deterministic-ish feel is fine —
    // this is presentation noise, not sim state).
    const lfo = ctx!.createOscillator();
    lfo.frequency.value = 0.7;
    const lfoG = ctx!.createGain();
    lfoG.gain.value = 0.035;
    lfo.connect(lfoG).connect(roarGain.gain);
    n.connect(lp).connect(roarGain).connect(master!);
    n.start(t); lfo.start(t);
    roarNodes = [n, lfo];
  }

  function roarOff(): void {
    if (!roarGain) return;
    const t = ctx!.currentTime;
    const g = roarGain;
    const nodes = roarNodes;
    roarGain = null; roarNodes = [];
    // Tap-quiet: the roar ducks FAST (0.25s) — the sudden silence is the cue.
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    for (const n of nodes) { try { n.stop(t + 0.3); } catch { /* already stopped */ } }
  }

  function play(cue: SoundCue): void {
    if (!ensure()) return;
    if (ctx!.state === 'suspended') void ctx!.resume();
    switch (cue) {
      case 'clang': return clang();
      case 'thud': return thud();
      case 'alarm': return alarm();
      case 'chime': return chime();
      case 'confirm': return confirm();
      case 'roar_on': return roarOn();
      case 'roar_off': return roarOff();
    }
  }

  function setMuted(m: boolean): void {
    muted = m;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('steelx-mute', m ? '1' : '0'); } catch { /* ignore */ }
    if (m) {
      roarOff();
      if (ctx) void ctx.suspend();
    } else if (ctx) {
      void ctx.resume();
    }
  }

  if (typeof window !== 'undefined') {
    // First-interaction unlock (PLAN_FORGED): one global gesture arms the context.
    const h = () => unlock();
    window.addEventListener('pointerdown', h, { passive: true });
  }

  return { play, setMuted, muted: () => muted };
}

// ---------- event -> cue mapping (pure; unit-tested) ----------

/** Classify one engine event line into zero or more cues. Unknown lines are silent —
 *  the log stays readable without a sound per row. */
export function cuesForEvent(event: string): SoundCue[] {
  if (/heat starts for/.test(event)) return ['roar_on'];
  if (/EAF taps /.test(event)) return ['roar_off', 'chime'];
  if (/CCM casts ladle/.test(event)) return ['chime'];
  if (/mill roll completes/.test(event) || /bundles strapped/.test(event)) return ['clang'];
  if (/dispatch move starts for order/.test(event)) return ['chime'];
  if (/TRIP fires|SKIPPED: buffer short|missed deadline|starvation|refused/.test(event)) return ['alarm'];
  if (/quest_done:/.test(event)) return ['chime'];
  return [];
}

/** True when the EAF roar should be running, from the last relevant event line. */
export function roarActiveAfterEvent(prev: boolean, event: string): boolean {
  if (/heat starts for/.test(event)) return true;
  if (/EAF taps /.test(event)) return false;
  return prev;
}
