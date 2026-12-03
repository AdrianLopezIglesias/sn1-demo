import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";

export class draw_isovist_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.debug_isovist) return;

        const isovists = manager.query(["isovist"]);
        if (isovists.length === 0) return;
        const generator = isovists[0].components.isovist!.generator;
        if (generator.zone_map.length === 0) return;

        const size = generator.cell_size;

        for (let x = 0; x < generator.cols; x++) {
            for (let y = 0; y < generator.rows; y++) {
                const zone_id = generator.zone_map[x][y];

                if (zone_id > 0) {
                    const zone = generator.zones.find((z) => z.id === zone_id);
                    if (zone) {
                        this.ctx.fillStyle = zone.color;
                        this.ctx.fillRect(x * size, y * size, size, size);
                    }
                }
            }
        }
    }
}
