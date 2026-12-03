import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { is_entity_view_displaying } from "../03_helpers/view/view_helpers";

export class draw_button_system_definition implements system_type {
    private image_cache = new Map<string, HTMLImageElement>();

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const buttons = manager.query(["location", "size", "button"]);

        for (const btn of buttons) {
            if (!is_entity_view_displaying(manager, btn)) continue;

            const loc = btn.components.location!;
            const size = btn.components.size!;
            const state = btn.components.button!;

            const bg = state.background;
            const is_url = bg && (bg.startsWith("http") || bg.startsWith("data:image"));

            if (is_url) {
                if (!this.image_cache.has(bg)) {
                    const img = new Image();
                    img.crossOrigin = "anonymous";
                    img.src = bg;
                    this.image_cache.set(bg, img);
                }

                const img = this.image_cache.get(bg)!;
                if (img.complete && img.naturalWidth !== 0) {
                    const scale = size.width / img.naturalWidth;
                    const source_height = size.height / scale;
                    const safe_height = Math.min(source_height, img.naturalHeight);
                    const dest_height = safe_height * scale;

                    this.ctx.drawImage(img, 0, 0, img.naturalWidth, safe_height, loc.x.value, loc.y.value, size.width, dest_height);
                } else {
                    this.ctx.fillStyle = "white";
                    this.ctx.fillRect(loc.x.value, loc.y.value, size.width, size.height);
                }
            } else {
                if (state.state === "active") {
                    this.ctx.fillStyle = "gray";
                } else if (state.state === "disabled") {
                    this.ctx.fillStyle = "darkgray";
                } else {
                    this.ctx.fillStyle = bg || "white";
                }
                this.ctx.fillRect(loc.x.value, loc.y.value, size.width, size.height);
            }

            // Draw the black border for all buttons
            this.ctx.strokeStyle = "black";
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(loc.x.value, loc.y.value, size.width, size.height);

            if (state.text) {
                this.ctx.fillStyle = "black";
                this.ctx.font = "16px Arial";
                this.ctx.textAlign = "center";
                this.ctx.textBaseline = "middle";
                const center_x = loc.x.value + size.width / 2;
                const center_y = loc.y.value + size.height / 2;
                this.ctx.fillText(state.text, center_x, center_y);
            }
        }
    }
}
