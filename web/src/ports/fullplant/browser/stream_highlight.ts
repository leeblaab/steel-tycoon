// PLAN_FORGED Stage 6 — tap-a-stream path highlight (pure projection, unit-tested).
// Tapping a stream strip highlights the WHOLE route that carries that material and dims the
// others. The mapping lives here as data so the test pins it; StreamStrips in main.tsx only
// paints what these functions return.

export const ALL_LEGS: Array<{ from: string; to: string }> = [
  { from: 'slice1', to: 'slice2' },
  { from: 'slice2', to: 'slice3' },
  { from: 'slice3', to: 'slice4' },
  { from: 'slice4', to: 'slice5' },
];

/** Legs carrying `stream` = the contiguous run of same-stream legs, extended across
 *  neighbours so a tapped stream lights its complete source->sink path (not one segment). */
export function highlightLegsForStream(legs: Array<{ from: string; to: string; stream: string }>, stream: string): Set<string> {
  const key = (l: { from: string; to: string }) => `${l.from}->${l.to}`;
  const hit = new Set<string>(legs.filter((l) => l.stream === stream).map(key));
  if (hit.size === 0) return hit;
  // Extend forward/backward while the neighbouring leg shares an endpoint with the run.
  let grew = true;
  while (grew) {
    grew = false;
    for (const l of legs) {
      if (hit.has(key(l))) continue;
      const touchesRun = [...hit].some((k) => {
        const [a, b] = k.split('->');
        return l.to === a || l.from === b;
      });
      // Extend only along the linear plant route — never sideways into unrelated legs.
      if (touchesRun && ALL_LEGS.some((r) => r.from === l.from && r.to === l.to)) {
        hit.add(key(l));
        grew = true;
      }
    }
  }
  return hit;
}

/** Opacity per leg given a tapped stream (null = nothing tapped -> default). Presentation
 *  numbers: highlighted legs pop to full, others dim to a quarter. */
export function legOpacity(defaultOpacity: number, highlighted: Set<string>, legKey: string): number {
  if (highlighted.size === 0) return defaultOpacity;
  return highlighted.has(legKey) ? Math.min(1, defaultOpacity * 2) : defaultOpacity * 0.25;
}

// ---------- heat-complete toast lines (pure projection over engine events) ----------
// A milestone event line -> the toast text (or null: most log lines are not milestones).

export function toastForEvent(event: string): string | null {
  const m = /^EAF taps (\S+): ([\d.]+)t metal -> ladle (\S+)$/.exec(event);
  if (m) return `Heat ${m[1]} tapped — ${m[2]} t metal to ladle ${m[3]}`;
  const c = /^CCM casts ladle (\S+): ([\d.]+)t billet -> billet yard$/.exec(event);
  if (c) return `Cast closed — ladle ${c[1]}: ${c[2]} t billets to the yard`;
  if (/^mill roll completes: ([\d.]+)t product -> product yard$/.test(event)) {
    return `Roll complete — ${/([\d.]+)t/.exec(event)![1]} t of rebar to the product yard`;
  }
  const d = /^dispatch move starts for order (\S+): ([\d.]+)t$/.exec(event);
  if (d) return `Order ${d[1]} shipping — ${d[2]} t leaves the yard`;
  if (event === 'plant_clock_started') return 'Plant clock running — material will start to flow';
  return null;
}

/** Cap the toast queue so a fast-forward burst can never stack an unreadable wall. */
export function pushToast<T>(queue: T[], item: T, cap = 3): T[] {
  const next = [...queue, item];
  return next.length > cap ? next.slice(next.length - cap) : next;
}
