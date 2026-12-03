import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_hud_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const locals = manager.query(["player_selection"]);
        if (locals.length === 0) {
            return;
        }
        const selection = locals[0].components.player_selection;
        if (!selection) {
            return;
        }
        selection.hud_boxes = undefined;
    }

    private draw_control_bar(manager: entity_manager_definition, width: number, color_map: Map<string, string>) {
        const bases = manager.query(["controllable"]);
        const total_bases = bases.length;
        if (total_bases === 0) return;

        const control_counts = new Map<string | null, number>();
        for (const base of bases) {
            const owner = base.components.controllable!.owner;
            control_counts.set(owner, (control_counts.get(owner) || 0) + 1);
        }

        const bar_width = width * 0.6;
        const bar_height = 16;
        const start_x = (width - bar_width) / 2;
        const start_y = 10;

        let current_x = start_x;

        for (const [owner, count] of control_counts.entries()) {
            const section_width = (count / total_bases) * bar_width;
            this.ctx.fillStyle = owner ? color_map.get(owner) || "gray" : "gray";
            this.ctx.fillRect(current_x, start_y, section_width, bar_height);
            current_x += section_width;
        }

        this.ctx.strokeStyle = "white";
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(start_x, start_y, bar_width, bar_height);
    }

    private draw_unit_counts(manager: entity_manager_definition, players: any[], color_map: Map<string, string>) {
        const units = manager.query(["team", "hp"]);
        const unit_counts = new Map<string, number>();

        for (const unit of units) {
            const team_id = unit.components.team!.id;
            unit_counts.set(team_id, (unit_counts.get(team_id) || 0) + 1);
        }

        const box_x = 60;
        const box_y = 60;
        const line_height = 24;
        const box_height = players.length * line_height + 20;

        this.ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        this.ctx.fillRect(box_x, box_y, 160, box_height);

        this.ctx.font = "16px Arial";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";

        let text_y = box_y + 10;
        for (const p of players) {
            const team_id = p.components.player!.team_id;
            const count = unit_counts.get(team_id) || 0;
            this.ctx.fillStyle = color_map.get(team_id) || "white";
            this.ctx.fillText(`Team ${team_id}: ${count} Units`, box_x + 10, text_y);
            text_y += line_height;
        }
    }

    private draw_selection_info(manager: entity_manager_definition, width: number, height: number) {
        const locals = manager.query(["player_selection"]);
        if (locals.length === 0) return;

        const selection = locals[0].components.player_selection!;
        if (selection.selected_entities.length === 0) {
            selection.hud_panel_rect = undefined;
            selection.hud_boxes = undefined;
            return;
        }

        const selected_count = selection.selected_entities.length;

        const box_size = 30;
        const margin = 5;
        const cols = 10;
        const rows = Math.ceil(selected_count / cols);

        const panel_w = cols * (box_size + margin) + margin * 3;
        const panel_h = 40 + rows * (box_size + margin) + margin;
        const panel_x = width - panel_w - 10;
        const panel_y = height - panel_h - 10;

        selection.hud_panel_rect = { x: panel_x, y: panel_y, w: panel_w, h: panel_h };
        selection.hud_boxes = [];

        // Background
        this.ctx.fillStyle = "rgba(10, 10, 20, 0.85)";
        this.ctx.fillRect(panel_x, panel_y, panel_w, panel_h);

        // Border
        this.ctx.strokeStyle = "rgba(170, 59, 255, 0.5)";
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(panel_x, panel_y, panel_w, panel_h);

        // Group Selection Title
        this.ctx.fillStyle = "white";
        this.ctx.font = "bold 14px Arial";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.fillText(`Selected Units: ${selected_count}`, panel_x + 10, panel_y + 10);

        let current_x = panel_x + margin * 2;
        let current_y = panel_y + 35;
        let col_idx = 0;

        for (const id of selection.selected_entities) {
            const unit = manager.query(["hp", "team"]).find((e) => e.id === id);
            if (!unit) continue;

            const team = unit.components.team!;
            const hp = unit.components.hp!;

            selection.hud_boxes.push({ id, rect: { x: current_x, y: current_y, w: box_size, h: box_size } });

            // box_type Background
            this.ctx.fillStyle = "#333";
            this.ctx.fillRect(current_x, current_y, box_size, box_size);
            this.ctx.strokeStyle = "#777";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(current_x, current_y, box_size, box_size);

            // Initial Avatar
            this.ctx.fillStyle = "white";
            this.ctx.font = "bold 12px Arial";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            const initial = team.unit_id ? team.unit_id.charAt(0).toUpperCase() : "?";
            this.ctx.fillText(initial, current_x + box_size / 2, current_y + box_size / 2 - 3);

            // Health bar
            const hp_ratio = Math.max(0, hp.current / hp.max);
            const bar_h = 4;
            const bar_y = current_y + box_size - bar_h - 2;
            this.ctx.fillStyle = "red";
            this.ctx.fillRect(current_x + 2, bar_y, box_size - 4, bar_h);
            this.ctx.fillStyle = "#00FF00";
            this.ctx.fillRect(current_x + 2, bar_y, (box_size - 4) * hp_ratio, bar_h);

            col_idx++;
            current_x += box_size + margin;
            if (col_idx >= cols) {
                col_idx = 0;
                current_x = panel_x + margin * 2;
                current_y += box_size + margin;
            }
        }
    }
}
