import { sim_config } from "../../../sim_config";
import type { entity_manager_definition } from "../../02_engine/entity_manager";

export class isovist_generator_definition {
    public cols: number = 0;
    public rows: number = 0;
    public cell_size: number = 20;

    public grid: boolean[][] = [];
    public visibility_field: number[][] = [];
    public zone_map: number[][] = [];
    public zones: { id: number; category: number; color: string }[] = [];

    generate(manager: entity_manager_definition) {
        this.cell_size = sim_config.isovist.cell_size;
        this.cols = Math.ceil(sim_config.map_width / this.cell_size);
        this.rows = Math.ceil(sim_config.map_height / this.cell_size);

        this.voxelize(manager);
        this.calculate_visibility();
        this.group_zones();
    }

    public calculate_group(rays_quantity: number): number {
        if (rays_quantity <= sim_config.isovist.threshold_1) return 1;
        if (rays_quantity <= sim_config.isovist.threshold_2) return 2;
        if (rays_quantity <= sim_config.isovist.threshold_3) return 3;
        return 4;
    }

    private voxelize(manager: entity_manager_definition) {
        this.cols = Math.max(1, this.cols);
        this.rows = Math.max(1, this.rows);

        const floors = manager.query(["location", "terrain", "size"]).filter((e) => e.components.terrain!.is_walkable);

        if (floors.length > 0) {
            this.grid = Array.from({ length: this.cols }, () => Array(this.rows).fill(true));
            for (const floor of floors) {
                const loc = floor.components.location!;
                const size = floor.components.size!;
                this.mark_rect(loc.x.value, loc.y.value, size.width, size.height, false);
            }
        } else {
            this.grid = Array.from({ length: this.cols }, () => Array(this.rows).fill(false));
        }

        this.stamp_static_blockers(manager);
    }

    private stamp_static_blockers(manager: entity_manager_definition) {
        const obstacles = manager.query(["location", "collision"]).filter((e) => e.components.collision?.is_static);

        for (const obs of obstacles) {
            const loc = obs.components.location!;
            const col = obs.components.collision!;

            if (col.shape === "rectangle") {
                this.mark_rect(loc.x.value, loc.y.value, col.width, col.height, true);
            }
        }
    }

    private mark_rect(x: number, y: number, w: number, h: number, blocked: boolean) {
        const min_col = Math.max(0, Math.floor(x / this.cell_size));
        const max_col = Math.min(this.cols - 1, Math.floor((x + w - 0.01) / this.cell_size));
        const min_row = Math.max(0, Math.floor(y / this.cell_size));
        const max_row = Math.min(this.rows - 1, Math.floor((y + h - 0.01) / this.cell_size));

        for (let c = min_col; c <= max_col; c++) {
            for (let r = min_row; r <= max_row; r++) {
                this.grid[c][r] = blocked;
            }
        }
    }

    private calculate_visibility() {
        this.visibility_field = Array(this.cols)
            .fill(0)
            .map(() => Array(this.rows).fill(0));

        const ray_count = sim_config.isovist.ray_count;
        const angle_step = (Math.PI * 2) / ray_count;

        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                if (this.grid[x][y]) continue;

                let total_score = 0;
                for (let i = 0; i < ray_count; i++) {
                    const angle = i * angle_step;
                    const dx = Math.cos(angle);
                    const dy = Math.sin(angle);
                    total_score += this.cast_ray(x, y, dx, dy);
                }
                this.visibility_field[x][y] = total_score;
            }
        }
    }

    private cast_ray(start_x: number, start_y: number, dx: number, dy: number): number {
        let distance = 0;
        let cx = start_x;
        let cy = start_y;

        while (true) {
            cx += dx;
            cy += dy;

            const grid_x = Math.round(cx);
            const grid_y = Math.round(cy);

            if (grid_x < 0 || grid_x >= this.cols || grid_y < 0 || grid_y >= this.rows) break;
            if (this.grid[grid_x][grid_y]) break;

            distance++;
        }
        return distance;
    }

    private group_zones() {
        this.zone_map = Array(this.cols)
            .fill(0)
            .map(() => Array(this.rows).fill(0));
        let next_zone_id = 1;

        const category_map = Array(this.cols)
            .fill(0)
            .map(() => Array(this.rows).fill(0));
        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                if (!this.grid[x][y]) {
                    category_map[x][y] = this.calculate_group(this.visibility_field[x][y]);
                }
            }
        }

        const category_colors: Record<number, string> = {
            1: "rgba(0, 0, 255, 0.4)",
            2: "rgba(0, 255, 0, 0.4)",
            3: "rgba(255, 255, 0, 0.4)",
            4: "rgba(255, 0, 0, 0.4)",
        };

        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                if (this.grid[x][y]) continue;
                if (this.zone_map[x][y] !== 0) continue;

                const category = category_map[x][y];
                this.flood_fill_zone(x, y, category, category_map, next_zone_id);

                this.zones.push({
                    id: next_zone_id,
                    category,
                    color: category_colors[category] || "rgba(255, 255, 255, 0.4)",
                });

                next_zone_id++;
            }
        }
    }

    private flood_fill_zone(start_x: number, start_y: number, category: number, category_map: number[][], zone_id: number) {
        const queue = [{ x: start_x, y: start_y }];
        this.zone_map[start_x][start_y] = zone_id;

        let head = 0;
        while (head < queue.length) {
            const current = queue[head++];

            const neighbors = [
                { x: current.x - 1, y: current.y },
                { x: current.x + 1, y: current.y },
                { x: current.x, y: current.y - 1 },
                { x: current.x, y: current.y + 1 },
            ];

            for (const n of neighbors) {
                if (n.x < 0 || n.x >= this.cols || n.y < 0 || n.y >= this.rows) continue;
                if (this.grid[n.x][n.y]) continue;
                if (this.zone_map[n.x][n.y] !== 0) continue;

                if (category_map[n.x][n.y] === category) {
                    this.zone_map[n.x][n.y] = zone_id;
                    queue.push({ x: n.x, y: n.y });
                }
            }
        }
    }
}
