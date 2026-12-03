import { sim_config } from "../../../sim_config";
import type { entity_manager_definition } from "../../02_engine/entity_manager";

/**
 * Grid navmesh for dungeon / open maps.
 *
 * `blocked[c][r] === true`  → solid (rock)
 * `blocked_inflated`         → solid expanded by agent clearance (used by A* / LOS)
 *
 * Built from walkable terrain floors when present; otherwise inverted static colliders.
 */
export class nav_mesh_generator_definition {
    public cols = 0;
    public rows = 0;
    public cell_size = 20;

    /** Raw solids (walls) */
    public blocked: boolean[][] = [];
    /** Solids + clearance inflation for unit radius */
    public blocked_inflated: boolean[][] = [];
    /** Distance (in cells) to nearest solid — useful for steering preference */
    public distance_field: number[][] = [];
    public region_map: number[][] = [];
    public region_graph: Map<number, Set<number>> = new Map();
    public regions: { id: number; color: string }[] = [];

    /** Legacy alias used by older draw code */
    public get grid() {
        return this.blocked;
    }

    generate(manager: entity_manager_definition) {
        this.cell_size = sim_config.navmesh_cell_size;
        this.cols = Math.max(1, Math.ceil(sim_config.map_width / this.cell_size));
        this.rows = Math.max(1, Math.ceil(sim_config.map_height / this.cell_size));

        this.voxelize(manager);
        this.inflate_blocked(this.clearance_cells());
        this.build_distance_field();
        this.build_watershed_regions();
        this.build_region_graph();
    }

    /** How many cells to erode walkable for typical unit radius (~5–12px). */
    private clearance_cells(): number {
        // With 16–20px cells and unit radius ~5–8, 0–1 is enough.
        // 1 keeps bodies off walls without sealing ~50px corridors.
        return sim_config.attention?.enabled ? 1 : 1;
    }

    private voxelize(manager: entity_manager_definition) {
        // Default: everything solid, then carve walkable floors.
        this.blocked = Array.from({ length: this.cols }, () => Array(this.rows).fill(true));

        const floors = manager.query(["location", "terrain", "size"]).filter((e) => e.components.terrain!.is_walkable);

        if (floors.length > 0) {
            for (const floor of floors) {
                const loc = floor.components.location!;
                const size = floor.components.size!;
                this.mark_rect_walkable(loc.x.value, loc.y.value, size.width, size.height);
            }
            // Still stamp explicit static blockers that sit on floors (pillars, plinths)
            this.stamp_static_blockers(manager, /* only_on_walkable */ true);
        } else {
            // Open-world fallback: start open, stamp static colliders
            this.blocked = Array.from({ length: this.cols }, () => Array(this.rows).fill(false));
            this.stamp_static_blockers(manager, false);
        }
    }

    private stamp_static_blockers(manager: entity_manager_definition, only_on_walkable: boolean) {
        const obstacles = manager.query(["location", "collision"]).filter((e) => e.components.collision?.is_static);

        for (const obs of obstacles) {
            // Skip pure rock wall batches if they have terrain non-walkable and huge —
            // pillars/plinths usually have size + collision.
            const col = obs.components.collision!;
            const loc = obs.components.location!;
            const terrain = obs.components.terrain;

            // Dungeon rock fill: non-walkable terrain with collision — already represented
            // by the inverse floor mask; skip to avoid double-block / corridor seal.
            if (
                only_on_walkable &&
                terrain &&
                !terrain.is_walkable &&
                col.shape === "rectangle" &&
                (col.width > this.cell_size * 2 || col.height > this.cell_size * 2)
            ) {
                continue;
            }

            if (col.shape === "rectangle") {
                this.mark_rect_blocked(loc.x.value, loc.y.value, col.width, col.height);
            } else if (col.shape === "circle") {
                const r = col.radius;
                this.mark_rect_blocked(loc.x.value, loc.y.value, r * 2, r * 2);
            }
        }
    }

    private mark_rect_walkable(x: number, y: number, w: number, h: number) {
        const c0 = Math.max(0, Math.floor(x / this.cell_size));
        const r0 = Math.max(0, Math.floor(y / this.cell_size));
        const c1 = Math.min(this.cols - 1, Math.floor((x + w - 0.01) / this.cell_size));
        const r1 = Math.min(this.rows - 1, Math.floor((y + h - 0.01) / this.cell_size));
        for (let c = c0; c <= c1; c++) {
            for (let r = r0; r <= r1; r++) {
                this.blocked[c][r] = false;
            }
        }
    }

    private mark_rect_blocked(x: number, y: number, w: number, h: number) {
        const c0 = Math.max(0, Math.floor(x / this.cell_size));
        const r0 = Math.max(0, Math.floor(y / this.cell_size));
        const c1 = Math.min(this.cols - 1, Math.floor((x + w - 0.01) / this.cell_size));
        const r1 = Math.min(this.rows - 1, Math.floor((y + h - 0.01) / this.cell_size));
        for (let c = c0; c <= c1; c++) {
            for (let r = r0; r <= r1; r++) {
                this.blocked[c][r] = true;
            }
        }
    }

    private inflate_blocked(radius_cells: number) {
        this.blocked_inflated = this.blocked.map((col) => col.slice());
        if (radius_cells <= 0) return;

        const extras: { c: number; r: number }[] = [];
        for (let c = 0; c < this.cols; c++) {
            for (let r = 0; r < this.rows; r++) {
                if (!this.blocked[c][r]) continue;
                for (let dc = -radius_cells; dc <= radius_cells; dc++) {
                    for (let dr = -radius_cells; dr <= radius_cells; dr++) {
                        if (dc === 0 && dr === 0) continue;
                        // circular-ish inflate
                        if (dc * dc + dr * dr > radius_cells * radius_cells + 0.5) continue;
                        const nc = c + dc;
                        const nr = r + dr;
                        if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue;
                        if (!this.blocked_inflated[nc][nr]) extras.push({ c: nc, r: nr });
                    }
                }
            }
        }
        for (const e of extras) this.blocked_inflated[e.c][e.r] = true;
    }

    private build_distance_field() {
        this.distance_field = Array.from({ length: this.cols }, () => Array(this.rows).fill(0));

        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                this.distance_field[x][y] = this.blocked[x][y] ? 0 : 9999;
            }
        }

        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                if (this.distance_field[x][y] === 0) continue;
                if (x > 0) this.distance_field[x][y] = Math.min(this.distance_field[x][y], this.distance_field[x - 1][y] + 1);
                if (y > 0) this.distance_field[x][y] = Math.min(this.distance_field[x][y], this.distance_field[x][y - 1] + 1);
            }
        }
        for (let x = this.cols - 1; x >= 0; x--) {
            for (let y = this.rows - 1; y >= 0; y--) {
                if (this.distance_field[x][y] === 0) continue;
                if (x < this.cols - 1) this.distance_field[x][y] = Math.min(this.distance_field[x][y], this.distance_field[x + 1][y] + 1);
                if (y < this.rows - 1) this.distance_field[x][y] = Math.min(this.distance_field[x][y], this.distance_field[x][y + 1] + 1);
            }
        }
    }

    world_to_cell(x: number, y: number): { c: number; r: number } {
        return {
            c: Math.floor(x / this.cell_size),
            r: Math.floor(y / this.cell_size),
        };
    }

    cell_center(c: number, r: number): { x: number; y: number } {
        return {
            x: c * this.cell_size + this.cell_size / 2,
            y: r * this.cell_size + this.cell_size / 2,
        };
    }

    in_bounds(c: number, r: number): boolean {
        return c >= 0 && r >= 0 && c < this.cols && r < this.rows;
    }

    /** Pathfinding / LOS solid test (includes clearance). */
    is_blocked_cell(c: number, r: number, use_inflated = true): boolean {
        if (!this.in_bounds(c, r)) return true;
        return use_inflated ? this.blocked_inflated[c][r] : this.blocked[c][r];
    }

    is_blocked_world(x: number, y: number, use_inflated = true): boolean {
        const { c, r } = this.world_to_cell(x, y);
        return this.is_blocked_cell(c, r, use_inflated);
    }

    /**
     * Snap a world point to the nearest walkable cell center (BFS).
     * Returns original point if already walkable / search fails.
     */
    nearest_walkable(x: number, y: number, max_radius_cells = 24): { x: number; y: number } {
        let { c, r } = this.world_to_cell(x, y);
        c = Math.max(0, Math.min(this.cols - 1, c));
        r = Math.max(0, Math.min(this.rows - 1, r));

        if (!this.is_blocked_cell(c, r, true)) {
            return this.cell_center(c, r);
        }

        const visited = new Set<string>();
        const q: { c: number; r: number; d: number }[] = [{ c, r, d: 0 }];
        visited.add(`${c},${r}`);
        let head = 0;

        while (head < q.length) {
            const cur = q[head++];
            if (cur.d > max_radius_cells) break;
            const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
                [1, 1],
                [1, -1],
                [-1, 1],
                [-1, -1],
            ];
            for (const [dc, dr] of dirs) {
                const nc = cur.c + dc;
                const nr = cur.r + dr;
                const key = `${nc},${nr}`;
                if (visited.has(key) || !this.in_bounds(nc, nr)) continue;
                visited.add(key);
                if (!this.is_blocked_cell(nc, nr, true)) {
                    return this.cell_center(nc, nr);
                }
                q.push({ c: nc, r: nr, d: cur.d + 1 });
            }
        }

        return { x, y };
    }

    // --- region graph (debug / optional AI) ---

    private build_watershed_regions() {
        this.region_map = Array.from({ length: this.cols }, () => Array(this.rows).fill(0));
        this.regions = [];

        const peaks: { x: number; y: number; d: number }[] = [];
        for (let x = 1; x < this.cols - 1; x++) {
            for (let y = 1; y < this.rows - 1; y++) {
                if (this.blocked[x][y]) continue;
                const d = this.distance_field[x][y];
                if (d < sim_config.navmesh_min_depth) continue;
                const is_local_max =
                    d >= this.distance_field[x - 1][y] &&
                    d >= this.distance_field[x + 1][y] &&
                    d >= this.distance_field[x][y - 1] &&
                    d >= this.distance_field[x][y + 1];
                if (is_local_max) peaks.push({ x, y, d });
            }
        }
        peaks.sort((a, b) => b.d - a.d);

        const valid_seeds: typeof peaks = [];
        for (const p of peaks) {
            let too_close = false;
            for (const s of valid_seeds) {
                const dx = p.x - s.x;
                const dy = p.y - s.y;
                if (Math.sqrt(dx * dx + dy * dy) < s.d * sim_config.navmesh_merge_multiplier) {
                    too_close = true;
                    break;
                }
            }
            if (!too_close) valid_seeds.push(p);
        }

        const queue: { x: number; y: number; id: number }[] = [];
        let next_region_id = 1;
        for (const seed of valid_seeds) {
            const id = next_region_id++;
            this.region_map[seed.x][seed.y] = id;
            queue.push({ x: seed.x, y: seed.y, id });
            const hue = Math.floor(Math.random() * 360);
            this.regions.push({ id, color: `hsla(${hue}, 80%, 40%, 0.5)` });
        }

        let head = 0;
        while (head < queue.length) {
            const current = queue[head++];
            for (const n of [
                { x: current.x - 1, y: current.y },
                { x: current.x + 1, y: current.y },
                { x: current.x, y: current.y - 1 },
                { x: current.x, y: current.y + 1 },
            ]) {
                if (!this.in_bounds(n.x, n.y)) continue;
                if (this.blocked[n.x][n.y]) continue;
                if (this.region_map[n.x][n.y] !== 0) continue;
                this.region_map[n.x][n.y] = current.id;
                queue.push({ x: n.x, y: n.y, id: current.id });
            }
        }
    }

    private build_region_graph() {
        this.region_graph.clear();
        for (const r of this.regions) this.region_graph.set(r.id, new Set());

        for (let x = 0; x < this.cols - 1; x++) {
            for (let y = 0; y < this.rows - 1; y++) {
                const current = this.region_map[x][y];
                if (current === 0) continue;
                const right = this.region_map[x + 1][y];
                const down = this.region_map[x][y + 1];
                if (right > 0 && right !== current) {
                    this.region_graph.get(current)!.add(right);
                    this.region_graph.get(right)!.add(current);
                }
                if (down > 0 && down !== current) {
                    this.region_graph.get(current)!.add(down);
                    this.region_graph.get(down)!.add(current);
                }
            }
        }
    }
}
