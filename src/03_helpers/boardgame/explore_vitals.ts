import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";
import type { explore_vital_map_type } from "../../01_types/explore/explore_vital_color";
import { explore_vital_colors } from "../../01_types/explore/explore_vital_color";
import type { explore_inventory_item_type } from "../../01_types/components/explore_inventory_component";
import type { explore_vitals_component_type } from "../../01_types/components/explore_vitals_component";
import { get_explore_item_definition } from "../../07_data/explore_item_catalog";
import { board_game_mana_hex } from "./mana_colors";
import { find_explorer_entity, find_explorer_inventory, get_explore_session } from "./explore_session";

export function vital_color_hex(color: explore_vital_color_type): string {
    return board_game_mana_hex[color];
}

export function item_vital_text(item_id: string): string {
    const def = get_explore_item_definition(item_id);
    if (!def) return item_id;
    const parts: string[] = [];
    for (const color of explore_vital_colors) {
        const n = def.vital_mods[color] ?? 0;
        if (n === 0) continue;
        const tag = color[0]!.toUpperCase();
        parts.push(n > 0 ? `+${n}${tag}` : `${n}${tag}`);
    }
    return parts.length ? parts.join(" ") : "no shift";
}

export function sum_item_vital_mods(items: readonly explore_inventory_item_type[]): explore_vital_map_type {
    const out: explore_vital_map_type = {
        red: 0,
        green: 0,
        yellow: 0,
        blue: 0,
        purple: 0,
    };
    for (const item of items) {
        const mods = item.vital_mods ?? get_explore_item_definition(item.item_id)?.vital_mods ?? {};
        for (const color of explore_vital_colors) {
            out[color] += mods[color] ?? 0;
        }
    }
    return out;
}

export function effective_vital_max(
    vitals: explore_vitals_component_type,
    items: readonly explore_inventory_item_type[],
): explore_vital_map_type {
    const mods = sum_item_vital_mods(items);
    const out: explore_vital_map_type = {
        red: 0,
        green: 0,
        yellow: 0,
        blue: 0,
        purple: 0,
    };
    for (const color of explore_vital_colors) {
        out[color] = Math.max(0, vitals.base_max[color] + mods[color]);
    }
    return out;
}

export function clamp_vitals_to_max(manager: entity_manager_definition): void {
    const entity = find_explorer_entity(manager);
    const vitals = entity?.components.explore_vitals;
    const items = find_explorer_inventory(manager)?.items ?? [];
    if (!vitals) return;
    const max = effective_vital_max(vitals, items);
    for (const color of explore_vital_colors) {
        vitals.current[color] = Math.min(vitals.current[color], max[color]);
    }
}

export function fill_vitals_from_fountain(
    manager: entity_manager_definition,
    colors: readonly explore_vital_color_type[] = explore_vital_colors,
): void {
    const entity = find_explorer_entity(manager);
    const vitals = entity?.components.explore_vitals;
    const items = find_explorer_inventory(manager)?.items ?? [];
    if (!vitals) return;
    const max = effective_vital_max(vitals, items);
    for (const color of colors) {
        vitals.current[color] = max[color];
    }
}

export function pay_vital_toll(manager: entity_manager_definition, color: explore_vital_color_type, amount: number): void {
    const vitals = find_explorer_entity(manager)?.components.explore_vitals;
    if (!vitals) return;
    vitals.current[color] = Math.max(0, vitals.current[color] - amount);
}

export function any_vital_depleted(manager: entity_manager_definition): boolean {
    const vitals = find_explorer_entity(manager)?.components.explore_vitals;
    if (!vitals) return false;
    return explore_vital_colors.some((color) => vitals.current[color] <= 0);
}

export function mark_explore_lost(manager: entity_manager_definition, reason: string): void {
    const session = get_explore_session(manager);
    if (!session) return;
    session.lost = true;
    session.status_text = reason;
}
