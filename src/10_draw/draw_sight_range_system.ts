import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class draw_sight_range_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.draw_sight_range) return;

        const players = manager.query(["player"]);
        const color_map = new Map<string, string>();

        for (const p of players) {
            const state = p.components.player!;
            color_map.set(state.team_id, state.color);
        }

        const units = manager.query(["team", "location", "sight", "collision"]);

        for (const unit of units) {
            const team = unit.components.team!;
            const sight = unit.components.sight!;
            const color = color_map.get(team.id) || "#FFFFFF";

            const center = get_entity_center(unit);

            this.ctx.beginPath();
            this.ctx.arc(center.x, center.y, sight.range, 0, Math.PI * 2);
            this.ctx.strokeStyle = color;
            this.ctx.globalAlpha = 0.5;
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();

            this.ctx.setLineDash([]);
            this.ctx.globalAlpha = 1.0;
        }
    }
}
