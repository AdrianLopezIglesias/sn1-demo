import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { thousand_point_range_definition } from "../03_helpers/ranges/thousand_point_range";

export class controllable_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const bases = manager.query(["location", "controllable"]);
        const units = manager.query(["location", "team"]);

        for (const base of bases) {
            const ctrl = base.components.controllable!;
            const base_center = get_entity_center(base);

            let owner_count = 0;
            const enemy_teams = new Map<any, number>();

            for (const unit of units) {
                const team = unit.components.team!;
                const unit_center = get_entity_center(unit);

                const dx = unit_center.x - base_center.x;
                const dy = unit_center.y - base_center.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist <= ctrl.conversion_range) {
                    if (team.id === ctrl.owner) {
                        owner_count++;
                    } else {
                        const count = enemy_teams.get(team.id) || 0;
                        enemy_teams.set(team.id, count + 1);
                    }
                }
            }

            if (owner_count > 0 || enemy_teams.size === 0) {
                ctrl.conversion = null;
                continue;
            }

            if (enemy_teams.size > 1) {
                ctrl.conversion = null;
                continue;
            }

            const [capturingTeam, captureCount] = Array.from(enemy_teams.entries())[0];

            if (!ctrl.conversion || ctrl.conversion.to_team !== capturingTeam) {
                ctrl.conversion = { to_team: capturingTeam, progress: new thousand_point_range_definition(0) };
            }

            ctrl.conversion.progress.set(ctrl.conversion.progress.value + captureCount * 3);

            if (ctrl.conversion.progress.value >= 1000) {
                if (ctrl.owner !== null) {
                    ctrl.owner = null;
                } else {
                    ctrl.owner = ctrl.conversion.to_team;
                }
                ctrl.conversion = null;
            }
        }
    }
}
