import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";

export class draw_danger_heatmap_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.debug_danger_heatmap) return;

        const nav_mesh_entities = manager.query(["nav_mesh"]);
        if (nav_mesh_entities.length === 0) return;

        const nav_mesh = nav_mesh_entities[0].components.nav_mesh!.generator;

        const players = manager.query(["player", "team_zone_memory"]);
        const p1 = players.find((p) => p.components.player!.team_id === "p1");

        if (!p1) return;

        const memory = p1.components.team_zone_memory!.zones;
        const size = nav_mesh.cell_size;

        this.ctx.globalAlpha = 0.5;

        for (let x = 0; x < nav_mesh.cols; x++) {
            for (let y = 0; y < nav_mesh.rows; y++) {
                const region_id = nav_mesh.region_map[x][y];
                if (region_id === 0) continue;

                const zone_data = memory.get(region_id);
                const enemies = zone_data ? zone_data.enemy_count : 0;

                if (enemies === 0) continue;

                if (enemies < 3) {
                    this.ctx.fillStyle = "yellow";
                } else if (enemies < 7) {
                    this.ctx.fillStyle = "orange";
                } else {
                    this.ctx.fillStyle = "red";
                }

                this.ctx.fillRect(x * size, y * size, size, size);
            }
        }

        this.ctx.globalAlpha = 1.0;
    }
}
