import { type entity_manager_definition } from "../../02_engine/entity_manager";
import { type entity_type } from "../../01_types/entity";
import { get_entity_center } from "../math/geometry";
import { decay_function } from "../math/decay_function";

export function get_best_target(manager: entity_manager_definition, attacker: entity_type, enemies: Set<number>): number | null {
    let best_target_id: number | null = null;
    let highest_score = -Infinity;

    const attacker_center = get_entity_center(attacker);

    for (const enemy_id of enemies) {
        const enemy = manager.query(["location", "hp", "team"]).find((e) => e.id === enemy_id);
        if (!enemy) continue;

        let score = 50;
        const target_center = get_entity_center(enemy);
        const dx = target_center.x - attacker_center.x;
        const dy = target_center.y - attacker_center.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        score += decay_function(dist, 0, 40, 500);

        const hp = enemy.components.hp!;
        score += decay_function(hp.current, 0, 50, 100);

        const unit_id = enemy.components.team?.unit_id;
        if (unit_id === "healer") {
            score += 10;
        } else if (unit_id === "basic") {
            score += 3;
        }

        if (score > highest_score) {
            highest_score = score;
            best_target_id = enemy_id;
        }
    }

    return best_target_id;
}
