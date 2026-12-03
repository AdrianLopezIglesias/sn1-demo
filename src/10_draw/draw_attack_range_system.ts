import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class draw_attack_range_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.draw_attack_range) return;

        const players = manager.query(["player"]);
        const color_map = new Map<string, string>();

        for (const p of players) {
            const state = p.components.player!;
            color_map.set(state.team_id, state.color);
        }

        const locals = manager.query(["player_selection", "keyboard_input"]);
        const selected_ids = locals.length > 0 ? locals[0].components.player_selection!.selected_entities : [];

        const units = manager.query(["team", "location", "attack", "collision"]);

        for (const unit of units) {
            const attack = unit.components.attack!;
            const team = unit.components.team!;

            const is_selected = selected_ids.includes(unit.id);
            const color = is_selected ? "yellow" : color_map.get(team.id) || "#FFFFFF";

            const center = get_entity_center(unit);

            this.ctx.beginPath();
            this.ctx.arc(center.x, center.y, attack.range, 0, Math.PI * 2);

            this.ctx.globalAlpha = is_selected ? 0.3 : 0.1;
            this.ctx.fillStyle = color;
            this.ctx.fill();

            this.ctx.globalAlpha = is_selected ? 0.8 : 0.5;
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = is_selected ? 2 : 1;
            this.ctx.stroke();

            this.ctx.globalAlpha = 1.0;
        }
    }
}
