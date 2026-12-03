import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_cursor_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const inputs = manager.query(["keyboard_input", "player_selection"]);
        if (inputs.length === 0) return;

        const input = inputs[0].components.keyboard_input!;
        const selection = inputs[0].components.player_selection!;
        // A locked cursor is hidden: the mouse turns the hero's head, and the crosshair shows where she looks.
        if (input.pointer_locked) return;

        const mx = input.mouse.x;
        const my = input.mouse.y;

        this.ctx.save();
        this.ctx.translate(mx, my);

        if (!selection.active_mode) {
            this.ctx.fillStyle = "white";
            this.ctx.strokeStyle = "white";
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(0, 0);
            this.ctx.lineTo(12, 12);
            this.ctx.lineTo(0, 16);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.stroke();
            this.ctx.restore();
            return;
        }

        const is_valid = selection.valid_hover;
        const color = is_valid ? "#00FF00" : "#AAAAAA";

        this.ctx.strokeStyle = "white";
        this.ctx.lineWidth = 2;
        this.ctx.fillStyle = color;

        this.ctx.beginPath();

        if (selection.active_mode === "attack") {
            this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
            this.ctx.moveTo(-12, 0);
            this.ctx.lineTo(12, 0);
            this.ctx.moveTo(0, -12);
            this.ctx.lineTo(0, 12);
            this.ctx.stroke();
            if (is_valid) {
                this.ctx.fillStyle = "red";
                this.ctx.fill();
            }
        } else if (selection.active_mode === "heal") {
            this.ctx.fillRect(-8, -3, 16, 6);
            this.ctx.fillRect(-3, -8, 6, 16);
            this.ctx.strokeRect(-8, -3, 16, 6);
            this.ctx.strokeRect(-3, -8, 6, 16);
        } else if (selection.active_mode === "follow") {
            this.ctx.arc(0, 0, 6, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
            this.ctx.moveTo(6, 0);
            this.ctx.lineTo(14, 0);
            this.ctx.stroke();
        } else if (selection.active_mode === "go") {
            this.ctx.moveTo(0, 0);
            this.ctx.lineTo(10, 10);
            this.ctx.lineTo(-4, 12);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.stroke();
        }

        this.ctx.restore();
    }
}
