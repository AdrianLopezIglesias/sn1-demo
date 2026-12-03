import { type system_type } from "../02_engine/tick_engine";
import { entity_manager_definition } from "../02_engine/entity_manager";
import { rng_definition } from "../02_engine/rng";
import { get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class draw_character_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, rng: rng_definition): void {
        const players = manager.query(["player"]);
        const color_map = new Map<string, string>();

        for (const p of players) {
            const state = p.components.player!;
            color_map.set(state.team_id, state.color);
        }

        const characters = manager.query(["team", "location", "collision"]);

        for (const char of characters) {
            const team = char.components.team!;
            const col = char.components.collision!;
            const color = color_map.get(team.id) || "#FFFFFF";

            const center = get_entity_center(char);

            this.ctx.beginPath();

            if (col.shape === "circle") {
                this.ctx.arc(center.x, center.y, col.radius, 0, Math.PI * 2);
            } else if (col.shape === "rectangle") {
                this.ctx.rect(center.x - col.width / 2, center.y - col.height / 2, col.width, col.height);
            }

            this.ctx.fillStyle = color;
            this.ctx.fill();

            this.ctx.strokeStyle = sim_config.attention.enabled ? "rgba(20, 16, 12, 0.75)" : "#000000";
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            if (team.unit_id) {
                this.ctx.fillStyle = "#000000";
                this.ctx.font = "bold 8px Arial";
                this.ctx.textAlign = "center";
                this.ctx.textBaseline = "middle";

                const initial = team.unit_id.charAt(0).toUpperCase();
                this.ctx.fillText(initial, center.x, center.y);
            }
        }
    }
}
