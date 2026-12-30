// SteelX full-plant overview — GAMEPLAY HOME (Roadmap V3 Phase 1, GENERAL-LAYOUT
// GAMEPLAY CONTRACT marked 25.10): one continuous scene, all slices visible; this view is
// where play happens (drill-in slices are sub-views). Live sim via GameSession (hub's
// HubTickLoop + registry + quest tracker — slice modules untouched); painted zones from the
// LAYOUT table (layout.ts, Z-shape data); two-tier tap: zone click -> selection rim + live
// inspection card in the right-panel accordion HUD; locked zones dimmed; sim-driven flow
// animation (glow/pulses read tick state, never decorative loops).
import * as React from 'react';
import rd from 'react-dom/client';
const createRoot = rd.createRoot;
import { Canvas, useThree, useStore } from '@react-three/fiber'; // NEVER portal DOM into the R3F tree: its reconciler throws on element types ("div is not part of the THREE namespace") and React then unmounts the WHOLE app ("shows then vanishes"). Labels render as a sibling of <Canvas> instead.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ViewCamera, ResetViewButton, ViewNavButtons } from '@slices/slice5/browser/view_camera.tsx';
import { ZONES, type ZoneDef } from './layout.ts';
import { IndustrialSpine } from './industrial_spine.tsx';
import { ScrapPreparationPlant } from './industrial_equipment.tsx';
import { ShadowBudget, applyHeroShadowBudget } from './shadow_budget.tsx';
import { DrpSupportSystems } from './drp_support_systems.tsx';
import { MeltshopInfrastructure } from './meltshop_infrastructure.tsx';
import { RollingMillInfrastructure } from './rolling_mill_infrastructure.tsx';
import { GameSession } from './session.ts';
import { PlantHud } from './hud.tsx';
import { OnboardingCard, notifyOnboard } from './onboarding_ui.tsx';
import { createAudioKit, cuesForEvent, roarActiveAfterEvent, type AudioKit } from './audio_kit.ts';
import { ALL_LEGS, highlightLegsForStream, legOpacity, toastForEvent, pushToast } from './stream_highlight.ts';
import { eafCutawayView, driCutawayView, type CutawayView } from './cutaway_cards.ts';
import { mergeStaticMeshesByMaterial } from './glb_merge.ts';
import { mergeStatic, type MergePart } from './static_merge.tsx';
import { buildYardProps } from './static_props.tsx';

// ---------- S6.2: cutaway cards (SVG driven by REAL sim phases, never invented state) ----------
function liveCutaway(id: string): CutawayView | null {
  if (id === 'eaf') {
    if (!SESSION.slices.slice4?.unlocked) return null;
    return eafCutawayView(SESSION.stateOf('slice4') as Record<string, any> | null);
  }
  if (id === 'drp' || id === 'dri') {
    if (!SESSION.slices.slice3?.unlocked) return null;
    const fx3 = SESSION.catalog.find((c) => c.id === 'slice3')?.fixture;
    return driCutawayView(SESSION.stateOf('slice3') as Record<string, any> | null, fx3?.scenario?.buffer);
  }
  return null;
}

function CutawaySvg({ view }: { view: CutawayView }) {
  // One <g data-stage="N"> per stage; CSS animates the active one (stage class on the root).
  const cls = `cutaway cutaway-${view.card_id}${view.stage >= 0 ? ' stage-' + view.stage : ' standby'}`;
  if (view.card_id === 'cutaway_eaf') {
    return (
      <svg className={cls} viewBox="0 0 240 170" role="img" aria-label={view.stage_label}>
        {/* shell + electrodes (static) */}
        <path d="M60 30 L52 120 Q52 138 70 138 L170 138 Q188 138 188 120 L180 30 Z" fill="#2a2f36" stroke="var(--border)" />
        <rect x="86" y="4" width="8" height="42" fill="#c8ccd2" />
        <rect x="146" y="4" width="8" height="42" fill="#c8ccd2" />
        {/* stage 0: scrap falling in */}
        <g data-stage="0"><rect x="96" y="52" width="10" height="7" fill="#8a5a3c" /><rect x="120" y="40" width="12" height="8" fill="#8a5a3c" /><rect x="138" y="62" width="9" height="7" fill="#7a4d33" /></g>
        {/* stage 1: arc + molten bath */}
        <g data-stage="1"><path d="M90 46 L96 58 L88 56 M150 46 L144 58 L152 56" stroke="#ffd23f" strokeWidth="2.5" fill="none" /><rect x="60" y="104" width="120" height="26" rx="6" fill="#ff7a1f" /></g>
        {/* stage 2: ladle under the furnace */}
        <g data-stage="2"><path d="M196 128 L224 128 L220 152 Q219 158 212 158 L208 158 Q201 158 200 152 Z" fill="#3a4048" stroke="var(--border)" /><rect x="201" y="140" width="22" height="14" rx="4" fill="#ff7a1f" /></g>
        {/* stage 3: tap stream */}
        <g data-stage="3"><path d="M186 112 Q204 118 206 138 L206 150" stroke="#ff7a1f" strokeWidth="4" fill="none" /><rect x="58" y="100" width="124" height="14" rx="4" fill="#c96a1e" /></g>
      </svg>
    );
  }
  // DRI shaft cross-section
  return (
    <svg className={cls} viewBox="0 0 240 170" role="img" aria-label={view.stage_label}>
      {/* shaft silhouette + buffer bin (static) */}
      <path d="M84 16 L156 16 L150 96 Q148 112 136 116 L104 116 Q92 112 90 96 Z" fill="#2a2f36" stroke="var(--border)" />
      <path d="M170 96 L222 96 L216 150 L176 150 Z" fill="#242a31" stroke="var(--border)" />
      {/* stage 0: pellets feeding down */}
      <g data-stage="0"><rect x="112" y="8" width="9" height="7" rx="2" fill="#6e3b2e" /><rect x="118" y="24" width="9" height="7" rx="2" fill="#6e3b2e" /><rect x="108" y="40" width="9" height="7" rx="2" fill="#7a4636" /></g>
      {/* stage 1: reduction gas rising */}
      <g data-stage="1"><path d="M100 92 Q108 78 104 64 M120 94 Q128 80 124 66 M138 92 Q146 78 142 64" stroke="#9aa3ad" strokeWidth="2.5" fill="none" /><rect x="96" y="60" width="48" height="34" rx="8" fill="#3d4650" /></g>
      {/* stage 2: discharge into the buffer */}
      <g data-stage="2"><path d="M120 116 L120 132 M120 132 Q150 134 178 128" stroke="#9aa3ad" strokeWidth="3.5" fill="none" /><rect x="176" y="118" width="40" height="30" rx="4" fill="#8f98a2" /></g>
      {/* stage 3: trip — red pulse on the shaft */}
      <g data-stage="3"><path d="M100 40 L116 56 M116 40 L100 56 M128 40 L144 56 M144 40 L128 56" stroke="#e03e2f" strokeWidth="3" fill="none" /></g>
    </svg>
  );
}

function CutawayCard({ view }: { view: CutawayView }) {
  return (
    <div className="cutaway-card">
      <b className="ob-title">{view.title}</b>
      <CutawaySvg view={view} />
      <div className="cutaway-label">{view.stage_label}</div>
      <ul className="cutaway-lines">{view.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </div>
  );
}

function EquipPopup() {
  const id = EQUIP.current;
  if (!id) return null;
  const { card, drafted } = equipCardFor(id);
  const view = stepCardView(card, 'card');
  const cutaway = liveCutaway(id);
  return (
    <div id="equip-card">
      <button className="ob-close" onClick={closeEquip} aria-label="Close">✕</button>
      <div className="ob-step">Equipment · {id.replace(/_/g, ' ')}{drafted ? ' · DRAFT — pending approval' : ''}</div>
      {cutaway ? (
        <CutawayCard view={cutaway} />
      ) : (
        <>
          <b className="ob-title">{view.title}</b>
          {view.body && <p>{view.body}</p>}
        </>
      )}
      {view.stats.length > 0 && (
        <table className="ob-stats">
          <tbody>{view.stats.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody>
        </table>
      )}
      {view.trivia && <div className="ob-trivia">{view.trivia}</div>}
    </div>
  );
}
import { currentStep } from './onboarding.ts';
import { SLOT_LOCAL, stepCardView } from './onboarding_cards.ts';
import { equipmentIndex, DRAFTED_CARD, type EquipEntry } from './equip_index.ts';
import { STREAM, ZONE_PAD, LIGHTING, STATE } from './palette.ts';
import { beltTokenView, yardMoundView } from '../../../shared/ore_belt.ts';
import { eafPoseView, BORE_RAISED, LADLE_HOME_X } from '../../../shared/eaf_heat_pose.ts';
import { stateLightView, feedAmberSignal } from '../../../shared/state_lights.ts';
import { casterPoseView, billetYardView, lastCastAgeTicks, TORCH_HOME_X, BILLET_SLOTS } from '../../../shared/caster_pose.ts';
import { feedShortfallsThisTick } from '../../../shared/meltshop_feed.ts';
// @ts-ignore untyped three/examples consumer (see env_kit.ts)
import { applyPbrSet, applyHdriEnv } from '../../../shared/env_kit.ts';

// S0.4 visual-pass A/B bisect (dev-only): URL params override the rig so each suspect gets
// one headless shot without code churn. ?tone=0 -> NoToneMapping, ?exposure=X, ?fog=0 -> no
// fog, ?ground=HEX. Nothing here changes default behaviour when the params are absent.
const RIG_Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const TONE_MODE = RIG_Q.get('tone') === '0' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
const EXPOSURE = RIG_Q.has('exposure') ? Number(RIG_Q.get('exposure')) : 1;
const FOG_ON = RIG_Q.get('fog') !== '0';
const GROUND_COLOR = RIG_Q.get('ground') ? `#${RIG_Q.get('ground')}` : LIGHTING.ground_color;

const { useEffect, useRef, useState } = React;

// quests.json inlined at build time. NOTE: the glob is rooted at this file's dir, so it
// only walks UP to ports/fullplant/browser — content/ sits outside that root and would
// yield an EMPTY map (JSON.parse(undefined) pageerror). catalog.ts solves this by being
// 3 levels under src; here we import the hub's own glob module instead.
import { loadHubQuestsDoc, loadContentJson } from '../../../hub/content_json.ts';

function parseQuests(): any {
  return loadHubQuestsDoc();
}

export const SESSION = new GameSession(
  parseQuests(),
  loadContentJson('content/sequence/level1_draft.json'),
);
/** Card copy for guided steps — single card file (§1.5). */
export const ONBOARD_CARDS: Record<string, any> = Object.fromEntries(
  (loadContentJson('content/cards/cards_phase1_draft.json').items ?? []).map((c: any) => [c.id, c]),
);

// ---------- shared selection (plain mutable ref; HUD + zones read it) ----------
export const SELECTED: { current: string | null } = { current: null };

/** Shared React subscription so the HUD re-renders synchronously on selection (no event
 *  round-trip, no stale closures). */
const selectListeners = new Set<() => void>();
export function subscribeSelect(fn: () => void): () => void {
  selectListeners.add(fn);
  return () => selectListeners.delete(fn);
}

/** Select a zone (contract clause 4: two-tier tap -> rim + card, never modal). Shared by
 *  the 3D zone onClick and the HUD accordion header click. */
export function selectZone(id: string): void {
  SELECTED.current = id;
  window.dispatchEvent(new CustomEvent('steelx-select', { detail: id })); // HUD auto-opens this slice's accordion (card must be visible on tap, not only when the panel was already open)
  for (const fn of selectListeners) fn();
}

// Built-node selection (observation 3.3): tapping a BUILT equipment node (e.g. the jetty)
// opens its info popup instead of selecting the zone. Same listener set -> one re-render path.
export const EQUIP: { current: string | null } = { current: null };
export function selectEquip(nodeId: string): void {
  EQUIP.current = nodeId;
  for (const fn of selectListeners) fn();
}
export function closeEquip(): void {
  EQUIP.current = null;
  for (const fn of selectListeners) fn();
}

// ---------- S6.4 heat-complete toasts (DOM layer; CSS in index.html) ----
let TOASTS: string[] = [];
function renderToasts(): void {
  const root = document.getElementById('toast-stack');
  if (!root) return;
  root.innerHTML = '';
  for (const t of TOASTS) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = t;
    root.appendChild(div);
  }
}

/** Placement pop + dust ring at a built node, plus thud. Presentation-only transform/scale —
 *  touches no simulation field (rule 5). The node group reads PLACEMENT_FX in useFrame. */
export const PLACEMENT_FX: { current: { key: string; t0: number } | null } = { current: null };
const ZONE_OF_NODE: Record<string, string> = {
  jetty: 'slice1', scrap_yard: 'slice1', conv_ore_drp: 'slice1',
  drp: 'slice3', conv_dri_eaf: 'slice3',
  scrap_feed: 'slice4', eaf: 'slice4', lf: 'slice4', cc: 'slice4', conv_ccm_billet: 'slice4', billet_yard: 'slice4',
  conv_billet_rebar: 'slice5', bar_mill: 'slice5', conv_billet_wr: 'slice5', wire_rod_mill: 'slice5', finished_yard: 'slice5', conv_mill_dispatch: 'slice5', dispatch: 'slice5',
};
function triggerPlacementFx(nodeKey: string): void {
  const zone = ZONE_OF_NODE[nodeKey] ?? '';
  PLACEMENT_FX.current = { key: nodeKey, t0: performance.now() };
  AUDIO?.play('thud');
  void zone; // dust ring renders at the zone pad (PlacementFx below)
  const card = document.querySelector('#equip-card') as HTMLElement | null;
  if (card) { card.classList.remove('fx-shake'); void card.offsetWidth; card.classList.add('fx-shake'); }
}

/** S6.4 placement feedback: expanding dust ring at the node's zone pad for ~0.9 s after a
 *  build. Presentation-only (scale/opacity); reads PLACEMENT_FX on rAF, touches no state. */
function PlacementFx() {
  const ref = useRef<THREE.Mesh>(null);
  useRafLoop(() => {
    const m = ref.current;
    if (!m) return;
    const fx = PLACEMENT_FX.current;
    if (!fx) { m.visible = false; return; }
    const age = (performance.now() - fx.t0) / 900;
    if (age >= 1) { m.visible = false; return; }
    const zone = ZONES.find((z) => z.id === ZONE_OF_NODE[fx.key]);
    if (!zone) { m.visible = false; return; }
    m.visible = true;
    m.position.set(zone.pos[0], 0.04, zone.pos[2]);
    const r = 1 + age * 6;
    m.scale.set(r, r, 1);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - age);
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
      <ringGeometry args={[0.8, 1.15, 32]} />
      <meshBasicMaterial color="#c9b18a" transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

// ---------- S6.3 tap-a-stream path highlight (pure mapping in stream_highlight.ts) ----
export const STREAM_TAP: { current: string | null } = { current: null };

// ---------- S6.1 audio kit + event pump (pure mapping in audio_kit.ts; this is the I/O) ----
let AUDIO: AudioKit | null = null;
const EVENT_CURSOR: Record<string, number> = {}; // slice -> next unread index in state.events
let ROAR_ON = false;

/** Diff each unlocked slice engine's event log against its cursor and fire cues. Purely a
 *  projection of committed engine events — never synthesized from guesses (rule 5). */
function pumpAudioFromSlices(): void {
  if (!AUDIO) return;
  const loops: Array<[string, any]> = [
    ['s2', SESSION.slices['slice2']?.loop], ['s3', SESSION.slices['slice3']?.loop],
    ['s4', SESSION.slices['slice4']?.loop], ['s5', SESSION.slices['slice5']?.loop],
  ];
  for (const [id, loop] of loops) {
    const evs: Array<{ tick: number; event: string }> = loop?.state?.events ?? [];
    let i = EVENT_CURSOR[id] ?? 0;
    while (i < evs.length) {
      const line = evs[i].event;
      for (const cue of cuesForEvent(line)) AUDIO.play(cue);
      ROAR_ON = roarActiveAfterEvent(ROAR_ON, line); // roar on/off rides the cues above — no double call
      i++;
    }
    EVENT_CURSOR[id] = i;
  }
  // Session-level events (plant_clock_started, ore_belt_built, quest_done:...) carry toasts.
  let si = EVENT_CURSOR['session'] ?? 0;
  while (si < SESSION.events.length) {
    const toast = toastForEvent(SESSION.events[si].event);
    if (toast) TOASTS = pushToast(TOASTS, toast);
    si++;
  }
  EVENT_CURSOR['session'] = si;
  renderToasts();
}

// DOM label overlay (slice pattern) ----------
// ---------- Label registry (rebuilt during render; read by LabelLayer) ----------
// LABELS must NEVER be cleared at the top of Scene: Scene renders BEFORE the Canvas subtree
// commits, so a top-of-Scene clear empties the array while the still-mounted LabelLayer reads
// it — every state change shipped one empty-labels frame (the tick-synced flicker Yasser saw;
// gone on pause because no commits happen then). Instead each producer (Zone, LABEL3) clears
// its OWN id prefix before pushing, so a render pass always leaves the previous labels in
// place until fresh ones replace them.
const LABELS: Array<{ id: string; label: string; world: [number, number, number]; cls?: string }> = [];
function pushLabels(prefix: string, items: Array<{ id: string; label: string; world: [number, number, number]; cls?: string }>) {
  for (let i = LABELS.length - 1; i >= 0; i--) if (LABELS[i].id.startsWith(prefix)) LABELS.splice(i, 1);
  for (const it of items) LABELS.push(it);
}
const CAM: { current: THREE.Camera | null } = { current: null };
function LabelCameraBridge() { const { camera } = useThree(); CAM.current = camera; return null; }

// DOM-level zone hit-test fallback for canvas taps. ViewCamera's pointer-capture orbit
// handling can swallow r3f's own click pipeline, so we project each ZONES rect into
// screen space on every real (non-synthetic) canvas click and select via selectZone().
// Built equipment nodes are hit-tested FIRST (observation 3.3: tapping the built jetty
// must open its info popup, not just select slice 1).

/** World-space footprint of a BUILT node -> card_id (from the level sequence steps).
 *  A node is tappable once its step has been REACHED (done or current), not only after
 *  confirm-build: Yasser round-2 observation 3.3 — while step 3 (scrap yard) was current,
 *  neither the jetty's neighbour nodes nor anything else could be clicked. Per-node
 *  footprints sized to the visible geometry, generous per Yasser's request. */
const NODE_FOOTPRINT: Record<string, [number, number]> = {
  jetty: [12, 12],      // S1.3 procedural pier + ship berth (scale 1, origin at quay edge)
  scrap_yard: [9, 9],   // yard pad is 7x7; footprint slightly larger for fat fingers
  conv_ore_drp: [4, 4], // belt strip + head tower (S1.2) — tappable conveyor card
};
/** Non-sequence hit targets (visible equipment with no build step yet): the slice-1 dispatch
 *  RTG stands from the start, tappable via the left pane AND direct tap (observation 3.0). */
const EXTRA_HIT_NODES: Array<{ id: string; pos: [number, number, number]; size: [number, number] }> = [
  { id: 'dispatch_crane', pos: [-31, 0.05, -2], size: [5, 6] }, // slice1 zone (-40,-2) + RTG local x=9
];
function builtNodeRects(): Array<{ id: string; cardId: string | null; pos: [number, number, number]; size: [number, number] }> {
  const out: Array<{ id: string; cardId: string | null; pos: [number, number, number]; size: [number, number] }> = [];
  for (let i = 0; i < SESSION.seqSteps.length; i++) {
    const step = SESSION.seqSteps[i];
    if (step.type !== 'build' || !step.node_id) continue;
    // tappable once its step is REACHED (done or current); locked future steps stay dark.
    // The card popup shows the node's own content regardless of build order.
    if (i > SESSION.onboard.index) continue;
    const local = SLOT_LOCAL[step.node_id];
    if (!local) continue;
    // jetty footprint follows the model's world placement (-4 centers the x3 GLB over quay+water)
    const wx = step.node_id === 'jetty' ? -4 : local[0];
    out.push({ id: step.node_id, cardId: step.card_id ?? null, pos: [wx, 0.05, local[2]], size: NODE_FOOTPRINT[step.node_id] ?? [16, 4] });
  }
  for (const n of EXTRA_HIT_NODES) out.push({ id: n.id, cardId: n.id, pos: n.pos, size: n.size });
  return out;
}

/** Project a ground rect to screen and test the click against it (shared by node + zone hits). */
function hitRect(cx: number, cy: number, cam: THREE.Camera, rect: DOMRect, v: THREE.Vector3, pos: [number, number, number], size: [number, number]): number | null {
  const [x0, x1] = [pos[0] - size[0] / 2, pos[0] + size[0] / 2];
  const [z0, z1] = [pos[2] - size[1] / 2, pos[2] + size[1] / 2];
  const pts: Array<[number, number, number]> = [[x0, 0.02, z0], [x1, 0.02, z0], [x1, 0.02, z1], [x0, 0.02, z1]];
  const sp: Array<[number, number]> = pts.map((p) => {
    v.set(p[0], p[1], p[2]).project(cam);
    return [(v.x * 0.5 + 0.5) * rect.width, (-v.y * 0.5 + 0.5) * rect.height] as [number, number];
  });
  if (!pointInQuad(cx, cy, sp)) return null;
  v.set(pos[0], 0.02, pos[2]);
  return v.applyMatrix4(cam.matrixWorldInverse).z; // camera-space z (negative in front)
}

/** S6.3: screen-space hit-test of the stream strips (same projection trick as zones/nodes).
 *  Returns the tapped leg's stream color or null. Strips sit BETWEEN zones, so their rects
 *  only overlap zone rects at the edges — tested after nodes, before zones is fine, but a
 *  strip tap must not steal a zone tap: strips are tested LAST and are thin (1.4 m wide). */
function hitStream(cx: number, cy: number, cam: THREE.Camera, rect: DOMRect, v: THREE.Vector3): string | null {
  let best: { stream: string; depth: number } | null = null;
  for (const leg of ROUTE_LEGS) {
    const a = ZONES.find((z) => z.id === leg.from)!, b = ZONES.find((z) => z.id === leg.to)!;
    const dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2];
    const len = Math.hypot(dx, dz);
    const mx = (a.pos[0] + b.pos[0]) / 2, mz = (a.pos[2] + b.pos[2]) / 2;
    // oriented rect: project the strip's 4 corners in world space (rotated by leg angle)
    const ang = Math.atan2(dx, dz);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const local: Array<[number, number]> = [[-0.7, -len / 2], [0.7, -len / 2], [0.7, len / 2], [-0.7, len / 2]];
    const sp = local.map(([lx, lz]) => {
      v.set(mx + lx * ca + lz * sa, 0.03, mz - lx * sa + lz * ca).project(cam);
      return [(v.x * 0.5 + 0.5) * rect.width, (-v.y * 0.5 + 0.5) * rect.height] as [number, number];
    });
    if (!pointInQuad(cx, cy, sp)) continue;
    v.set(mx, 0.03, mz);
    const depth = v.applyMatrix4(cam.matrixWorldInverse).z;
    if (!best || depth > best.depth) best = { stream: leg.stream, depth };
  }
  return best ? best.stream : null;
}

function ZoneTapFallback() {
  useEffect(() => {
    const canvas = document.querySelector('#scene canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const v = new THREE.Vector3();
    const handler = (e: PointerEvent) => {
      if (!e.isTrusted || !CAM.current) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved > 8) return; // orbit drag, not a tap
      const rect = canvas.getBoundingClientRect();
      const cam = CAM.current;
      const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
      // 1) built equipment nodes win over their zone
      let bestNode: { id: string; depth: number } | null = null;
      for (const n of builtNodeRects()) {
        const depth = hitRect(cx, cy, cam, rect, v, n.pos, n.size);
        if (depth !== null && (!bestNode || depth > bestNode.depth)) bestNode = { id: n.id, depth };
      }
      if (bestNode) { selectEquip((bestNode as { id: string }).id); return; }
      // 2) zone rects
      let best: { id: string; depth: number } | null = null;
      for (const z of ZONES) {
        const depth = hitRect(cx, cy, cam, rect, v, z.pos, [z.size[0], z.size[1]]);
        if (depth !== null && (!best || depth > best.depth)) best = { id: z.id, depth };
      }
      // 3) S6.3: stream strip tap -> highlight that stream's whole route (tap again to clear).
      // Strips are thin and lie BETWEEN zone pads, so they get first claim on a tap; a point
      // inside both a strip and a zone pad is rare at home zoom and the strip wins there.
      const tapped = hitStream(cx, cy, cam, rect, v);
      if (tapped) { STREAM_TAP.current = STREAM_TAP.current === tapped ? null : tapped; return; }
      if (best) selectZone((best as { id: string }).id);
    };
    const down = { x: 0, y: 0 };
    const downH = (e: PointerEvent) => { down.x = e.clientX; down.y = e.clientY; };
    canvas.addEventListener('pointerdown', downH, true);
    canvas.addEventListener('pointerup', handler, true);
    // dev hook for probes: run the same projection logic and report what it sees
    (window as any).__fpTapProbe = (cx: number, cy: number) => {
      if (!CAM.current) return { err: 'no CAM' };
      const rect = canvas.getBoundingClientRect();
      const cam = CAM.current;
      const out: Record<string, unknown> = {};
      for (const n of builtNodeRects()) {
        const depth = hitRect(cx - rect.left, cy - rect.top, cam, rect, v, n.pos, n.size);
        out[`node:${n.id}`] = { hit: depth !== null };
      }
      for (const z of ZONES) {
        const [x0, x1] = [z.pos[0] - z.size[0] / 2, z.pos[0] + z.size[0] / 2];
        const [z0, z1] = [z.pos[2] - z.size[1] / 2, z.pos[2] + z.size[1] / 2];
        const pts: Array<[number, number, number]> = [[x0, 0.02, z0], [x1, 0.02, z0], [x1, 0.02, z1], [x0, 0.02, z1]];
        const sp = pts.map((q) => { v.set(q[0], q[1], q[2]).project(cam); return [Math.round((v.x * 0.5 + 0.5) * rect.width), Math.round((-v.y * 0.5 + 0.5) * rect.height)]; });
        out[z.id] = { quad: sp, inside: pointInQuad(cx - rect.left, cy - rect.top, sp) };
      }
      out['__streams'] = ROUTE_LEGS.map((leg) => {
        const a = ZONES.find((z) => z.id === leg.from)!, b = ZONES.find((z) => z.id === leg.to)!;
        const dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2];
        const len = Math.hypot(dx, dz);
        const mx = (a.pos[0] + b.pos[0]) / 2, mz = (a.pos[2] + b.pos[2]) / 2;
        const ang = Math.atan2(dx, dz);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const local: Array<[number, number]> = [[-0.7, -len / 2], [0.7, -len / 2], [0.7, len / 2], [-0.7, len / 2]];
        const sp: Array<[number, number]> = local.map((q) => { v.set(mx + q[0] * ca + q[1] * sa, 0.03, mz - q[0] * sa + q[1] * ca).project(cam); return [Math.round((v.x * 0.5 + 0.5) * rect.width), Math.round((-v.y * 0.5 + 0.5) * rect.height)] as [number, number]; });
        return { key: `${leg.from}-${leg.to}`, quad: sp, inside: pointInQuad(cx - rect.left, cy - rect.top, sp) };
      });
      return out;
    };
    return () => {
      canvas.removeEventListener('pointerdown', downH, true);
      canvas.removeEventListener('pointerup', handler, true);
      delete (window as any).__fpTapProbe;
    };
  }, []);
  return null;
}

/** Point-in-convex-quad test via consistent cross-product signs (screen space). */
function pointInQuad(x: number, y: number, q: Array<[number, number]>): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = q[i];
    const [bx, by] = q[(i + 1) % 4];
    const cr = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (cr !== 0) {
      const s = Math.sign(cr);
      if (sign === 0) sign = s;
      else if (s !== sign) return false;
    }
  }
  return true;
}

// LabelLayer renders as a SIBLING of <Canvas> (never inside it): R3F's reconciler throws on
// DOM element types, and React catches Canvas-subtree errors at the root and UNMOUNTS THE
// WHOLE APP — the "game shows for a fraction of a second then everything disappears" crash.
// Same-commit goal: both trees are children of one createRoot().render() pass, so a state
// change commits LabelLayer's div together with the 3D children that push LABELS (no blank
// frame). The old flicker came from react-dom PORTAL indirection (portal child commits land
// in a separate React pass) — a plain sibling div avoids that entirely. Projection refreshes
// on a 100 ms interval so labels keep tracking camera orbit/zoom between state changes.
function LabelLayer() {
  const [, setTick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => setTick((t) => t + 1), 100); return () => clearInterval(id); }, []);
  const cam = CAM.current;
  const sceneEl = typeof document !== 'undefined' ? document.getElementById('scene') : null;
  const rect = (typeof document !== 'undefined' ? (document.querySelector('#scene canvas') as HTMLCanvasElement | null)?.getBoundingClientRect() : null) ?? sceneEl?.getBoundingClientRect() ?? null;
  if (!cam || !rect) return <div id="labels" />; // stable empty row (no remount churn)
  const pts = LABELS.map((L) => {
    const v = new THREE.Vector3(...L.world).project(cam);
    return { id: L.id, label: L.label, cls: L.cls, x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height };
  });
  return <div id="labels">{pts.map((p) => <div key={p.id} className={`blabel ${p.cls ?? ''}`} style={{ left: p.x, top: p.y }}>{p.label}</div>)}</div>;
}

// ---------- Painted zone strips from the LAYOUT table (contract clause 6) ----------
// S0.4 (F-05): zone rainbow DEMOTED to secondary pad tints — stream-color ground strips
// (StreamStrips, drawn between zones) now carry the primary visual grammar.
const ZONE_COLORS: Record<string, string> = ZONE_PAD;

// ---------- S1.2 ore belt (visual layer over the ledger) -------------------------------
// The belt built at onboarding step 4 is a REAL transfer edge (session.stepPlant ticks it).
// This component draws only what the ledger says is in flight: one token per in_transit
// record, eased along its leg between tick boundaries. Sim tonnes never move continuously —
// presentation reads registry.tick + wall-clock frac from the HUD pump cadence.
const BELT_HEAD: [number, number, number] = (() => {
  const z = ZONES.find((zz) => zz.id === 'slice1')!;
  const local = SLOT_LOCAL['conv_ore_drp']!; // [-1, 1.5, 0] relative to slice1 center
  return [z.pos[0] + local[0], 0, z.pos[2] + local[2]]; // (-41, 0, -2)
})();
const BELT_DRP: [number, number, number] = [-8, 0, 10]; // slice3 side of the bend (SLOT_LOCAL drp slot area)

function OreBelt() {
  const snap = SESSION.beltVisualSnapshot();
  if (!snap) return null; // belt not built yet — draw nothing
  // Physical strip: trough from yard edge to head tower, second hop to DRP once commissioned.
  const group: THREE.Group = React.useMemo(() => {
    const g: any = new THREE.Group();
    const mkTrough = (a: [number, number, number], b: [number, number, number]) => {
      const dx = b[0] - a[0], dz = b[2] - a[2];
      const len = Math.hypot(dx, dz);
      const t: any = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.28, len),
        new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.7, metalness: 0.35 }),
      );
      t.position.set((a[0] + b[0]) / 2, 0.55, (a[2] + b[2]) / 2);
      t.rotation.y = Math.atan2(dx, dz) + Math.PI / 2; // BoxGeometry z-axis along the leg
      g.add(t);
      const s: any = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, len),
        new THREE.MeshStandardMaterial({ color: STREAM.ore, transparent: true, opacity: 0.35, roughness: 0.9 }),
      );
      s.rotation.x = -Math.PI / 2;
      s.position.set((a[0] + b[0]) / 2, 0.02, (a[2] + b[2]) / 2);
      s.rotation.z = Math.atan2(dx, dz); // stream-color grammar under the trough
      g.add(s);
    };
    mkTrough([BELT_HEAD[0] + 7, 0, BELT_HEAD[2]], BELT_HEAD); // yard edge -> head tower (leg A)
    const hop: any = new THREE.Group();
    const hd: any = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 3.4, 1.8),
      new THREE.MeshStandardMaterial({ color: '#565d66', roughness: 0.6, metalness: 0.4 }),
    );
    hd.position.set(BELT_HEAD[0], 1.7, BELT_HEAD[2]); // head tower the tokens arc over
    g.add(hd);
    hop.visible = snap.state.drpCommissioned; // second hop painted only once DRP is commissioned
    mkTroughInto(hop, BELT_HEAD, BELT_DRP); // leg B (buffer -> drp_intake)
    g.add(hop);
    return g as THREE.Group;
  }, [snap.state.drpCommissioned]);
  function mkTroughInto(holder: any, a: [number, number, number], b: [number, number, number]) {
    const dx = b[0] - a[0], dz = b[2] - a[2];
    const len = Math.hypot(dx, dz);
    const t: any = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.28, len),
      new THREE.MeshStandardMaterial({ color: '#3a3f46', roughness: 0.7, metalness: 0.35 }),
    );
    t.position.set((a[0] + b[0]) / 2, 0.55, (a[2] + b[2]) / 2);
    t.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
    holder.add(t);
  }
  // Ore tokens: instanced dodecahedra (low-poly pellets), one per in_transit record.
  const tokensRef = React.useRef<{ mesh: any; keys: string[] } | null>(null);
  const tokenMesh: any = React.useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(0.32, 0);
    const mat = new THREE.MeshStandardMaterial({ color: STREAM.ore, roughness: 1.0 });
    const im: any = new THREE.InstancedMesh(geo, mat, 48); // cap: in-flight records never exceed ~rate/chunk*travel
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.count = 0;
    return im;
  }, []);
  tokensRef.current = { mesh: tokenMesh, keys: [] };

  useRafLoop(() => {
    const holder = tokensRef.current;
    if (!holder) return;
    const s = SESSION.beltVisualSnapshot();
    const im = holder.mesh;
    if (!s) { im.count = 0; return; }
    const tickMs = SESSION.tickIntervalMs();
    // frac: fraction of the current pump interval elapsed. The HUD pump steps on a
    // setInterval aligned to wall clock; we recompute frac from last snapshot's registry
    // tick vs performance.now() drift — good enough for smooth motion (presentation only).
    const frac = Math.min(0.999, (performance.now() % tickMs) / tickMs);
    const view = beltTokenView(s.state, frac);
    const shown = Math.min(view.tokens.length, 48);
    for (let i = 0; i < shown; i++) {
      const tok = view.tokens[i];
      // leg A: yard edge -> head tower (p in [0,1] along that span). Leg B continues to DRP.
      let x: number, y: number, z: number;
      if (tok.leg === 'yard-buffer') {
        const p = tok.progress * 0.35; // first 35% of the visual loop is leg A
        x = BELT_HEAD[0] + 7 + (BELT_HEAD[0] - (BELT_HEAD[0] + 7)) * p;
        z = BELT_HEAD[2];
        y = 1.0;
      } else {
        const p = 0.35 + tok.progress * 0.65;
        x = BELT_HEAD[0] + (BELT_DRP[0] - BELT_HEAD[0]) * ((p - 0.35) / 0.65);
        z = BELT_HEAD[2] + (BELT_DRP[2] - BELT_HEAD[2]) * ((p - 0.35) / 0.65);
        y = 1.0;
      }
      const sc = tok.size;
      _m4.makeScale(sc, sc, sc);
      _m4.setPosition(x, y, z);
      im.setMatrixAt(i, _m4);
    }
    im.count = shown;
    im.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={group} />;
}
const _m4 = new THREE.Matrix4();

// ---------- S1.4 ore-yard mound fill (PLAN_FORGED: every inventory = fill level) ----------
// The conical ore mound IS the yard_ore ledger tonnage — pure projection via the same
// beltVisualSnapshot the tokens read (structuredClone per frame; renderer can never mutate
// the sim). Scrap stays a static bin beside it: scrap is truck-fed, only ore rides the belt.
function OreYardMound() {
  const meshRef = React.useRef<any>(null); // any: fullplant's ambient three stub is incomplete (file convention)
  const geo = React.useMemo(() => new THREE.ConeGeometry(1, 1, 12), []);
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({ color: STREAM.ore, roughness: 1.0, flatShading: true }), []);
  useRafLoop(() => {
    const m = meshRef.current; if (!m) return;
    (window as any).__steelxMound = m; // dev probe hook (same pattern as __steelxSession)
    const snap = SESSION.beltVisualSnapshot();
    const v = yardMoundView(snap ? snap.state : null);
    m.scale.set(v.radius, v.height, v.radius);
    m.position.set(4, v.height / 2 + 0.03, 0); // cone origin is its center -> seat base on pad
  });
  return <mesh ref={meshRef} castShadow geometry={geo} material={mat} position={[4, 0.15, 0]} />;
}

// ---------- S3.1 fill levels (PLAN_FORGED: every inventory = fill level) ----------
// S3.2 state lights: ONE instanced draw for all machine rings (draw-budget discipline).
// Per-instance color/scale from the pure stateLightView projection of EXISTING signals:
// zone inspection tone + S3.1 feed shortfall. Unbuilt machines scale to ~0 (hidden).
const RING_DEFS = [
  { id: 'drp', pos: [-14, 10] as const, r: 4.6, built: () => SESSION.builtNode('drp'), read: () => SESSION.cardFor('slice3')?.tone, shortfall: false },
  { id: 'eaf', pos: [9, 2] as const, r: 3.6, built: () => SESSION.builtNode('eaf'), read: () => SESSION.cardFor('slice4')?.tone, shortfall: true },
  { id: 'ccm', pos: [19, 2] as const, r: 3.0, built: () => SESSION.builtNode('cc'), read: () => SESSION.cardFor('slice4')?.tone, shortfall: false },
  { id: 'mill', pos: [34, -8] as const, r: 4.2, built: () => SESSION.builtNode('bar_mill'), read: () => SESSION.cardFor('slice5')?.tone, shortfall: false },
];
function StateRings() {
  const mesh = React.useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.RingGeometry(1, 1.14, 40),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide }), RING_DEFS.length);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    return m;
  }, []);
  const tmp = React.useMemo(() => ({
    m: new THREE.Matrix4(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
    p: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color(),
  }), []);
  useRafLoop(() => {
    const t = performance.now() / 1000;
    const hook: Record<string, unknown> = {};
    RING_DEFS.forEach((d, i) => {
      const built = d.built();
      const feed = SESSION.feed;
      const shortfall = !!(built && d.shortfall && feed && feedAmberSignal(
        feedShortfallsThisTick(feed) > 0, feed.registry.inventories['eaf_scrap']?.usable_t ?? 0));
      const view = stateLightView(built ? d.read() : null, shortfall);
      const pulse = view.pulse ? 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 2.6)) : 1;
      tmp.p.set(d.pos[0], 0.05, d.pos[1]);
      tmp.s.setScalar(built ? d.r : 0.0001);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(i, tmp.m);
      tmp.c.set(view.color).multiplyScalar(view.level * pulse);
      mesh.setColorAt(i, tmp.c);
      hook[d.id] = { color: view.color, amber: view.amber, built };
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    (window as any).__steelxRings = hook; // dev probe hook
  });
  return <primitive object={mesh} />;
}

// Generic live gauge: inner mesh scale.y = clamped fraction, seated on its base.
// Fill-only (no shell) by design — the visible-draw budget is tight (150 worst-case).
// Absolute scale set per frame (no smoothing) -> rAF-restart safe.
function FillGauge({ pos, size, color, frac, cyl, hookId }: {
  pos: [number, number, number]; size: [number, number, number]; color: string;
  frac: () => number; cyl?: boolean; hookId?: string;
}) {
  const ref = React.useRef<any>(null);
  const geo = React.useMemo(() => cyl
    ? new THREE.CylinderGeometry(size[0] / 2, size[0] / 2, size[1], 16)
    : new THREE.BoxGeometry(size[0], size[1], size[2]), []);
  const mat = React.useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), []);
  useRafLoop(() => {
    const m = ref.current; if (!m) return;
    if (hookId) ((window as any).__steelxGauges ??= {})[hookId] = m; // dev probe hook
    const f = Math.max(0.02, Math.min(1, frac()));
    m.scale.y = f;
    m.position.y = pos[1] + (size[1] * f) / 2;
  });
  return <mesh ref={ref} castShadow geometry={geo} material={mat} position={[pos[0], pos[1] + size[1] * 0.01, pos[2]]} />;
}

/** Stream-color ground strips connecting adjacent zones along the material route
 *  (PLAN_FORGED §2: "stream-color ground strips + arrows drawn between zones").
 *  One thin quad per route leg, colored by the MATERIAL that travels it. */
const ROUTE_LEGS: Array<{ from: string; to: string; stream: string }> = [
  { from: 'slice1', to: 'slice2', stream: STREAM.scrap }, // scrap arrives and is prepped
  { from: 'slice2', to: 'slice3', stream: STREAM.ore },   // ore/scrap blend into the DRP bend
  { from: 'slice3', to: 'slice4', stream: STREAM.dri },   // DRI into the meltshop
  { from: 'slice4', to: 'slice5', stream: STREAM.billet_hot }, // billets to the mills
];
function StreamStrips() {
  const quads = ROUTE_LEGS.map((leg) => {
    const a = ZONES.find((z) => z.id === leg.from)!, b = ZONES.find((z) => z.id === leg.to)!;
    const dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2];
    const len = Math.hypot(dx, dz);
    const mx = (a.pos[0] + b.pos[0]) / 2, mz = (a.pos[2] + b.pos[2]) / 2;
    const ang = Math.atan2(dx, dz); // strip runs along the leg
    return { key: `${leg.from}-${leg.to}`, mx, mz, len, ang, stream: leg.stream };
  });
  // THREE objects (not JSX) — fullplant has no @types/three and the ambient three typing
  // stub is incomplete (Object3D members missing); cast to any around construction only.
  const group: THREE.Group = React.useMemo(() => {
    const g: any = new THREE.Group();
    for (const q of quads) {
      const strip: any = new THREE.Mesh(new THREE.PlaneGeometry(1.4, q.len), new THREE.MeshStandardMaterial({ color: q.stream, transparent: true, opacity: 0.5, roughness: 0.9 }));
      strip.rotation.x = -Math.PI / 2;
      const holder: any = new THREE.Group();
      holder.position.set(q.mx, 0.025, q.mz);
      holder.rotation.y = q.ang; // leg direction along +Z local
      holder.add(strip);
      const arrow: any = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ color: q.stream, transparent: true, opacity: 0.75, roughness: 0.9 }));
      arrow.rotation.x = -Math.PI / 2;
      arrow.rotation.z = Math.PI / 4; // diamond -> chevron-ish pointer
      arrow.position.set(0, 0, q.len / 2 - 1.6);
      holder.add(arrow);
      g.add(holder);
    }
    return g as THREE.Group;
  }, []);

  // S6.3 tap-a-stream: tapping a strip highlights that stream's WHOLE route (pure mapping in
  // stream_highlight.ts). The rAF loop re-reads STREAM_TAP every frame, so the highlight works
  // without re-rendering the memoized group. Tapping the same stream again clears it.
  const strips = React.useMemo(() => {
    const out: Array<{ key: string; stream: string; mats: any[] }> = [];
    (group as any).children.forEach((holder: any, i: number) => {
      const q = quads[i];
      out.push({ key: q.key, stream: q.stream, mats: holder.children.map((c: any) => c.material) });
    });
    return out;
  }, [group, quads]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const tapped = STREAM_TAP.current; // tap detection lives in ZoneTapFallback (hitStream)
      const highlighted = tapped ? highlightLegsForStream(ROUTE_LEGS, tapped) : new Set<string>();
      for (const s of strips) {
        const op = legOpacity(s.mats[0].opacity >= 0.9 ? 0.75 : 0.5, highlighted, `${s.key.split('-')[0]}->${s.key.split('-')[1]}`);
        // keep the arrow brighter than the strip (ratio preserved from defaults)
        s.mats[0].opacity = op;
        s.mats[1].opacity = Math.min(1, op * 1.5);
      }
    }, 200);
    return () => clearInterval(id);
  }, [strips]);
  useEffect(() => {
    (window as any).__fpStrips = () => strips.map((st) => ({ key: st.key, stream: st.stream, op: st.mats[0].opacity })); // dev probe
    return () => { delete (window as any).__fpStrips; };
  }, [strips]);

  return <primitive object={group} />;
}

function Zone({ zone }: { zone: ZoneDef }) {
  const [hover, setHover] = useState(false);
  const [, force] = useState(0);
  useEffect(() => {
    const h = () => force((n) => n + 1);
    window.addEventListener('steelx-select', h);
    return () => window.removeEventListener('steelx-select', h);
  }, []);
  const unlocked = SESSION.slices[zone.id]?.unlocked;
  const sel = SELECTED.current === zone.id;
  pushLabels(`z-${zone.id}`, [{ id: `z-${zone.id}`, label: zone.name, world: [zone.pos[0], 0.4, zone.pos[2] - zone.size[1] / 2 + 0.6], cls: 'zlabel' }]);
  return (
    <mesh
      position={[zone.pos[0], 0.015, zone.pos[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(e) => { e.stopPropagation(); selectZone(zone.id); }}
      onPointerOver={() => setHover(true)}
      onPointerOut={() => setHover(false)}
    >
      <planeGeometry args={[zone.size[0], zone.size[1]]} />
      <meshStandardMaterial color={ZONE_COLORS[zone.id]} transparent opacity={unlocked ? (sel ? 0.42 : hover ? 0.32 : 0.18) : 0.06} />
    </mesh>
  );
}

// Orange selection rim around the selected zone (contract clause 4: rim, never a modal).
function SelectionRim() {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const id = window.setInterval(() => {
      const m = ref.current; if (!m) return;
      const z = ZONES.find((zz) => zz.id === SELECTED.current);
      m.visible = !!z;
      if (z) {
        m.position.set(z.pos[0], 0.05, z.pos[2]);
        const r = Math.max(z.size[0], z.size[1]) / 2 + 0.4;
        (m.geometry as THREE.BufferGeometry).dispose();
        // segments fixed at 4 (diamond rim) so the geometry type never widens the union type
        m.geometry = new THREE.RingGeometry(r, r + 0.45, 4 as 4);
      }
    }, 250);
    return () => clearInterval(id);
  }, []);
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, Math.PI / 4]} visible={false}>
      <ringGeometry args={[13.4, 13.85, 4]} />
      <meshBasicMaterial color="#ff9d3f" transparent opacity={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ---------- GLB loader (GlbModel pattern; assets referenced cross-slice) ----------
const glbBoundsCache = new Map<string, { min: number[]; max: number[] } | null>();
function GlbModel({ url }: { url: string }) {
  const [gltf, setGltf] = useState<THREE.Group | null>(null);
  useEffect(() => {
    let alive = true;
    // Bounds probe on the raw JSON chunk (jetty.glb's own accessors carry a +/-32767
    // quantization artifact that poisons Box3 — Yasser round-2 observation 2.2: an
    // invisible giant mesh from it cast shadow over the whole jetty). Cached per URL;
    // resolved before the model renders so placement uses clean bounds on first frame.
    if (!glbBoundsCache.has(url)) {
      glbBoundsCache.set(url, null);
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((buf) => {
          const dv = new DataView(buf);
          const clen = dv.getUint32(12, true);
          const gj = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, clen)));
          let mn: number[] | null = null;
          let mx: number[] | null = null;
          for (const acc of gj.accessors ?? []) {
            if (acc.type !== 'VEC3' || !acc.min || !acc.max) continue; // real geometry bounds
            if (Math.abs(acc.min[0]) > 30000 && Math.abs(acc.max[0]) > 30000) continue; // quantization artifact
            if (!mn || !mx) { mn = [...acc.min]; mx = [...acc.max]; }
            else for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], acc.min[i]); mx![i] = Math.max(mx![i], acc.max[i]); }
          }
          glbBoundsCache.set(url, mn && mx ? { min: mn, max: mx } : null);
        })
        .catch(() => glbBoundsCache.set(url, null));
    }
    new GLTFLoader().load(url, (g: { scene: THREE.Group }) => { if (alive) setGltf(g.scene); }, undefined, (err: unknown) => console.error(`GLB load failed (${url}):`, err));
    return () => { alive = false; };
  }, [url]);
  return gltf;
}
/** Shared PBR treatment for the fullplant's generated equipment heroes.
 * Preserve authored colors/textures; only correct near-black untextured exports and
 * apply role-based finishes where the mesh/material names make the role explicit. */
function finishIndustrialAsset(root: THREE.Object3D) {
  root.traverse((object: any) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const tune = (source: THREE.Material) => {
      const material = source.clone();
      if (!(material instanceof THREE.MeshStandardMaterial)) return material;
      const role = String(object.name || '') + ' ' + String(material.name || '');
      const key = role.toLowerCase();
      if (/refractory|lining|brick|insulation/.test(key)) {
        material.color.set('#343b42'); material.metalness = 0.08; material.roughness = 0.9;
      } else if (/guard|rail|ladder|handrail|safety/.test(key)) {
        material.color.set('#d2a13c'); material.metalness = 0.42; material.roughness = 0.62;
      } else if (/oxygen|o2/.test(key)) {
        material.color.set('#9fc6e8'); material.metalness = 0.48; material.roughness = 0.5;
      } else if (/gas|fuel/.test(key)) {
        material.color.set('#d9c14a'); material.metalness = 0.42; material.roughness = 0.55;
      } else if (/water|coolant/.test(key)) {
        material.color.set('#3fa8a0'); material.metalness = 0.42; material.roughness = 0.55;
      } else if (!material.map && material.color &&
        material.color.r * 0.2126 + material.color.g * 0.7152 + material.color.b * 0.0722 < 0.14) {
        material.color.set('#8795a2'); material.metalness = 0.52; material.roughness = 0.58;
      } else {
        material.metalness = Math.max(material.metalness, 0.28);
        material.roughness = Math.max(0.45, Math.min(0.82, material.roughness));
      }
      return material;
    };
    object.material = Array.isArray(object.material) ? object.material.map(tune) : tune(object.material);
  });
}
function Glb({ url, scale, pos }: { url: string; scale: number; pos: [number, number, number] }) {
  const gltf = GlbModel({ url });
  // Clone and finish once per loaded asset/scale, not on every plant tick re-render.
  const scaled = React.useMemo(() => {
    if (!gltf) return null;
    const root = gltf.clone();
    finishIndustrialAsset(root);
    let culled = 0;
    root.traverse((o: THREE.Object3D) => {
      if (!(o instanceof THREE.Mesh)) return;
      const posAttr = (o.geometry as THREE.BufferGeometry)?.attributes?.position;
      if (posAttr && Math.max(Math.abs(posAttr.array[0] ?? 0), Math.abs(posAttr.array[1] ?? 0), Math.abs(posAttr.array[2] ?? 0)) > 30000) {
        o.visible = false;
        culled++;
      }
    });
    if (culled) console.info(`Glb ${url}: culled ${culled} quantization-artifact mesh(es)`);
    // F-09: merge static sub-meshes per material (draw-call budget). Fullplant renders
    // these GLBs statically (no named-pivot animation here), so all meshes are mergeable.
    const saved = mergeStaticMeshesByMaterial(root);
    if (saved) console.info(`Glb ${url}: merged ${saved} sub-mesh(es) into shared materials`);
    // F-09 pass 06: finishIndustrialAsset set castShadow on every sub-mesh, so a merged
    // hero still cost ~10 shadow-pass draws. Keep only its largest silhouettes casting.
    const droppedCasts = applyHeroShadowBudget(root);
    if (droppedCasts) console.info(`Glb ${url}: shadow budget dropped ${droppedCasts} caster(s)`);
    root.scale.setScalar(scale);
    return root;
  }, [gltf, scale, url]);

  // Seat the model on y=0 using CLEAN bounds when available (Box3 above would include the
  // artifact and sink/lift the model).
  let minY = 0;
  if (scaled) {
    const b = glbBoundsCache.get(url);
    minY = b ? b.min[1] * scale : new THREE.Box3().setFromObject(scaled).min.y;
  }
  return <primitive object={scaled ?? new THREE.Group()} position={[pos[0], pos[1] - minY, pos[2]]} />;
}

// Shared slice GLBs are resolved by Vite's asset pipeline. This avoids absolute
// /@fs URLs tied to one developer checkout and gives production builds fingerprinted URLs.
const MODEL_URLS = import.meta.glob('../../slice{1,3,4,5}/browser/assets/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function modelUrl(slice: 'slice1' | 'slice3' | 'slice4' | 'slice5', file: string): string {
  const key = `../../${slice}/browser/assets/${file}`;
  const url = MODEL_URLS[key];
  if (!url) throw new Error(`Missing bundled GLB model: ${key}`);
  return url;
}

// ---------- Locked-zone veil (contract clause 8: locked / under-construction / live) ----------
function LockedVeil({ zone }: { zone: ZoneDef }) {
  const [, force] = useState(0);
  useEffect(() => {
    const h = () => force((n) => n + 1);
    window.addEventListener('steelx-tick', h);
    return () => window.removeEventListener('steelx-tick', h);
  }, []);
  if (SESSION.slices[zone.id]?.unlocked) return null;
  // S0.4: a locked area is an EMPTY PAD, not a black box — the old solid dark veil made
  // every future zone a void that swallowed the relit scene (SME visual pass 19.11).
  return (
    <mesh position={[zone.pos[0], 0.02, zone.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[zone.size[0], zone.size[1]]} />
      <meshStandardMaterial color="#10161d" transparent opacity={0.35} depthWrite={false} roughness={1} />
    </mesh>
  );
}

// ---------- Slice 1: water + jetty GLB + raw yard + dispatch RTG ----------
// §1.5 guided build: nothing exists until its step completes — unbuilt equipment shows an
// empty ghost footprint; built equipment reveals with a cheap ~1s scale+fade pop ("animate
// material, not machines"). Slot pointer = the current step's highlighted ghost.
function GhostSlot({ pos, size, active }: { pos: [number, number, number]; size: [number, number]; active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useRafLoop((t) => {
    const m = ref.current; if (!m) return;
    (m.material as THREE.MeshBasicMaterial).opacity = active ? 0.35 + Math.sin(t * 2.4) * 0.18 : 0.16;
  });
  return (
    <mesh ref={ref} position={[pos[0], 0.06, pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={active ? '#ff9d3f' : '#5a6673'} transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

// Build-complete indicator (Yasser 04.11 observation 3.2): the old zoom/stretch scale loop is
// replaced by a glowing-then-dimming green ring + floor wash — ambient pulse, no geometry
// animation ("will fix this for all plants" — this pattern extends slice-wide later).
function BuiltGlow({ center, w = 6, h = 5 }: { center: [number, number]; w?: number; h?: number }) {
  const mat = React.useMemo(() => new THREE.MeshBasicMaterial({ color: '#37d67a', transparent: true, opacity: 0.28, depthWrite: false }), []);
  const ringMat = React.useMemo(() => new THREE.MeshBasicMaterial({ color: '#59e6a0', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }), []);
  useRafLoop((t) => {
    const p = 0.5 + 0.5 * Math.sin(t * 1.4); // slow breathing pulse
    mat.opacity = 0.12 + 0.22 * p;
    ringMat.opacity = 0.35 + 0.35 * p;
  });
  return (
    <group>
      <mesh position={[center[0], 0.03, center[1]]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[center[0], 0.05, center[1]]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
        <ringGeometry args={[Math.min(w, h) * 0.42, Math.min(w, h) * 0.47, 48]} />
      </mesh>
    </group>
  );
}

// Clickable built-equipment hit target (Yasser 04.11 observation 3.3): an invisible box over a
// placed node; tapping it opens the node's info card via onboarding_ui's tap handler.
function NodeHit({ nodeId, center, size }: { nodeId: string; center: [number, number]; size: [number, number] }) {
  return (
    <mesh position={[center[0], 2.5, center[1]]} userData={{ node: nodeId }}>
      <boxGeometry args={[size[0], 5, size[1]]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

// One-shot scale pop on build (slices 3-5): runs once per mount then stops. The old loop never
// reset t0 across re-renders, which read as a repeated zoom/stretch (Yasser 04.11 observation
// 3.2). Slice 1 instead uses the green-glow indicator; this stays for park-per-node reveals.
function Reveal({ built, children }: { built: boolean; children: React.ReactNode }) {
  if (!built) return null;
  const ref = useRef<THREE.Group>(null);
  useRafLoop((t) => {
    const g = ref.current; if (!g) return;
    if (g.userData.done) return;
    if (g.userData.t0 === undefined) g.userData.t0 = t;
    const p = Math.min(1, (t - g.userData.t0) / 1.0); // ~1s cheap reveal
    g.scale.setScalar(0.92 + 0.08 * p);
    if (p >= 1) { g.userData.done = true; g.scale.setScalar(1); }
  });
  return <group ref={ref}>{children}</group>;
}

// `labelSink` is NO LONGER rendered inside the 3D group — any DOM element in the R3F tree
// crashes the reconciler (see LabelLayer comment). Slice1 keeps its own LABEL3 pushes; the
// projected label row renders as a sibling of <Canvas> in Scene.
function Slice1({ at }: { at: [number, number, number] }) {
  const step = currentStep(SESSION.seqSteps, SESSION.onboard);
  const nextNode = step?.type === 'build' ? step.node_id : undefined;
  const jetty = SESSION.builtNode('jetty');
  const yard = SESSION.builtNode('scrap_yard');
  return (
    <group position={at}>
      <mesh position={[-12, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[14, 16]} /><meshStandardMaterial color="#1d3a52" /></mesh>
      {jetty ? (
        // S1.3 hero swap (F-06): procedural pier + Kenney kitbash crane/ship, built at
        // FINAL scene size (scale 1). Model origin = quay edge, placed at local x=-5 so
        // the pier reaches into the water rect (x -19..-5) and the ship lies alongside
        // inside the water. Named pivots: pivot_crane (rail travel), pivot_ship (berth
        // arrival/departure). Green glow marks build-complete; invisible hit box keeps
        // it tappable (footprint generous, observation 3.3).
        <>
          <Glb url={modelUrl('slice1', 'jetty_pier.glb')} scale={1} pos={[-5, 0, 0]} />
          <BuiltGlow center={[-10, 0]} w={14} h={10} />
          <NodeHit nodeId="jetty" center={[-10.5, 0]} size={[12, 12]} />
        </>
      ) : (
        <GhostSlot pos={[-8, 0, 0]} size={[6, 5]} active={nextNode === 'jetty'} />
      )}
      {yard ? (
        <>
          <mesh position={[4, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[7, 7]} /><meshStandardMaterial color="#232c36" /></mesh>
          {/* S1.4: live ore mound (scale = yard_ore inventory) + stacker boom;
              S3.1: the scrap bin is a live gauge of slice1 yard_stock_t (cap 5000 t, ops config) */}
          <OreYardMound />
          <FillGauge pos={[5.7, 0.02, -1.9]} size={[1.7, 1.5, 2.4]} color={STREAM.scrap} hookId="scrap_bin"
            frac={() => ((SESSION.stateOf('slice1') as any)?.yard_stock_t ?? 0) / 5000} />
          <mesh castShadow position={[2.3, 1.6, 1.8]}><boxGeometry args={[0.18, 3.2, 0.18]} /><meshStandardMaterial color="#4a525c" metalness={0.4} roughness={0.6} /></mesh>
          <mesh castShadow position={[3.15, 3.1, 0.9]} rotation={[0, Math.atan2(1.7, -1.8), 0]}><boxGeometry args={[0.14, 0.14, 2.6]} /><meshStandardMaterial color="#4a525c" metalness={0.4} roughness={0.6} /></mesh>
          <NodeHit nodeId="scrap_yard" center={[4, 0]} size={[9, 9]} />
        </>
      ) : (
        <GhostSlot pos={[4, 0, 0]} size={[7, 7]} active={nextNode === 'scrap_yard'} />
      )}
      {/* Dispatch RTG stands from the start of Slice 1 (its label always showed): tappable
          via DOM footprint even though its build step comes in Slice 5. */}
      {/* F-09 draw budget: RTG legs merged into one mesh (was 5 meshes = ~10 draws). */}
      <RtgStands />
      <LABEL3 at={at} items={[...(jetty ? [['Jetty', -6, 7]] : []), ...(yard ? [['Raw Yard', 4, 3.2]] : []), ['Dispatch', 9, 4.4]] as Array<[string, number, number]>} />
    </group>
  );
}

// Slice-1 dispatch RTG: bridge + four legs merged into ONE static mesh (F-09 draw
// budget; was 5 <mesh> = ~10 draws with shadows). Same shapes/positions as before.
function RtgStands() {
  const mesh = React.useMemo(() => mergeStatic([
    { geo: new THREE.BoxGeometry(2.2, 0.4, 4.6), pos: [9, 3.5, 0] },
    ...[-1, 1].flatMap((dz): MergePart[] => [
      { geo: new THREE.BoxGeometry(0.24, 3.4, 0.24), pos: [8.2, 1.7, dz * 2.1] },
      { geo: new THREE.BoxGeometry(0.24, 3.4, 0.24), pos: [9.8, 1.7, dz * 2.1] },
    ]),
  ], new THREE.MeshStandardMaterial({ color: '#c9a13f', metalness: 0.4, roughness: 0.5 })), []);
  return mesh ? <primitive object={mesh} /> : null;
}

// ---------- Slice 2: scrap preparation cell (real GLB equipment + coherent yard detail) ----------
function Slice2({ at }: { at: [number, number, number] }) {
  return (
    <group position={at}>
      <ShadowBudget><ScrapPreparationPlant /></ShadowBudget>
      <LABEL3 at={at} items={[
        ['Scrap Preparation', 0, 7.6],
        ['Shredder', 3.7, 5.2],
        ['Reclaim Hopper', -4.15, 3.8],
        ['Charge Buckets', -0.55, 6.2],
      ]} />
    </group>
  );
}

// ---------- Slice 3: DRP GLB + conveyor + DRI buffer tank ----------
// Guided-build reveal: each node appears only once its build step is confirmed.
// No EAF model here: the single EAF lives in the slice-4 meltshop zone (the S3
// "EAF" was a duplicate ghost — same GLB, and it popped into slice 3 as soon as
// the shared 'eaf' node_id got built for slice 4). Slice 3 ends at the DRI buffer;
// its sim consumes charges from that buffer.
function Slice3({ at }: { at: [number, number, number] }) {
  const drp = SESSION.builtNode('drp');
  const driBufferBuilt = SESSION.builtNode('conv_dri_eaf');
  return (
    <group position={at}>
      {drp && <Reveal built={drp}><Glb url={modelUrl('slice3', 'drp_shaft.glb')} scale={1} pos={[-8, 0, 0]} /></Reveal>}
      {drp && <Reveal built={drp}><ShadowBudget cast={4} receive={4}><DrpSupportSystems /></ShadowBudget></Reveal>}
      {drp && <>
      <mesh position={[-4, 0.35, 0]}><boxGeometry args={[3.0, 0.3, 1.2]} /><meshStandardMaterial color="#4a525c" metalness={0.5} roughness={0.5} /></mesh>
      <FlowPulse from={[-5.4, 0.7, 0]} to={[-1.2, 2.4, 0]} active={() => { const s = SESSION.stateOf('slice3') as any; return !!s && Array.isArray(s.buffer) && s.buffer.some((l: any) => l.usable_t > 0); }} color="#d9a13f" />
      </>}
      {driBufferBuilt && <>
      {/* S3.1: DRI buffer fill level = slice3 buffer_t / capacity (live gauge; fill-only,
          the decorative shell was removed for the S3.2 draw budget) */}
      <FillGauge cyl pos={[0, 0.05, 0]} size={[2.9, 3.9, 2.9]} color={STREAM.dri} hookId="dri_buffer"
        frac={() => {
          const s3 = SESSION.stateOf('slice3') as any;
          const cap = (SESSION.slices as any).slice3?.entry?.fixture?.scenario?.buffer?.capacity_t ?? 1000;
          return (s3?.buffer_t ?? 0) / cap;
        }} />
      </>}
      <LABEL3 at={at} items={[...(drp ? [['DRP', -8, 9], ['Reformer & Gas Circuit', -13, 7.5], ['Gas Scrubber', -10, 4.4]] : []), ...(driBufferBuilt ? [['DRI Buffer', 0, 5]] : [])] as Array<[string, number, number]>} />
    </group>
  );
}

// ---------- S2.2 heat-cycle animation (PLAN_FORGED SME non-negotiables) ----------
// Driven by the S2.0 enum via eafPoseView (pure targets, shared + tested). The renderer
// smooths toward targets: roof/bore ~0.35 s, the vessel tilt ~1.1 s time constant —
// hundreds of tonnes never snap. Stream = fat incandescent outer + near-white core from
// the tilted spout to the ladle mouth; restrained spark shower at impact; smoke rises;
// the ladle glows from inside and travels to LF once it carries metal. Presentation only:
// nothing here feeds back into the sim.
const _v3a = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _m4s = new THREE.Matrix4();
function EafHeatCycle() {
  const [gltf, setGltf] = useState<THREE.Group | null>(null);
  useEffect(() => {
    let alive = true;
    new GLTFLoader().load(modelUrl('slice4', 'eaf_hero.glb'), (g: { scene: THREE.Group }) => { if (alive) setGltf(g.scene); },
      undefined, (err: unknown) => console.error('EAF hero load failed:', err));
    return () => { alive = false; };
  }, []);
  const rig: any = React.useMemo(() => {
    if (!gltf) return null;
    const root: any = gltf.clone();
    const find = (n: string): any => root.getObjectByName(n) ?? null;
    const nodes: any = {
      vessel: find('pivot_vessel'), roof: find('pivot_roof'),
      electrodes: [find('electrodes')], // S4.1: 3 columns joined (one bore value, 1 draw)
      ladle: find('ladle'), ladleCar: find('ladle_car'), bath: find('ladle_bath'),
      lamp: find('state_light'),
    };
    // bind positions: bore/travel are OFFSETS from the authored pose (inverse-cancel
    // parenting baked world coords into local position — never set absolute values).
    for (const el of nodes.electrodes) if (el) el.userData.bindY = el.position.y;
    for (const n of [nodes.ladle, nodes.ladleCar, nodes.bath]) if (n) n.userData.bindX = n.position.x;
    finishIndustrialAsset(root);
    // animated materials must be cloned (GLB clones share material instances)
    let bathMat: any = null;
    if (nodes.bath) { bathMat = nodes.bath.material.clone(); bathMat.emissive = new THREE.Color('#ff9a3c'); bathMat.emissiveIntensity = 0; nodes.bath.material = bathMat; }
    let lampMat: any = null;
    if (nodes.lamp) { lampMat = nodes.lamp.material.clone(); lampMat.emissive = new THREE.Color('#3fd97a'); lampMat.emissiveIntensity = 0.15; nodes.lamp.material = lampMat; }
    // F-09: merge static sub-meshes per material (draw-call budget). Mark animated nodes first.
    for (const n of [nodes.vessel, nodes.roof, ...nodes.electrodes, nodes.ladle, nodes.ladleCar, nodes.bath, nodes.lamp]) {
      if (n) n.userData.animated = true;
    }
    mergeStaticMeshesByMaterial(root);
    applyHeroShadowBudget(root); // F-09 pass 06: keep the 3 biggest EAF/CCM silhouettes casting
    // tap stream: unit-height cylinders, group origin at the spout tip, -Y toward ladle
    const stream: any = new THREE.Group();
    const outer: any = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1, 8), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }));
    const core: any = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1, 6), new THREE.MeshBasicMaterial({ color: '#fff3e0' }));
    outer.position.y = -0.5; core.position.y = -0.5;
    stream.add(outer, core); stream.visible = false;
    // restrained spark shower at ladle impact (10 instanced tetra, presentation-only arcs)
    const sparks: any = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#ffc46b' }), 10);
    sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sparks.visible = false;
    // smoke: 2 billboard quads, visible only while melting/tapping (draw budget: 150 worst-case)
    const smoke: any[] = [0, 1].map(() => {
      const q: any = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#767c82', transparent: true, opacity: 0, depthWrite: false }));
      q.visible = false; return q;
    });
    const arc: any = new THREE.PointLight('#ff7a3f', 0, 9);
    arc.position.set(0, 2.3, 0);
    const holder: any = new THREE.Group();
    holder.add(root, stream, sparks, ...smoke, arc);
    return { holder, nodes, bathMat, lampMat, stream, sparks, smoke, arc,
      disp: { roof: 0, bore: BORE_RAISED, tilt: 0, ladleX: LADLE_HOME_X, glow: 0 }, lastT: 0 };
  }, [gltf]);
  useRafLoop((t) => {
    if (!rig) return;
    const s4: any = SESSION.stateOf('slice4');
    const eaf = s4?.eaf;
    const ladles: any[] = s4?.ladles ?? [];
    // S4.2: the hero ladle represents the CASTING ladle first (car continues to the
    // turret), then the charge under the spout, then any hot ladle in transit.
    const castingLadle = s4?.ccm?.busy_ladle_id ? ladles.find((l) => l.ladle_id === s4.ccm.busy_ladle_id) : null;
    const ladle = castingLadle
      ?? (eaf?.busy_charge_id ? ladles.find((l) => l.busy_charge_id === eaf.busy_charge_id) : null)
      ?? ladles.find((l) => (l.metal_t ?? 0) > 0);
    const casting = !!castingLadle;
    const total = (SESSION.slices as any).slice4?.entry?.fixture?.scenario?.eaf_heat_ticks ?? 10;
    // wall-clock frac within the current tick (belt-token pattern); paused = hold the
    // end-of-tick pose so the heavy tilt never oscillates while the player looks around.
    const tickMs = SESSION.tickIntervalMs();
    const frac = SESSION.speed === 'pause' ? 1 : Math.min(0.999, (performance.now() % tickMs) / tickMs);
    const pose = eafPoseView(eaf, ladle, { frac, totalTicks: total, casting });
    // dt from wall clock, NOT the rAF loop's t: useRafLoop restarts on every parent
    // re-render (each sim tick) and resets t — a loop-time delta would go negative
    // there and the smoothing coefficient would diverge the pose.
    const now = performance.now() / 1000;
    const dt = Math.max(0, Math.min(0.1, rig.lastT ? now - rig.lastT : 0.016)); rig.lastT = now;
    const d = rig.disp;
    const k = (tau: number) => 1 - Math.exp(-dt / tau);
    d.roof += (pose.roofSwing - d.roof) * k(0.35);
    d.bore += (pose.bore - d.bore) * k(0.35);
    d.tilt += (pose.tilt - d.tilt) * k(1.1);   // heavy tilt — never a snap
    d.ladleX += (pose.ladleTargetX - d.ladleX) * k(1.5);
    d.glow += (pose.glow - d.glow) * k(0.6);
    // apply to the named pivots/parts
    if (rig.nodes.roof) rig.nodes.roof.rotation.y = d.roof;
    if (rig.nodes.vessel) rig.nodes.vessel.rotation.z = -d.tilt; // spout (+x) swings down
    for (const el of rig.nodes.electrodes) if (el) el.position.y = el.userData.bindY + d.bore;
    const dx = d.ladleX - LADLE_HOME_X;
    for (const n of [rig.nodes.ladle, rig.nodes.ladleCar, rig.nodes.bath]) if (n) n.position.x = n.userData.bindX + dx;
    (window as any).__steelxLadle = { x: d.ladleX, glow: d.glow, casting }; // S4.2 probe hook
    if (rig.bathMat) rig.bathMat.emissiveIntensity = d.glow;
    // spout tip rotates with the vessel about the trunnion axis (0, 1.85)
    const ca = Math.cos(-d.tilt), sa = Math.sin(-d.tilt);
    const px = 1.825 * ca - (1.75 - 1.85) * sa;
    const py = 1.85 + 1.825 * sa + (1.75 - 1.85) * ca;
    const showStream = pose.stream && d.tilt > 0.2 && d.ladleX < 3.0;
    rig.stream.visible = showStream;
    rig.sparks.visible = showStream;
    if (showStream) {
      _v3a.set(d.ladleX - px, 1.32 - py, 0);
      const len = _v3a.length();
      rig.stream.position.set(px, py, 0);
      rig.stream.quaternion.setFromUnitVectors(_up, _v3a.normalize());
      rig.stream.scale.set(1, len, 1);
      for (let i = 0; i < 10; i++) {
        const life = (t * 1.4 + i * 0.37) % 1;
        const ang = i * 2.4;
        const sc = Math.max(0.05, 1 - life);
        _m4s.makeScale(sc, sc, sc);
        _m4s.setPosition(d.ladleX + Math.cos(ang) * life * 0.5, 1.32 + life * 0.6 - life * life * 1.2, Math.sin(ang) * life * 0.5);
        rig.sparks.setMatrixAt(i, _m4s);
      }
      rig.sparks.instanceMatrix.needsUpdate = true;
    }
    // smoke rises from the ladle while tapping, from the roof while power on
    const smokeOn = showStream || pose.powerOn;
    rig.smoke.forEach((q: any, i: number) => {
      q.visible = smokeOn;
      if (!smokeOn) return;
      const life = (t * 0.35 + i * 0.25) % 1;
      const sx = showStream ? d.ladleX : 0;
      const sy = showStream ? 1.4 : 3.0;
      q.position.set(sx + Math.sin(i * 2.1 + t * 0.4) * 0.25, sy + life * 2.2, 0.2);
      q.material.opacity = 0.16 * (1 - life);
      if (CAM.current) q.quaternion.copy((CAM.current as any).quaternion);
    });
    rig.arc.intensity = pose.powerOn ? 5 + Math.sin(t * 6) * 1.5 : 0;
    if (rig.lampMat) rig.lampMat.emissiveIntensity = pose.powerOn ? 1.2 + Math.sin(t * 3) * 0.4 : (eaf?.busy_charge_id ? 0.8 : 0.15);
    (window as any).__steelxEaf = { phase: eaf?.heat_phase ?? null, progress: eaf?.phase_progress ?? 0,
      disp: { ...d }, stream: showStream, tiltDeg: (d.tilt * 180) / Math.PI, roofDeg: (d.roof * 180) / Math.PI };
  });
  return rig ? <primitive object={rig.holder} /> : null;
}

// ---------- Slice 4: feed + EAF + LRF + CCM GLBs + billet-yard gantry ----------
const YARD_SCALE = 0.6;
const BAY_Z = (i: number) => 3.6 + i * 3.2 * YARD_SCALE;
// F-09 draw budget: static yard props merged per prop type (was ~15 JSX meshes/zone).
// useMemo'd at slice-component level so the merge runs once per mount.
function useYardProps(bundleColor?: string): THREE.Mesh[] {
  return React.useMemo(
    () => buildYardProps(YARD_SCALE, BAY_Z, bundleColor ? { bundleColor } : undefined),
    [bundleColor],
  );
}

// ---------- S4.2: animated caster hero (turret indexes, mold oscillates, torch travels) ----------
function CcmHero({ pos }: { pos: [number, number, number] }) {
  const [gltf, setGltf] = React.useState<any>(null);
  React.useEffect(() => {
    let alive = true;
    new GLTFLoader().load(modelUrl('slice4', 'ccm_hero.glb'), (g: { scene: THREE.Group }) => { if (alive) setGltf(g.scene); },
      undefined, (err: unknown) => console.error(`GLB load failed (ccm_hero):`, err));
    return () => { alive = false; };
  }, []);
  const rig = React.useMemo(() => {
    if (!gltf) return null;
    const root: any = gltf.clone();
    const find = (n: string): any => root.getObjectByName(n) ?? null;
    const nodes: any = { turret: find('pivot_turret'), mold: find('pivot_mold'), torch: find('torch_head') };
    if (nodes.torch) nodes.torch.userData.bindX = nodes.torch.position.x;
    if (nodes.mold) nodes.mold.userData.bindY = nodes.mold.position.y;
    finishIndustrialAsset(root);
    // F-09: merge static sub-meshes per material (draw-call budget). Mark animated nodes first.
    for (const n of [nodes.turret, nodes.mold, nodes.torch]) if (n) n.userData.animated = true;
    mergeStaticMeshesByMaterial(root);
    applyHeroShadowBudget(root); // F-09 pass 06: CCM hero caster budget
    // strand glow overlay on the roller-table line — visible ONLY while casting
    const strand: any = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.29),
      new THREE.MeshStandardMaterial({ color: '#ff9a3c', emissive: '#ff9a3c', emissiveIntensity: 0.8 }));
    strand.position.set(1.05, 0.95, 0); strand.visible = false;
    root.add(strand);
    const holder: any = new THREE.Group(); holder.add(root);
    return { holder, nodes, strand, disp: { turret: Math.PI }, lastT: 0 };
  }, [gltf]);
  useRafLoop(() => {
    if (!rig) return;
    const s4: any = SESSION.stateOf('slice4');
    const now = performance.now() / 1000;
    const pose = casterPoseView(s4?.ccm, now);
    const dt = Math.max(0, Math.min(0.1, rig.lastT ? now - rig.lastT : 0.016)); rig.lastT = now;
    // heavy turret indexing — never a snap (hundreds of tonnes of ladle+steel)
    rig.disp.turret += (pose.turretTarget - rig.disp.turret) * (1 - Math.exp(-dt / 1.4));
    if (rig.nodes.turret) rig.nodes.turret.rotation.y = rig.disp.turret;
    if (rig.nodes.mold) rig.nodes.mold.position.y = rig.nodes.mold.userData.bindY + pose.moldOsc;
    if (rig.nodes.torch) rig.nodes.torch.position.x = rig.nodes.torch.userData.bindX + (pose.torchX - TORCH_HOME_X);
    rig.strand.visible = pose.casting;
    (window as any).__steelxCaster = { casting: pose.casting, turret: rig.disp.turret, moldOsc: pose.moldOsc, torchX: pose.torchX };
  });
  if (!rig) return null;
  return <primitive object={rig.holder} position={pos} />;
}

// ---------- S4.2: billet rows — ONE instanced draw, hot->cold fade from sim billet age ----------
// Replaces the 18 static billet meshes (frees 17 draws). Per-instance emissive: the
// shader multiplies totalEmissiveRadiance by diffuseColor.rgb (which already carries
// instanceColor) — hot slots glow orange, cold slots fade to dark steel.
const BILLET_COLD = new THREE.Color('#3a3f46');
const BILLET_HOT = new THREE.Color('#ff9a3c');
function BilletRows() {
  const mesh = React.useMemo(() => {
    const mat: any = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.5, roughness: 0.45, emissive: '#ff9a3c', emissiveIntensity: 0.55 });
    mat.onBeforeCompile = (sh: any) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
    };
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, BILLET_SLOTS);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = true; m.frustumCulled = false;
    return m;
  }, []);
  const tmp = React.useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), c: new THREE.Color() }), []);
  // slice4 events are PER-TICK (no history) — remember the last cast-completion tick
  // seen live; billet age = current tick minus that (presentation-side tracker).
  const lastCast = React.useRef(-1);
  useRafLoop(() => {
    const s4: any = SESSION.stateOf('slice4');
    const tick = s4?.tick ?? 0;
    if (lastCastAgeTicks(s4?.events, tick) < 1e6) lastCast.current = tick;
    const age = lastCast.current >= 0 ? Math.max(0, tick - lastCast.current) : 1e9;
    const view = billetYardView(s4?.billet_yard_t ?? 0, age);
    for (let i = 0; i < BILLET_SLOTS; i++) {
      const bay = Math.floor(i / 9), k = i % 9;
      tmp.p.set(-0.85 * YARD_SCALE + (k % 3) * 0.85 * YARD_SCALE, 0.42, BAY_Z(bay) - 1.1 * YARD_SCALE + Math.floor(k / 3) * 1.1 * YARD_SCALE);
      tmp.s.set(i < view.count ? 6 * YARD_SCALE : 0.0001, i < view.count ? 0.15 : 0.0001, i < view.count ? 0.15 : 0.0001);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      mesh.setMatrixAt(i, tmp.m);
      tmp.c.copy(BILLET_COLD).lerp(BILLET_HOT, view.heat[i]);
      mesh.setColorAt(i, tmp.c);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    (window as any).__steelxBillets = { count: view.count, newestHeat: view.count ? view.heat[view.count - 1] : 0, age };
  });
  return <primitive object={mesh} />;
}

function Slice4({ at }: { at: [number, number, number] }) {
  const steel = <meshStandardMaterial color="#687681" metalness={0.68} roughness={0.56} />;
  const YardProps4 = useYardProps();
  // guided-build reveal per node (same rule as slice1/slice3)
  const feed = SESSION.builtNode('scrap_feed');
  const eaf4 = SESSION.builtNode('eaf');
  const lf = SESSION.builtNode('lf');
  const cc = SESSION.builtNode('cc');
  const yard4 = SESSION.builtNode('billet_yard');
  return (
    <group position={at}>
      <ShadowBudget><MeltshopInfrastructure /></ShadowBudget>
      {feed && <Reveal built={feed}><Glb url={modelUrl('slice4', 'feed.glb')} scale={4.5} pos={[-10, 0, 0]} /></Reveal>}
      {eaf4 && <group position={[-5, 0, 0]}><EafHeatCycle /></group>}
      {/* S3.1: EAF feed interface gauges — scrap (rust) + DRI (silver) levels from the
          feed ledger; 200 t full-scale is a presentation design value (sme_pending). */}
      {eaf4 && SESSION.feed && <>
        <FillGauge pos={[-1.3, 0.02, 1.6]} size={[0.5, 2.0, 0.5]} color={STREAM.scrap} hookId="eaf_scrap"
          frac={() => (SESSION.feedVisualSnapshot()?.state.registry.inventories['eaf_scrap']?.usable_t ?? 0) / 200} />
        <FillGauge pos={[-1.3, 0.02, -1.6]} size={[0.5, 2.0, 0.5]} color={STREAM.dri} hookId="eaf_dri"
          frac={() => (SESSION.feedVisualSnapshot()?.state.registry.inventories['eaf_dri']?.usable_t ?? 0) / 200} />
      </>}
      {lf && <Reveal built={lf}><Glb url={modelUrl('slice4', 'lrf.glb')} scale={3} pos={[0, 0, 0]} /></Reveal>}
      {cc && <><CcmHero pos={[5, 0, 0]} />
      <FlowPulse from={[-2.5, 0.8, 0]} to={[3.5, 0.8, 0]} active={() => !!(SESSION.stateOf('slice4') as any)?.ccm?.busy_ladle_id} color={STREAM.hot_metal} /></>}
      {/* F-09 draw budget: gantry + sleepers merged into 2 static meshes (was ~15 JSX
          meshes = ~30 draws with shadows). Same shapes/positions as before. */}
      {yard4 && <group position={[10, 0, -3.5]}>
        {YardProps4.map((m, i) => <primitive key={i} object={m} />)}
        {/* S4.2: instanced billet rows with sim-age hot->cold fade (was 18 static meshes) */}
        <BilletRows />
      </group>}
      <LABEL3 at={at} items={[...(feed ? [['Feed', -10, 6]] : []), ...(eaf4 ? [['EAF (S4)', -5, 6]] : []), ...(lf ? [['LRF', 0, 6]] : []), ...(cc ? [['CCM', 5, 8], ['Caster Runout & Spray Zone', 8.8, 3.2]] : []), ...(eaf4 && lf ? [['Ladle Transfer Bay', -1.5, 9.2], ['Meltshop Crane Bay', 1.2, 9.6]] : []), ...(yard4 ? [['Billet Yard', 10, 5]] : [])] as Array<[string, number, number]>} />
    </group>
  );
}

// ---------- S5.3: animated rebar-mill hero (charge gate slides while feeding) ----------
// Procedural hero (tools/blender/hero_rebar_mill.py) replaces the rm-1024 ComfyUI GLB.
// Built at final scene size (scale 1). charge_gate named node slides +x while the mill
// feeds; mouth glow is busy-gated — same state source as FlowPulse below.
function RebarMillFullplant({ pos }: { pos: [number, number, number] }) {
  const [gltf, setGltf] = React.useState<any>(null);
  React.useEffect(() => {
    let alive = true;
    new GLTFLoader().load(modelUrl('slice5', 'rebar_mill_hero.glb'), (g: { scene: THREE.Group }) => { if (alive) setGltf(g.scene); },
      undefined, (err: unknown) => console.error(`GLB load failed (rebar_mill_hero):`, err));
    return () => { alive = false; };
  }, []);
  const rig = React.useMemo(() => {
    if (!gltf) return null;
    const root: any = gltf.clone();
    const gate = root.getObjectByName('charge_gate');
    if (gate) { gate.userData.bindX = gate.position.x; gate.userData.animated = true; }
    finishIndustrialAsset(root);
    // F-09: merge static sub-meshes per material (draw-call budget).
    mergeStaticMeshesByMaterial(root);
    applyHeroShadowBudget(root); // F-09 pass 06: rebar-mill hero caster budget
    const glow: any = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 1.0),
      new THREE.MeshStandardMaterial({ color: '#ff7040', emissive: '#ff7040', emissiveIntensity: 0.8 }));
    glow.position.set(-1.22, 0.72, 0); glow.visible = false;
    root.add(glow);
    const holder: any = new THREE.Group(); holder.add(root);
    return { holder, gate, glow, lastT: 0, gateDisp: 0 };
  }, [gltf]);
  useRafLoop(() => {
    if (!rig) return;
    const s5: any = SESSION.stateOf('slice5');
    const busy = !!s5?.mill?.busy;
    const now = performance.now() / 1000;
    const dt = Math.max(0, Math.min(0.1, rig.lastT ? now - rig.lastT : 0.016)); rig.lastT = now;
    const cur = rig.gateDisp ?? 0;
    const next = cur + ((busy ? 0.9 : 0) - cur) * (1 - Math.exp(-dt / 0.8));
    rig.gateDisp = next;
    if (rig.gate) rig.gate.position.x = rig.gate.userData.bindX + next;
    rig.glow.visible = busy;
  });
  if (!rig) return null;
  return <primitive object={rig.holder} position={pos} />;
}

// ---------- Slice 5: rebar mill GLB + product-yard gantry + order docks ----------
function Slice5({ at }: { at: [number, number, number] }) {
  const steel = <meshStandardMaterial color="#687681" metalness={0.68} roughness={0.56} />;
  const YardProps5 = useYardProps(STREAM.rebar);
  // guided-build reveal per node (same rule as slice1/slice3)
  const mill = SESSION.builtNode('bar_mill');
  const yard5 = SESSION.builtNode('finished_yard');
  const docks = SESSION.builtNode('dispatch');
  return (
    <group position={at}>
      <ShadowBudget><RollingMillInfrastructure /></ShadowBudget>
      {mill && <><RebarMillFullplant pos={[-2, 0, 0]} />
      <FlowPulse from={[-6, 0.8, 0]} to={[1.5, 0.7, 0]} active={() => !!(SESSION.stateOf('slice5') as any)?.mill?.busy} color={STREAM.rebar} /></>}
      {/* F-09 draw budget: gantry + sleepers merged (was ~15 JSX meshes incl. 18 bundle
          bars = ~36 draws with shadows). Same shapes/positions as before. */}
      {yard5 && <group position={[3, 0, 0]}>
        {YardProps5.map((m, i) => <primitive key={i} object={m} />)}
      </group>}
      {/* parked dispatch vehicle reuses the Slice 5 hero truck asset; motion stays in the standalone slice renderer */}
      {docks && <Glb url={modelUrl('slice5', 'flatbed_truck.glb')} scale={1} pos={[9.4, 0, -5.0]} />}
      {/* order docks */}
      {docks && [-2.6, 0, 2.6].map((dz) => (
        <mesh key={dz} position={[9, 0.3, dz]}><boxGeometry args={[1.4, 0.6, 1.8]} /><meshStandardMaterial color="#333b45" /></mesh>
      ))}
      <LABEL3 at={at} items={[...(mill ? [['Rebar Mill Hall', -2, 8.1]] : []), ...(mill ? [['Cooling Bed', 3.2, 2.0], ['Shear & Bundling', 6.8, 3.8]] : []), ...(yard5 ? [['Product Yard', 3, 5]] : []), ...(docks ? [['Truck Dispatch & Weighbridge', 9.1, 1.4], ['Order Docks', 9, 2.4]] : [])] as Array<[string, number, number]>} />
    </group>
  );
}

// ---------- Sim-driven animation (contract clause 5: state-driven, not decorative) ----------
/** Travelling tonnage pulse along a conveyor line — active() reads live sim state. */
function FlowPulse({ from, to, active, color }: { from: [number, number, number]; to: [number, number, number]; active: () => boolean; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useRafLoop((t) => {
    const m = ref.current; if (!m) return;
    const on = active();
    m.visible = on;
    if (!on) return;
    const p = (t % 2.4) / 2.4; // one traverse per 2.4 s while the flow is active
    m.position.set(from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, from[2] + (to[2] - from[2]) * p);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.28, 10, 10]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} />
    </mesh>
  );
}

/** Plain rAF loop helper (avoids the useFrame-import black-screen pitfall). */
function useRafLoop(fn: (t: number) => void) {
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const loop = () => { fn((performance.now() - start) / 1000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fn]);
}

function LABEL3({ at, items }: { at: [number, number, number]; items: Array<[string, number, number]> }) {
  pushLabels(`l3-${at.join(',')}`, items.map(([label, x, y]) => ({ id: `l3-${at.join(',')}-${label}`, label, world: [at[0] + x, y, at[2]] })));
  return null;
}

/** Resolve the card for an equipment id — sequence build-step card first, else a known
 *  content card by id (e.g. dispatch_crane), else the drafted placeholder. */
function equipCardFor(id: string): { card: any | null; drafted: boolean } {
  const step = SESSION.seqSteps.find((s) => s.type === 'build' && s.node_id === id);
  if (step?.card_id && ONBOARD_CARDS[step.card_id]) return { card: ONBOARD_CARDS[step.card_id], drafted: false };
  if (ONBOARD_CARDS[id]) return { card: ONBOARD_CARDS[id], drafted: false };
  if (DRAFTED_CARD[id]) return { card: DRAFTED_CARD[id], drafted: true };
  return { card: null, drafted: false };
}

// ---------- Left equipment pane (Yasser round-2 observation 3.0) ----------
// The in-world tap popup proved unreliable, so discovery moves to a collapsible left panel:
// every piece of equipment in the level is listed; tapping its ▾ expands the related info
// card(s) inline (accordion pattern, same as the right-panel HUD). Missing cards show the
// drafted placeholder clearly marked PENDING APPROVAL.
const EQUIP_PANE_OPEN: { current: boolean } = { current: false };

function EquipPane() {
  const [open, setOpen] = useState(EQUIP_PANE_OPEN.current);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [, bump] = useState(0);
  useEffect(() => {
    const h = () => bump((n) => n + 1);
    window.addEventListener('steelx-tick', h);
    window.addEventListener('steelx-onboard', h);
    return () => { window.removeEventListener('steelx-tick', h); window.removeEventListener('steelx-onboard', h); };
  }, []);
  const toggle = () => { EQUIP_PANE_OPEN.current = !open; setOpen(!open); };
  if (!open) {
    return (
      <div id="eqpane-collapsed">
        <button onClick={toggle} aria-label="Open equipment list">☰ Equipment</button>
      </div>
    );
  }
  const entries = equipmentIndex();
  const bySlice: Record<string, EquipEntry[]> = {};
  for (const e of entries) (bySlice[e.sliceId] ??= []).push(e);
  return (
    <div id="eqpane">
      <div id="eqpane-head">
        <b>Equipment</b>
        <button onClick={toggle} aria-label="Close equipment list">✕</button>
      </div>
      {ZONES.map((z) => {
        const list = bySlice[z.id];
        if (!list?.length) return null;
        return (
          <section key={z.id} className="eq-slice">
            <h4>{z.name}</h4>
            {list.map((e) => {
              const built = SESSION.builtNode(e.nodeId) || e.drafted;
              const isOpen = !!expanded[e.nodeId];
              return (
                <div key={e.nodeId} className={`eq-item${built ? '' : ' eq-locked'}`}>
                  <button className="eq-head" onClick={() => setExpanded((m) => ({ ...m, [e.nodeId]: !isOpen }))} aria-expanded={isOpen}>
                    <span className="eq-caret">{isOpen ? '▾' : '▸'}</span>
                    <span className="eq-name">{e.name}</span>
                    {!built && <span className="eq-lock">🔒</span>}
                    {e.drafted && <span className="eq-draft">DRAFT</span>}
                  </button>
                  {isOpen && (() => {
                    // S6.2: live cutaway card first for EAF/DRP (same view as the tap popup).
                    const cut = liveCutaway(e.nodeId);
                    return (
                      <>
                        {cut && <div className="eq-card"><CutawayCard view={cut} /></div>}
                        {e.cardIds.map((cid) => {
                          const { card, drafted } = equipCardFor(cid) as any;
                          const view = stepCardView(card ?? (e.drafted ? DRAFTED_CARD[e.nodeId] : null), 'card');
                          return (
                            <div className="eq-card" key={cid}>
                              {drafted && <div className="ob-step">DRAFT — pending Yasser approval</div>}
                              {!cut && <b>{view.title}</b>}
                              {!cut && view.body && <p>{view.body}</p>}
                              {view.stats.length > 0 && (
                                <table className="ob-stats"><tbody>{view.stats.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
                              )}
                              {view.trivia && <div className="ob-trivia">{view.trivia}</div>}
                            </div>
                          );
                        })}
                      </>
                    );
                  })()}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

// ---------- S6.1 mute toggle (the kit persists its own localStorage flag) ----------
function MuteToggle() {
  const [muted, setMuted] = useState(() => typeof localStorage !== 'undefined' && localStorage.getItem('steelx-mute') === '1');
  return (
    <button id="mute-toggle" aria-label={muted ? 'Unmute' : 'Mute'}
      onClick={() => {
        if (!AUDIO) AUDIO = createAudioKit();
        const m = !AUDIO.muted();
        AUDIO.setMuted(m);
        setMuted(m);
      }}>
      {muted ? '🔇' : '🔊'}
    </button>
  );
}

// ---------- S6.5 environment (Poly Haven CC0 KTX2 ground + 1K HDRI, desktop env only) ----------
// Load-then-swap: the ground keeps its flat LIGHTING.ground_color until the KTX2 set
// resolves; a failed load changes nothing. The HDRI lights reflections/ambient only —
// background stays the fog color (readable-diorama rule; no skybox, no day/night).
// IMPORTANT: this component MUST render inside <Canvas> so useStore sees the R3F root
// store — outside it there is no store and the env kit silently stays off.
function GroundPlane() {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const store = useStore(); // R3F v9: returns the zustand store itself (no selector arg)
  useEffect(() => {
    if (!matRef.current) return;
    const { gl, scene } = store.getState();
    if (!gl || !scene) return;
    let applied = 0;
    applyPbrSet(gl, matRef.current, 'asphalt_floor', [22, 9], () => { applied++; });
    (window as any).__steelxS65 = { get: () => ({ mat: matRef.current, scene, applied }) }; // S6.5 probe hook
    // ?env=0 A/B switch: env lighting (PMREM + per-material IBL shading) is ~free on a
    // real GPU but costs the headless SwiftShader probe ~13 fps — that parameterization
    // lets the perf gate isolate it on any rig instead of guessing.
    if (!new URLSearchParams(location.search).has('env')) {
      applyHdriEnv(gl, scene, { intensity: 0.45 });
    }
  }, []);
  return (
    <mesh position={[-2, -0.01, 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[110, 46]} />
      <meshStandardMaterial ref={matRef} color={GROUND_COLOR} roughness={0.95} />
    </mesh>
  );
}

// ---------- Scene ----------
function Scene() {
  const [, setFlow] = useState(0); // re-render when the guided flow moves (slice visibility, park banner)
  useEffect(() => {
    AUDIO = createAudioKit(); // S6.1: synth kit arms on first pointerdown (browser gesture rule)
    const bump = () => { pumpAudioFromSlices(); setFlow((n) => n + 1); };
    window.addEventListener('steelx-tick', bump);
    window.addEventListener('steelx-onboard', bump);
    const unsub = subscribeSelect(bump); // equip popup opens/closes on tap -> re-render Scene
    return () => { window.removeEventListener('steelx-tick', bump); window.removeEventListener('steelx-onboard', bump); unsub(); };
  }, []);
  // NO top-of-Scene LABELS clear — see Label registry comment (that clear = the flicker).
  const target: [number, number, number] = [-2, 1.5, 6];
  const aspect = (typeof window !== 'undefined' ? window.innerWidth / window.innerHeight : 1.6);
  const dist = Math.max(58, 92 / (2 * Math.tan((45 * Math.PI / 180) / 2)) * (aspect < 1.6 ? 1.6 / aspect : 1));
  const home = { target, azDeg: 0, elDeg: 42, dist, minDist: 12, maxDist: 170 };
  const posOf = (id: string): [number, number, number] => {
    const z = ZONES.find((zz) => zz.id === id)!;
    return [z.pos[0], 0, z.pos[2]];
  };
  return (
    <div id="scene">
      <Canvas camera={{ fov: 45 }} shadows gl={{ antialias: true, toneMapping: TONE_MODE, toneMappingExposure: EXPOSURE }}>
        <LabelCameraBridge />
        <ZoneTapFallback />
        <ViewCamera home={home} />
        {/* S0.4 lighting rig (PLAN_FORGED §2): fixed golden-hour — warm sun ~35° with long
            shadows, hemisphere sky/rust fill, steel-blue distance fog. NO day/night, NO DOF. */}
        <color attach="background" args={[new THREE.Color(LIGHTING.fog_color)]} />
        {FOG_ON && <fog attach="fog" args={[LIGHTING.fog_color, LIGHTING.fog_near, LIGHTING.fog_far]} />}
        <hemisphereLight color={LIGHTING.sky_color} groundColor={LIGHTING.ground_bounce} intensity={LIGHTING.hemi_intensity} />
        <directionalLight
          position={LIGHTING.sun_dir}
          color={LIGHTING.sun_color}
          intensity={LIGHTING.sun_intensity}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={60}
          shadow-camera-bottom={-60}
          shadow-camera-far={160}
          shadow-bias={-0.0005}
        />
        {/* continuous plant ground — S6.5: flat albedo until the KTX2 set resolves, then
            asphalt-floor maps ride on top (load-then-swap; failure = today's look). */}
        <GroundPlane />
        {/* F-09 pass 06: spine props were 5 uncapped casters; keep the two largest. */}
        <ShadowBudget cast={2}><IndustrialSpine /></ShadowBudget>
        <StreamStrips />
        {SESSION.builtNode('conv_ore_drp') && <OreBelt />}
        {ZONES.map((z) => <Zone key={z.id} zone={z} />)}
        <SelectionRim />
        {ZONES.map((z) => <LockedVeil key={`veil-${z.id}`} zone={z} />)}
        <Slice1 at={posOf('slice1')} />
        {/* slices 2-5 geometry stays hidden until the guided flow builds that slice's
            nodes (per-slice design work; Yasser observation 2026-10-26) */}
        {SESSION.sliceBuildDone('slice2') && <Slice2 at={posOf('slice2')} />}
        {SESSION.sliceBuildDone('slice3') && <Slice3 at={posOf('slice3')} />}
        {SESSION.sliceBuildDone('slice4') && <Slice4 at={posOf('slice4')} />}
        {SESSION.sliceBuildDone('slice5') && <Slice5 at={posOf('slice5')} />}
        <StateRings />
        <PlacementFx />
      </Canvas>
      <LabelLayer />
      <div id="toast-stack" aria-live="polite" />
      <MuteToggle />
      <EquipPane />
      <EquipPopup />
      <div id="hud"><b>SteelX — full plant (play home)</b><br /><small>{SESSION.onboard.clockRunning ? 'tap a zone for its live card · sim runs while you look around' : 'guided build — follow the step card in the panel'}</small></div>
      {SESSION.slice1BuildDone() && !SESSION.onboardingComplete() && SESSION.onboard.index >= 0 && SESSION.seqSteps[SESSION.onboard.index]?.type === 'park' && (
        <div id="park-banner"><b>Slice 1 is built — now play it.</b><br /><small>Finish the Slice 1 quests in the panel to unlock building the next slice.</small></div>
      )}
      <ResetViewButton />
      <ViewNavButtons />
      <div id="panel">
        <OnboardingCard
          steps={SESSION.seqSteps}
          state={SESSION.onboard}
          cardsById={ONBOARD_CARDS}
          onDismiss={() => { SESSION.dismissCard(); notifyOnboard(); }}
          onBuild={() => {
            const nodeId = SESSION.confirmBuild(); // returns the placed node key (null if no build step)
            if (nodeId) triggerPlacementFx(nodeId);  // S6.4: pop + dust + thud at the new node
            AUDIO?.play('confirm');
            window.dispatchEvent(new Event('steelx-tick')); notifyOnboard();
          }}
        />
        <PlantHud session={SESSION} />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Scene />);

// Test/dev hook: programmatic zone selection (probes use this to exercise the two-tier tap
// path without raycast guesswork; harmless in production).
(window as any).__steelxSelect = selectZone;
(window as any).__steelxEquip = selectEquip;
(window as any).__steelxSession = SESSION; // perf/quest probes (S0.4 baseline script) — read-only usage
(window as any).__fpStreamTap = () => STREAM_TAP.current; // S6.3 probe: which stream is highlighted

// S0.5 boot restore: a valid fullplant save resumes the campaign mid-game (onboarding
// skipped to its saved step); missing/corrupt/old-schema saves fall through to a fresh
// game (reject-never-default). Runs BEFORE render so the 3D tree paints the restored plant.
const RESUMED = SESSION.tryRestore();
if (RESUMED) window.dispatchEvent(new Event('steelx-onboard')); // HUD/accordions re-read state
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') SESSION.autosave(); // tab close / phone background
});

// S0.4 dev probe hook: ViewCamera publishes the live renderer/scene/camera so rig probes can
// read tone mapping + light params from real pixels' source of truth (dev-only, harmless).
