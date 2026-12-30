// D-11 pinning test — slice2 is a COMMISSIONED VISUAL ZONE with no sim engine.
//
// Why this file exists: the fullplant scene draws slice2 (zone pad, route legs, accordion card,
// the S6.1 audio pump reads slices['slice2'].loop) while no slice2 engine exists to tick. That is
// deliberate per DECISIONS.md D-11, not a bug — but the decision used to live only in three code
// comments. These assertions make it structural: if someone later builds a slice2 engine, or wires
// a quest/HUD to a slice2 production number, this test fails loudly and the ledger entry gets
// updated on purpose instead of discovered by accident. Do NOT 'fix' it by asserting a loop exists.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { GameSession } from '../src/ports/fullplant/browser/session.ts';

const ROOT = 'C:/AI_LAB/SteelX'; // same convention as the other content-reading tests
const questsDoc = JSON.parse(readFileSync(`${ROOT}/content/quests.json`, 'utf8'));
const seqDoc = JSON.parse(readFileSync(`${ROOT}/content/sequence/level1_draft.json`, 'utf8'));

const fresh = (): GameSession => new GameSession(questsDoc as any, seqDoc);

/** Walk the whole guided flow the way the probe scripts do (park gate forced open the F-12 way,
 *  same trick as fullplant_commissioning.test.ts) and tick the plant while doing it. */
function runWholeFlow(s: GameSession): void {
  const prog = s.tracker.snapshotProgress();
  for (const p of Object.values(prog)) {
    if (String(p.id).startsWith('l1_q')) { p.status = 'completed'; p.conditions_met = true; }
  }
  s.onboard.questProgressSnapshot = prog;
  s.tracker.restoreProgress(prog as any);
  for (let i = 0; i < 80 && s.onboard.index >= 0; i++) {
    const step = s.seqSteps[s.onboard.index];
    if (!step) break;
    if (step.type === 'build') s.confirmBuild();
    else if (step.type === 'park') s.onboardingComplete();
    else s.dismissCard();
    for (let k = 0; k < 10; k++) s.stepPlant();
  }
}

function contentJson(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) contentJson(p, out);
    else if (e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

describe('D-11: slice2 has no sim engine and no production metric', () => {
  it('keeps entry/loop null and no state, before AND after the whole guided flow', () => {
    const s = fresh();
    expect(s.slices['slice2'].entry).toBeNull();
    expect(s.slices['slice2'].loop).toBeNull();
    expect(s.stateOf('slice2')).toBeUndefined();
    expect(s.engineRunning('slice2')).toBe(false);
    runWholeFlow(s);
    expect(s.slices['slice2'].loop).toBeNull();
    expect(s.stateOf('slice2')).toBeUndefined();
    expect(s.engineRunning('slice2')).toBe(false);
    // no slice2 process event ever enters the plant event log (the audio pump maps events -> cues)
    expect(s.events.filter((e: any) => e.slice === 'slice2')).toEqual([]);
  });

  it('names no slice2 metric in any content JSON, so no quest can read one', () => {
    const files = contentJson(`${ROOT}/content`);
    expect(files.length).toBeGreaterThan(10); // guard: the walk really found the content tree
    const hits = files.filter((f) => readFileSync(f, 'utf8').includes('slice2'));
    expect(hits).toEqual([]);
  });
});
