import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import { board_game_mana_held } from "../boardgame/mana_cost";
import { unit_identity } from "./rts2_duty";
import { house_caps_for, house_unit_cap, type rts2_house_caps_type } from "../../07_data/tech/tech_catalog";

export function local_player_team_id(manager: entity_manager_definition): string {
    return manager.query(["player", "keyboard_input"])[0]?.components.player?.team_id ?? "P1";
}

function researched_for(manager: entity_manager_definition, team_id: string): string[] {
    const dock = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
    const human = local_player_team_id(manager);
    if (!dock || team_id !== human) return [];
    return dock.researched_techs ?? [];
}

export function team_house_caps(manager: entity_manager_definition, team_id: string): rts2_house_caps_type {
    return house_caps_for(researched_for(manager, team_id));
}

export function team_identity_counts(units: entity_type[]): Record<identity_id_type, number> {
    const counts: Record<identity_id_type, number> = {
        civilian: 0,
        soldier: 0,
        tank: 0,
    };
    for (const unit of units) {
        const id = unit_identity(unit) ?? "civilian";
        counts[id] += 1;
    }
    return counts;
}

export function team_stockpile(manager: entity_manager_definition, team_id: string): number {
    let n = 0;
    for (const unit of manager.query(["team", "mana"])) {
        if (unit.components.controllable) continue;
        if (unit.components.team!.id !== team_id) continue;
        n += board_game_mana_held(unit.components.mana!);
    }
    for (const base of manager.query(["controllable", "mana"])) {
        const ctrl = base.components.controllable!;
        if (ctrl.owner !== team_id || ctrl.conversion) continue;
        n += board_game_mana_held(base.components.mana!);
    }
    return n;
}

export function team_at_unit_cap(
    manager: entity_manager_definition,
    team_id: string,
    units: entity_type[],
    identity?: identity_id_type,
): boolean {
    const caps = team_house_caps(manager, team_id);
    if (units.length >= house_unit_cap(caps)) return true;
    if (!identity) return false;
    const counts = team_identity_counts(units);
    return counts[identity] >= caps[identity];
}

export function team_at_stockpile_cap(manager: entity_manager_definition, team_id: string): boolean {
    const caps = team_house_caps(manager, team_id);
    return team_stockpile(manager, team_id) >= caps.stockpile;
}
