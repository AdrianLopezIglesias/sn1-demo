import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";
import { make_processor_canvas } from "./processor_canvas";

export class draw_nav_mesh_system_definition implements system_type {
    private cached_canvas: HTMLCanvasElement | null = null;
    private needs_redraw: boolean = true;
    private cached_generator: nav_mesh_generator_definition | null = null;

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.debug_navmesh) return;

        const meshes = manager.query(["nav_mesh"]);
        if (meshes.length === 0) return;
        const generator = meshes[0].components.nav_mesh!.generator;
        if (generator.region_map.length === 0) return;

        if (this.cached_generator !== generator) {
            this.cached_generator = generator;
            this.needs_redraw = true;
        }

        if (this.needs_redraw) {
            this.cache_mesh(generator);
            this.needs_redraw = false;
        }

        if (this.cached_canvas) {
            this.ctx.drawImage(this.cached_canvas, 0, 0);
        }
    }

    private cache_mesh(generator: nav_mesh_generator_definition): void {
        const { canvas, ctx: off_ctx } = make_processor_canvas(sim_config.map_width, sim_config.map_height);
        this.cached_canvas = canvas;
        if (!off_ctx) return;

        const size = generator.cell_size;

        off_ctx.strokeStyle = "rgba(150, 150, 150, 0.8)";
        off_ctx.lineWidth = 2;
        off_ctx.setLineDash([4, 4]);
        off_ctx.beginPath();

        for (let x = 0; x < generator.cols; x++) {
            for (let y = 0; y < generator.rows; y++) {
                const current_region = generator.region_map[x][y];

                if (x < generator.cols - 1) {
                    const right_region = generator.region_map[x + 1][y];
                    if (current_region !== right_region && (current_region > 0 || right_region > 0)) {
                        off_ctx.moveTo((x + 1) * size, y * size);
                        off_ctx.lineTo((x + 1) * size, (y + 1) * size);
                    }
                }

                if (y < generator.rows - 1) {
                    const bottom_region = generator.region_map[x][y + 1];
                    if (current_region !== bottom_region && (current_region > 0 || bottom_region > 0)) {
                        off_ctx.moveTo(x * size, (y + 1) * size);
                        off_ctx.lineTo((x + 1) * size, (y + 1) * size);
                    }
                }

                const dist = generator.distance_field[x][y];
                if (dist >= 3 && !generator.grid[x][y]) {
                    off_ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
                    off_ctx.font = "10px Arial";
                    off_ctx.textAlign = "center";
                    off_ctx.textBaseline = "middle";
                    off_ctx.fillText(dist.toString(), x * size + size / 2, y * size + size / 2);
                }
            }
        }

        off_ctx.stroke();
        off_ctx.setLineDash([]);
    }

    public invalidate_cache(): void {
        this.needs_redraw = true;
    }
}
