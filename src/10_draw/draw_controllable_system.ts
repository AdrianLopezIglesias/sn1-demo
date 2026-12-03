import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";
import type { rts2_socket_kind_type } from "../01_types/rts2/rts2_socket";

const kind_ring: Record<rts2_socket_kind_type, string> = {
    base: "#d4c4b0",
    vault: "#e6c21a",
    spawner: "#7ec8e3",
    choke: "#e05050",
};

export class draw_controllable_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const players = manager.query(["player"]);
        const color_map = new Map<string, string>();

        for (const p of players) {
            const state = p.components.player!;
            color_map.set(state.team_id, state.color);
        }

        const bases = manager.query(["location", "controllable"]);

        for (const base of bases) {
            const ctrl = base.components.controllable!;
            const center = get_entity_center(base);

            const base_color = ctrl.owner ? color_map.get(ctrl.owner) || "gray" : "gray";
            const socket = base.components.rts2_socket;
            const kind = socket?.kind;
            const ring = kind === "spawner" && socket?.specialty ? board_game_mana_hex[socket.specialty] : kind ? kind_ring[kind] : base_color;

            this.ctx.beginPath();
            this.ctx.arc(center.x, center.y, ctrl.conversion_range, 0, Math.PI * 2);

            this.ctx.fillStyle = base_color;
            this.ctx.globalAlpha = kind === "choke" ? 0.45 : 0.3;
            this.ctx.fill();

            this.ctx.strokeStyle = ring;
            this.ctx.globalAlpha = 0.95;
            this.ctx.lineWidth = kind === "choke" ? 6 : kind ? 4 : 2;
            this.ctx.stroke();

            if (ctrl.conversion) {
                const convert_color = color_map.get(ctrl.conversion.to_team) || "white";
                const progress_ratio = ctrl.conversion.progress.value / 1000;
                const progress_angle = Math.PI * 2 * progress_ratio;

                this.ctx.beginPath();
                this.ctx.arc(center.x, center.y, ctrl.conversion_range, -Math.PI / 2, -Math.PI / 2 + progress_angle);
                this.ctx.strokeStyle = convert_color;
                this.ctx.globalAlpha = 0.8;
                this.ctx.lineWidth = 4;
                this.ctx.stroke();
            }

            if (kind) {
                const label = kind === "spawner" && socket?.specialty ? `SPAWNER ${socket.specialty}` : kind.toUpperCase();
                this.ctx.globalAlpha = 1;
                this.ctx.font = "700 14px sans-serif";
                this.ctx.textAlign = "center";
                this.ctx.textBaseline = "middle";
                this.ctx.lineWidth = 4;
                this.ctx.strokeStyle = "#1a1410";
                this.ctx.strokeText(label, center.x, center.y);
                this.ctx.fillStyle = ring;
                this.ctx.fillText(label, center.x, center.y);
            }

            this.ctx.globalAlpha = 1.0;
        }
    }
}
