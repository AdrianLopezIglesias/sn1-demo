import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import { point_in_rects } from "../boardgame/chamber_geometry";
import { get_entity_center } from "../math/geometry";
import { unit_assigned_base_id } from "./rts2_duty";

export function unit_preferred_mana(unit: entity_type): board_game_mana_color_type | null {
    return unit.components.mana_hunt?.color_rank[0] ?? null;
}

export function chip_is_preferred(unit: entity_type, chip: entity_type): boolean {
    const pref = unit_preferred_mana(unit);
    if (!pref) return false;
    return chip.components.mana_chip?.color === pref;
}

export function section_id_at_world(manager: entity_manager_definition, x: number, y: number): string | null {
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        if (point_in_rects(x, y, section.rects)) return section.section_id;
    }
    return null;
}

function room_neighbors(manager: entity_manager_definition): Map<string, string[]> {
    const neighbors = new Map<string, string[]>();
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        neighbors.set(section.section_id, [...section.neighbor_section_ids]);
    }
    return neighbors;
}

function rooms_within_hops(neighbors: Map<string, string[]>, start_id: string, hops: number): Set<string> {
    const dist = new Map<string, number>([[start_id, 0]]);
    const queue = [start_id];
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        const here = dist.get(id) ?? 0;
        if (here >= hops) continue;
        for (const next of neighbors.get(id) ?? []) {
            if (dist.has(next)) continue;
            dist.set(next, here + 1);
            queue.push(next);
        }
    }
    return new Set(dist.keys());
}

export function harvest_rooms_around_base(manager: entity_manager_definition, base_id: number, range?: number): Set<string> | null {
    const base = manager.get(base_id);
    const area = base?.components.rts2_base_regions?.area_room_ids;
    if (area && area.length > 0) return new Set(area);
    const home_id = base?.components.rts2_base_home?.section_id ?? base?.components.rts2_base_regions?.home_section_id;
    if (!home_id) return null;
    const hops = Number.isFinite(range) ? Math.max(0, Math.floor(range ?? 3)) : 3;
    return rooms_within_hops(room_neighbors(manager), home_id, hops);
}

export function unit_harvest_room_ids(manager: entity_manager_definition, unit: entity_type): Set<string> | null {
    const hunt = unit.components.mana_hunt;
    const base_id = unit_assigned_base_id(unit);
    if (!hunt || base_id == null) return null;
    return harvest_rooms_around_base(manager, base_id, hunt.exploration_range);
}

/** @deprecated use unit_harvest_room_ids */
export const unit_region_room_ids = unit_harvest_room_ids;

export function chip_in_unit_region(manager: entity_manager_definition, unit: entity_type, chip: entity_type): boolean {
    const rooms = unit_harvest_room_ids(manager, unit);
    if (!rooms) return true;
    const center = get_entity_center(chip);
    const section_id = section_id_at_world(manager, center.x, center.y);
    if (!section_id) return false;
    return rooms.has(section_id);
}
