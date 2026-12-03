import type { god_sim_facility_id_type } from "../../01_types/godsim/god_sim_facility_id";
import { god_sim_start_facilities } from "../../07_data/god_sim_facility_catalog";

export type god_sim_start_spot_type = {
    facility_id: god_sim_facility_id_type;
    region_id: string;
    x: number;
    y: number;
};

const spots: ReadonlyArray<{ facility_id: god_sim_facility_id_type; ox: number; oy: number }> = [
    { facility_id: "town_hall", ox: 0, oy: 0 },
    { facility_id: "kitchen", ox: 240, oy: 0 },
    { facility_id: "mill", ox: 480, oy: 0 },
    { facility_id: "hearth", ox: 240, oy: 200 },
    { facility_id: "well", ox: 240, oy: -200 },
    { facility_id: "field", ox: -240, oy: -200 },
    { facility_id: "field", ox: -480, oy: -200 },
    { facility_id: "grove", ox: -480, oy: 0 },
    { facility_id: "pit", ox: -480, oy: 200 },
];

export function god_sim_start_spots(board_w: number, board_h: number): god_sim_start_spot_type[] {
    const cx = board_w / 2;
    const cy = board_h / 2;
    const wanted = god_sim_start_facilities();
    const used = new Set<number>();
    const out: god_sim_start_spot_type[] = [];
    const counts: Partial<Record<god_sim_facility_id_type, number>> = {};
    for (const facility_id of wanted) {
        const slot = spots.findIndex((spot, i) => spot.facility_id === facility_id && !used.has(i));
        const n = (counts[facility_id] ?? 0) + 1;
        counts[facility_id] = n;
        const region_id = `${facility_id}_${n}`;
        if (slot >= 0) {
            used.add(slot);
            const spot = spots[slot]!;
            out.push({
                facility_id,
                region_id,
                x: cx + spot.ox,
                y: cy + spot.oy,
            });
            continue;
        }
        out.push({
            facility_id,
            region_id,
            x: cx,
            y: cy + 200 + n * 40,
        });
    }
    return out;
}
