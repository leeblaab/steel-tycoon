// PLAN_FORGED Stage 6 — cutaway info cards driven by REAL sim phases (no invented state).
// Pure projections: engine state in -> SVG stage index + caption out. The SVG animation in
// onboarding_ui.tsx only ever displays what these functions return, so a card can never
// show a phase the plant is not actually in (determinism rule 5).

export interface CutawayView {
  card_id: string;
  title: string;
  stage: number;          // -1 = standby shell; 0..3 = charge/melt/refine(or reduce)/tap(or fault)
  stage_label: string;    // shown under the SVG
  lines: string[];        // live numbers from the engine state (SME copy lives in cards)
}

// ---------- EAF cross-section: charge -> melt -> refine -> tap ----------
// Grounded on the S2.0 heat-phase contract (slice4_sim.ts HEAT_PHASE_BANDS): eaf.heat_phase
// is a pure derivation from the cycle countdown, so the card shows the SAME phase band that
// drives the slice-4 EAF animation — one source of truth, two views.

const EAF_STAGE_LABELS = ['charging scrap + DRI into the shell', 'melting — arc on, bath liquid', 'refining at the ladle (LRF)', 'tapping: metal -> ladle, slag off'];
const EAF_IDX: Record<string, number> = { charge: 0, melt: 1, refine: 2, tap: 3 };

export function eafCutawayView(s4: Record<string, any> | null): CutawayView | null {
  if (!s4) return null;
  const phase: string | null = s4.eaf?.heat_phase ?? null;
  const stage = phase ? EAF_IDX[phase] : -1;
  const label = phase ? EAF_STAGE_LABELS[EAF_IDX[phase]] : 'furnace standby — no heat on the countdown';

  const lines: string[] = [];
  if (phase) {
    const ch = (s4.charges ?? []).find((c: any) => c.charge_id === s4.eaf?.busy_charge_id);
    if (ch) lines.push(`heat ${ch.charge_id} on the countdown`);
    lines.push(`bath: ${(s4.eaf?.bath_t ?? 0).toFixed(1)} t`);
    lines.push(`phase progress: ${Math.round((s4.eaf?.phase_progress ?? 0) * 100)}%`);
  } else {
    const waiting = (s4.charges ?? []).some((c: any) => c.status === 'delivered');
    lines.push(waiting ? 'charge delivered — awaiting a free ladle' : 'no charge at the feed interface');
  }
  const ladles: any[] = s4.ladles ?? [];
  lines.push(`ladles busy: ${ladles.filter((l) => l.status !== 'free').length} / ${ladles.length}`);
  return { card_id: 'cutaway_eaf', title: 'Inside the EAF — live phase', stage, stage_label: label, lines };
}

// ---------- DRI shaft cross-section: feed -> reduction -> discharge / trip ----------
// Slice 3 state fields read (slice3_sim.ts): drp_tripped_until vs tick, buffer_t. The
// starve/full thresholds are CONFIG, not state — the caller passes them from the slice-3
// scenario config (defaults = that scenario's values; never invented numbers).

export function driCutawayView(
  s3: Record<string, any> | null,
  thresholds?: { starve_t?: number; full_t?: number },
): CutawayView | null {
  if (!s3) return null;
  const tripped = (s3.drp_tripped_until ?? 0) > (s3.tick ?? 0);
  const buf: number = s3.buffer_t ?? 0;
  const starve = thresholds?.starve_t ?? 10.0;
  const fullAt = thresholds?.full_t ?? 25.0;

  let stage: number;
  let label: string;
  if (tripped) { stage = 3; label = 'DRP TRIPPED — reduction halted, gas off'; }
  else if (buf >= fullAt) { stage = 2; label = 'discharge refused — buffer FULL'; }
  else if (buf <= starve) { stage = 1; label = 'buffer STARVED — shaft still reducing'; }
  else { stage = 0; label = 'reducing: gas rises, ore descends'; }

  const lines: string[] = [
    `shaft status: ${tripped ? `TRIPPED until tick ${s3.drp_tripped_until}` : 'reducing'}`,
    `buffer: ${buf.toFixed(0)} t (starved < ${starve} t, full >= ${fullAt} t)`,
  ];
  return { card_id: 'cutaway_dri', title: 'Inside the DRP shaft — live phase', stage, stage_label: label, lines };
}
