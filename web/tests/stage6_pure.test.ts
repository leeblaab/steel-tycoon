// PLAN_FORGED Stage 6 — pure-projection tests for the juice & learning layer.
// These pin the three pure modules (audio cue mapping, stream highlight/toasts,
// cutaway card views) so the DOM/3D layers in main.tsx can only ever paint what
// these functions return from REAL engine state (determinism rule 5).
import { describe, it, expect } from 'vitest';
import { cuesForEvent, roarActiveAfterEvent } from '../src/ports/fullplant/browser/audio_kit.ts';
import { ALL_LEGS, highlightLegsForStream, legOpacity, toastForEvent, pushToast } from '../src/ports/fullplant/browser/stream_highlight.ts';
import { eafCutawayView, driCutawayView } from '../src/ports/fullplant/browser/cutaway_cards.ts';

// The same route table main.tsx uses (STREAM colors elided — highlight is structural).
const LEGS = [
  { from: 'slice1', to: 'slice2', stream: 'scrap' },
  { from: 'slice2', to: 'slice3', stream: 'ore' },
  { from: 'slice3', to: 'slice4', stream: 'dri' },
  { from: 'slice4', to: 'slice5', stream: 'billet_hot' },
];

describe('S6.1 audio cue mapping (pure)', () => {
  it('heat start -> roar on; tap -> roar off + chime', () => {
    expect(cuesForEvent('heat starts for C001 (92.5t)')).toEqual(['roar_on']);
    expect(cuesForEvent('EAF taps C001: 88.0t metal -> ladle L1')).toEqual(['roar_off', 'chime']);
  });
  it('mills clang, casts/dispatch/quests chime, faults alarm', () => {
    expect(cuesForEvent('mill roll completes: 12.5t product -> product yard')).toEqual(['clang']);
    expect(cuesForEvent('CCM casts ladle L2: 40.0t billet -> billet yard')).toEqual(['chime']);
    expect(cuesForEvent('dispatch move starts for order O1: 30.0t')).toEqual(['chime']);
    expect(cuesForEvent('quest_done:slice3')).toEqual(['chime']);
    expect(cuesForEvent('DRP TRIP fires at tick 42')).toEqual(['alarm']);
    expect(cuesForEvent('SKIPPED: buffer short of feed')).toEqual(['alarm']);
  });
  it('unmapped lines make no sound', () => {
    expect(cuesForEvent('belt move starts')).toEqual([]);
  });
  it('roar latch: on at heat start, off at tap, unchanged otherwise', () => {
    let r = roarActiveAfterEvent(false, 'heat starts for C001 (92.5t)');
    expect(r).toBe(true);
    r = roarActiveAfterEvent(r, 'belt move starts'); // unrelated line keeps the latch
    expect(r).toBe(true);
    r = roarActiveAfterEvent(r, 'EAF taps C001: 88.0t metal -> ladle L1');
    expect(r).toBe(false);
  });
});

describe('S6.3 stream highlight + toasts (pure)', () => {
  it('ALL_LEGS mirrors the plant route order', () => {
    expect(ALL_LEGS.map((l) => `${l.from}->${l.to}`)).toEqual([
      'slice1->slice2', 'slice2->slice3', 'slice3->slice4', 'slice4->slice5',
    ]);
  });
  it('tapping any leg highlights the whole linear route (contiguous run)', () => {
    for (const leg of LEGS) {
      const hi = highlightLegsForStream(LEGS, leg.stream);
      expect(hi.size).toBe(4); // single linear chain: every leg is on it
    }
  });
  it('unknown stream highlights nothing', () => {
    expect(highlightLegsForStream(LEGS, 'lime').size).toBe(0);
  });
  it('legOpacity: no tap -> default; tapped route pops, none dimmed away from route', () => {
    const hi = new Set(['slice2->slice3']);
    expect(legOpacity(0.5, new Set(), 'slice2->slice3')).toBe(0.5);
    expect(legOpacity(0.5, hi, 'slice2->slice3')).toBe(1);       // pop (capped at 1)
    expect(legOpacity(0.5, hi, 'slice4->slice5')).toBeCloseTo(0.125); // dim
  });
  it('milestone events -> toast lines; ordinary log lines -> null', () => {
    expect(toastForEvent('EAF taps C001: 88.0t metal -> ladle L1')).toContain('Heat C001 tapped');
    expect(toastForEvent('CCM casts ladle L2: 40.0t billet -> billet yard')).toContain('Cast closed');
    expect(toastForEvent('mill roll completes: 12.5t product -> product yard')).toContain('Roll complete');
    expect(toastForEvent('dispatch move starts for order O7: 30.0t')).toContain('Order O7 shipping');
    expect(toastForEvent('plant_clock_started')).toContain('Plant clock running');
    expect(toastForEvent('belt move starts')).toBeNull();
  });
  it('toast queue capped (fast-forward cannot wall the screen)', () => {
    let q: string[] = [];
    for (let i = 0; i < 5; i++) q = pushToast(q, `t${i}`);
    expect(q).toEqual(['t2', 't3', 't4']);
  });
});

describe('S6.2 cutaway views (pure projections of engine state)', () => {
  it('null state -> no card (slice not running yet)', () => {
    expect(eafCutawayView(null)).toBeNull();
    expect(driCutawayView(null)).toBeNull();
  });
  it('EAF standby: stage -1, ladle line still shown', () => {
    const v = eafCutawayView({ eaf: { heat_phase: null }, charges: [], ladles: [{ status: 'free' }] });
    expect(v!.stage).toBe(-1);
    expect(v!.stage_label).toContain('standby');
    expect(v!.lines.some((l) => l.includes('ladles busy: 0 / 1'))).toBe(true);
  });
  it('EAF phases map to the HEAT_PHASE_BANDS contract (charge/melt/refine/tap)', () => {
    const s4 = {
      eaf: { heat_phase: 'melt', busy_charge_id: 'C001', bath_t: 92.5, phase_progress: 0.42 },
      charges: [{ charge_id: 'C001', status: 'melting' }],
      ladles: [{ status: 'busy' }, { status: 'free' }],
    };
    const v = eafCutawayView(s4)!;
    expect(v.stage).toBe(1);
    expect(v.lines).toContain('heat C001 on the countdown');
    expect(v.lines).toContain('bath: 92.5 t');
    expect(v.lines).toContain('phase progress: 42%');
    expect(v.lines.some((l) => l.includes('ladles busy: 1 / 2'))).toBe(true);
    for (const [phase, stage] of [['charge', 0], ['refine', 2], ['tap', 3]] as const) {
      expect(eafCutawayView({ ...s4, eaf: { ...s4.eaf, heat_phase: phase } })!.stage).toBe(stage);
    }
  });
  it('DRI shaft: trip beats full/starve; thresholds come from config, not invented state', () => {
    const tripped = driCutawayView({ tick: 45, drp_tripped_until: 60, buffer_t: 15 })!;
    expect(tripped.stage).toBe(3);
    expect(tripped.lines[0]).toContain('TRIPPED until tick 60');
    const full = driCutawayView({ tick: 10, drp_tripped_until: 0, buffer_t: 27 })!;
    expect(full.stage).toBe(2);
    const starved = driCutawayView({ tick: 10, drp_tripped_until: 0, buffer_t: 8 })!
      ;
    expect(starved.stage).toBe(1);
    const normal = driCutawayView({ tick: 10, drp_tripped_until: 0, buffer_t: 15 })!;
    expect(normal.stage).toBe(0);
    // config override changes the boundary (fixture scenario values)
    expect(driCutawayView({ tick: 10, buffer_t: 15 }, { starve_t: 20 })!.stage).toBe(1);
  });
});
