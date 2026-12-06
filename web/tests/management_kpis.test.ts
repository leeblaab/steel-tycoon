import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../src/hub/catalog.ts';
import { extractManagementKpis } from '../src/ports/fullplant/browser/management_kpis.ts';

describe('management KPI projections against seeded 120-tick engine states', () => {
  it('resolves every HUD KPI path to a finite number for seed-11 scenarios', () => {
    const catalog = buildCatalog();
    const states: Record<string, any> = {};

    for (const id of ['slice1', 'slice3', 'slice4', 'slice5']) {
      const entry = catalog.find((item) => item.id === id);
      expect(entry, `missing catalog entry ${id}`).toBeTruthy();
      let state: any = entry!.module.fresh();
      for (let tick = 0; tick < 120; tick++) {
        state = entry!.module.advance(state);
      }
      states[id] = state;
    }

    const kpis = extractManagementKpis(
      states.slice1,
      states.slice3,
      states.slice4,
      states.slice5,
    );
    for (const [name, value] of Object.entries(kpis)) {
      expect(Number.isFinite(value), `${name} should resolve to a finite number`).toBe(true);
    }
  });

  it('fails loudly when a state field is renamed or absent', () => {
    expect(() => extractManagementKpis(
      { yard_stock_t: 1 },
      { buffer: [{ usable_t: 2 }] },
      { billet_yard_t: 3, counters: { charge_wait_ticks: 0, ladle_wait_ticks: 0, caster_wait_ticks: 0, heats_starved: 0 } },
      { product_yard_t: 4, counters: { mill_starved_ticks: 0, mill_wait_ticks: 0 } },
    )).not.toThrow();

    expect(() => extractManagementKpis(
      { yard_stock_t: 1 },
      { buffer: [{ usable_t: 2 }] },
      { billet_yard_t: 3, counters: { charge_wait_ticks: 0, ladle_wait_ticks: 0, caster_wait_ticks: 0, heats_starved: 0 } },
      { product_yard_t: 4, counters: { mill_starved_ticks: 0 } },
    )).toThrow(/slice5.counters.mill_wait_ticks/);
  });
});
