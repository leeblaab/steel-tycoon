# S5.4 / S5.5 gap evidence, part 3: objective pixel stats over the stills the probes wrote.
# Reads ONLY the PNGs scripts/s54_mill_nod.mjs, s55_shipment_shots.mjs and s54_s55_home_gap.mjs
# captured, and writes s54/s54_lum_stats.json + s55/s55_lum_stats.json next to them.
# Run from web/ with any Python that has Pillow:
#   python scripts/s54_s55_lum_stats.py ../docs/evidence
# Metric definitions (fixed so the numbers are comparable between surfaces):
#   mean_lum / max_lum  Rec.709 luminance 0.2126R+0.7152G+0.0722B over the ROI.
#   hot_orange          px with R>200 and 90<=G<=210 and B<110: the signature of the
#                       toneMapped:false emissive bar, furnace mouth and FlowPulse strip.
#   delta_*             consecutive stills in a pair, |lum A - lum B| > 24, the same
#                       threshold as docs/evidence/f09_pass06/closeup_method.md.
#   ROIs are per-surface: the two apps frame the machine differently, so each ROI is the
#                       machine box in that app frame, in px of the 1280x800 stills.
import json, sys, os
from PIL import Image

EVID = sys.argv[1] if len(sys.argv) > 1 else '../docs/evidence'
MILL_PORT_ROI = (300, 320, 780, 540)    # slice5 port: mill stands plus run-out bed
MILL_HOME_ROI = (520, 350, 780, 560)    # fullplant home: same machine, its own camera
TRUCK_PORT_ROI = (470, 445, 780, 575)   # slice5 port: truck body on the dispatch road
TRUCK_HOME_ROI = (760, 380, 950, 500)   # fullplant home: the parked truck GLB
TICKET_PORT_ROI = (540, 382, 680, 412)  # slice5 port: the weighbridge DOM label box
def stats(path, roi):
    im = Image.open(path).convert('RGB').crop(roi)
    raw = im.tobytes()
    px = [(raw[i], raw[i + 1], raw[i + 2]) for i in range(0, len(raw), 3)]
    lum = [0.2126 * r + 0.7152 * g + 0.0722 * b for (r, g, b) in px]
    hot = sum(1 for (r, g, b) in px if r > 200 and 90 <= g <= 210 and b < 110)
    return {'px': len(px), 'mean_lum': round(sum(lum) / len(lum), 2), 'max_lum': round(max(lum), 1), 'hot_orange': hot}, lum

def pair(pa, pb, roi):
    a, la = stats(pa, roi)
    b, lb = stats(pb, roi)
    up = sum(1 for x, y in zip(la, lb) if y - x > 24)
    dn = sum(1 for x, y in zip(la, lb) if x - y > 24)
    lo = sum(1 for x, y in zip(la, lb) if abs(y - x) > 4)
    return {'before': os.path.basename(pa), 'after': os.path.basename(pb), 'roi': list(roi),
            'before_stats': a, 'after_stats': b, 'delta_gt24_brighter': up,
            'delta_gt24_darker': dn, 'changed_px': up + dn,
            'changed_px_gt4_lum': lo}
def s54():
    d = os.path.join(EVID, 's54')
    shots = [os.path.join(d, 's54_idx%03d.png' % i) for i in (4, 5, 6, 7, 8, 9)]
    per_shot = []
    for i, p in zip((4, 5, 6, 7, 8, 9), shots):
        st, _ = stats(p, MILL_PORT_ROI)
        per_shot.append({'record_idx': i, 'tick': i + 1, 'file': os.path.basename(p), 'roi_stats': st})
    pairs = [pair(shots[i], shots[i + 1], MILL_PORT_ROI) for i in range(len(shots) - 1)]
    hp = [os.path.join(d, 's54_home_mill_a.png'), os.path.join(d, 's54_home_mill_b.png')]
    home = pair(hp[0], hp[1], MILL_HOME_ROI)
    home['state'] = 'mid-roll pair: mill.busy, phase rolling, phase_progress 0.8 (s5_tick 8 / plant tick 408 -> 411)'
    hi = [os.path.join(d, 's54_home_mill_idle_a.png'), os.path.join(d, 's54_home_mill_idle_b.png')]
    home_idle = pair(hi[0], hi[1], MILL_HOME_ROI)
    home_idle['state'] = 'idle pair: mill not busy, plant ticks 1408 -> 1412'
    return {'what_this_measures': 'Does the mill ROI hold an emissive roll bar, and does the ROI change between consecutive ticks?',
            'roi_port': list(MILL_PORT_ROI), 'roi_home': list(MILL_HOME_ROI),
            'port_per_shot': per_shot, 'port_consecutive_pairs': pairs,
            'home_pair_midroll': home, 'home_pair_idle': home_idle}
def s55():
    d = os.path.join(EVID, 's55')
    shots = [os.path.join(d, 's55_idx%03d.png' % i) for i in (66, 67, 68, 69, 70, 71)]
    truck = [pair(shots[i], shots[i + 1], TRUCK_PORT_ROI) for i in range(len(shots) - 1)]
    ticket = [pair(shots[i], shots[i + 1], TICKET_PORT_ROI) for i in range(len(shots) - 1)]
    hp = [os.path.join(d, 's55_home_dispatch_a.png'), os.path.join(d, 's55_home_dispatch_b.png')]
    home = pair(hp[0], hp[1], TRUCK_HOME_ROI)
    home['state'] = 'crane busy_task_id T2, remaining_ticks 2 (s5_tick 19 -> 22)'
    hi = [os.path.join(d, 's55_home_dispatch_idle_a.png'), os.path.join(d, 's55_home_dispatch_idle_b.png')]
    home_idle = pair(hi[0], hi[1], TRUCK_HOME_ROI)
    home_idle['state'] = 'idle pair: crane free, plant ticks 1416 -> 1420'
    return {'what_this_measures': 'Does a truck move through the dispatch ROI, and does a weighbridge ticket appear in the label ROI?',
            'roi_truck_port': list(TRUCK_PORT_ROI), 'roi_truck_home': list(TRUCK_HOME_ROI),
            'roi_ticket_port': list(TICKET_PORT_ROI),
            'port_truck_pairs': truck, 'port_ticket_pairs': ticket,
            'home_truck_pair_busy': home, 'home_truck_pair_idle': home_idle}

os.makedirs(os.path.join(EVID, 's54'), exist_ok=True)
os.makedirs(os.path.join(EVID, 's55'), exist_ok=True)
with open(os.path.join(EVID, 's54', 's54_lum_stats.json'), 'w', encoding='utf-8') as f:
    json.dump(s54(), f, indent=1)
with open(os.path.join(EVID, 's55', 's55_lum_stats.json'), 'w', encoding='utf-8') as f:
    json.dump(s55(), f, indent=1)
print('wrote s54/s54_lum_stats.json and s55/s55_lum_stats.json')
