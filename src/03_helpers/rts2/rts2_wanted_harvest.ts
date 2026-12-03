import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_missing, is_number } from "../sn1/is";
import { not } from "../sn1/not";
import { extras_held } from "./rts2_resource_harvest";

export function team_player_entity(manager: entity_manager_definition, team_id: unknown): entity_type | null {
    const players = manager.query(["player"]);
    for (const player of players) {
        const player_team_id = get_property(player, "components.player.team_id");
        const team_matches = is(player_team_id, "equal_to", team_id);
        if (team_matches) {
            return player;
        }
    }
    return null;
}

export function team_resource_wants(manager: entity_manager_definition, team_id: unknown): unknown {
    const player = team_player_entity(manager, team_id);
    if (is_missing(player)) {
        return null;
    }
    const wants = get_property(player, "components.player.resource_wants");
    if (is_missing(wants)) {
        return null;
    }
    return wants;
}

export function team_stock_amount(manager: entity_manager_definition, team_id: string, resource_id: rts2_resource_id_type): number {
    let held_amount = 0;
    const bases = manager.query(["controllable", "location"]);
    for (const base of bases) {
        const owner = get_property(base, "components.controllable.owner");
        const owner_matches = is(owner, "equal_to", team_id);
        if (not(owner_matches)) {
            continue;
        }
        const base_is_converting = not(is_missing(base, "components.controllable.conversion"));
        if (base_is_converting) {
            continue;
        }
        const amount = get_property(base, "components.mana." + resource_id, 0);
        if (not(is_number(amount))) {
            continue;
        }
        held_amount = held_amount + Number(amount);
    }
    const units = manager.query(["team", "hp"]);
    for (const unit of units) {
        const unit_is_a_base = not(is_missing(unit, "components.controllable"));
        if (unit_is_a_base) {
            continue;
        }
        const unit_team_id = get_property(unit, "components.team.id");
        const unit_is_on_team = is(unit_team_id, "equal_to", team_id);
        if (not(unit_is_on_team)) {
            continue;
        }
        const extra_amount = extras_held(unit, [resource_id]);
        held_amount = held_amount + extra_amount;
    }
    return held_amount;
}
