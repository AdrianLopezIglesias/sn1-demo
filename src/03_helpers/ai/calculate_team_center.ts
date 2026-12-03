import { type entity_manager_definition } from "../../02_engine/entity_manager";
import { get_entity_center } from "../math/geometry";
import { type team_id_type } from "../../01_types/components/team_component";

export function calculate_team_center(manager: entity_manager_definition, team_id: team_id_type) {
    const bases = manager.query(["location", "controllable"]);
    const units = manager.query(["location", "team"]);

    let total_x = 0;
    let total_y = 0;
    let count = 0;

    for (const base of bases) {
        if (base.components.controllable!.owner === team_id) {
            const center = get_entity_center(base);
            total_x += center.x;
            total_y += center.y;
            count++;
        }
    }

    for (const unit of units) {
        if (unit.components.team!.id === team_id) {
            const center = get_entity_center(unit);
            total_x += center.x;
            total_y += center.y;
            count++;
        }
    }

    if (count === 0) return null;
    return { x: total_x / count, y: total_y / count };
}

export function calculate_team_center_controllables(manager: entity_manager_definition, team_id: team_id_type) {
    const bases = manager.query(["location", "controllable"]);
    let total_x = 0;
    let total_y = 0;
    let count = 0;

    for (const base of bases) {
        if (base.components.controllable!.owner === team_id) {
            const center = get_entity_center(base);
            total_x += center.x;
            total_y += center.y;
            count++;
        }
    }

    if (count === 0) return null;
    return { x: total_x / count, y: total_y / count };
}
