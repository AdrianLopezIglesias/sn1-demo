import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { team_id_type } from "../../01_types/components/team_component";
import { sim_config } from "../../../sim_config";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { with_location } from "../../04_builders/with_location";
import { with_size } from "../../04_builders/with_size";
import { with_terrain } from "../../04_builders/with_terrain";
import { with_area_collision } from "../../04_builders/with_collision";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_spawner } from "../../04_builders/with_spawner";

type rect_type = { x: number; y: number; w: number; h: number };

function spawn_floor(manager: entity_manager_definition, r: rect_type) {
    pipe(manager.spawn(), with_location(r.x, r.y, 0), with_size(r.w, r.h), with_terrain(true, 1));
}

/** Visual rock only — pathing/collision use the navmesh walkable mask. */
function spawn_rock_visual(manager: entity_manager_definition, r: rect_type) {
    if (r.w < 2 || r.h < 2) return;
    pipe(manager.spawn(), with_location(r.x, r.y, 0), with_size(r.w, r.h), with_terrain(false, 999));
}

/** Small solid props (pillars) — real colliders + nav blockers. */
function spawn_pillar(manager: entity_manager_definition, r: rect_type) {
    if (r.w < 2 || r.h < 2) return;
    pipe(manager.spawn(), with_location(r.x, r.y, 0), with_size(r.w, r.h), with_terrain(false, 50), with_area_collision(r.w, r.h, true));
}

function spawn_base(
    manager: entity_manager_definition,
    x: number,
    y: number,
    owner: team_id_type | null,
    range: number,
    unit_id: string,
    interval_ticks: number,
) {
    // Visual plinth only — must not seal chamber centers for pathfinding
    pipe(
        manager.spawn(),
        with_location(x - 10, y - 10, 0),
        with_size(20, 20),
        with_terrain(true, 1), // walkable floor marker under node
    );
    pipe(manager.spawn(), with_location(x, y, 0), with_controllable(owner, range), with_spawner(unit_id, interval_ticks));
}

function center_of(r: rect_type) {
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Axis-aligned corridor between two points (L-bend if needed). */
function corridor_between(a: { x: number; y: number }, b: { x: number; y: number }, thickness: number): rect_type[] {
    const t = thickness;
    const mid_x = (a.x + b.x) / 2;
    const horiz1: rect_type = {
        x: Math.min(a.x, mid_x) - t / 2,
        y: a.y - t / 2,
        w: Math.abs(mid_x - a.x) + t,
        h: t,
    };
    const vert: rect_type = {
        x: mid_x - t / 2,
        y: Math.min(a.y, b.y) - t / 2,
        w: t,
        h: Math.abs(b.y - a.y) + t,
    };
    const horiz2: rect_type = {
        x: Math.min(mid_x, b.x) - t / 2,
        y: b.y - t / 2,
        w: Math.abs(b.x - mid_x) + t,
        h: t,
    };
    // Prefer simple H then V then H for readability; if almost aligned, one segment
    if (Math.abs(a.y - b.y) < t * 0.6) {
        return [
            {
                x: Math.min(a.x, b.x) - t / 2,
                y: (a.y + b.y) / 2 - t / 2,
                w: Math.abs(b.x - a.x) + t,
                h: t,
            },
        ];
    }
    if (Math.abs(a.x - b.x) < t * 0.6) {
        return [
            {
                x: (a.x + b.x) / 2 - t / 2,
                y: Math.min(a.y, b.y) - t / 2,
                w: t,
                h: Math.abs(b.y - a.y) + t,
            },
        ];
    }
    return [horiz1, vert, horiz2];
}

/**
 * Paint rock as visual terrain only (no collision entities).
 * Pathing uses floor terrain → navmesh carve.
 */
function fill_rock_from_mask(manager: entity_manager_definition, map_w: number, map_h: number, walkable: rect_type[], cell = 20) {
    const cols = Math.ceil(map_w / cell);
    const rows = Math.ceil(map_h / cell);
    const walk = Array.from({ length: cols }, () => Array(rows).fill(false));

    const mark = (r: rect_type) => {
        const x0 = Math.max(0, Math.floor(r.x / cell));
        const y0 = Math.max(0, Math.floor(r.y / cell));
        const x1 = Math.min(cols - 1, Math.floor((r.x + r.w - 1) / cell));
        const y1 = Math.min(rows - 1, Math.floor((r.y + r.h - 1) / cell));
        for (let c = x0; c <= x1; c++) {
            for (let row = y0; row <= y1; row++) {
                walk[c][row] = true;
            }
        }
    };
    for (const r of walkable) mark(r);

    // Merge horizontal runs → fewer visual entities
    for (let row = 0; row < rows; row++) {
        let run_start = -1;
        for (let c = 0; c <= cols; c++) {
            const blocked = c < cols ? !walk[c][row] : true;
            if (blocked && run_start < 0) run_start = c;
            if ((!blocked || c === cols) && run_start >= 0) {
                const run_end = c;
                if (run_end > run_start) {
                    spawn_rock_visual(manager, {
                        x: run_start * cell,
                        y: row * cell,
                        w: (run_end - run_start) * cell,
                        h: cell,
                    });
                }
                run_start = -1;
            }
        }
    }
}

/**
 * Dungeon of chambers (S/M/L) linked by passages + capture nodes.
 */
export function setup_attention_arena(
    manager: entity_manager_definition,
    rng: rng_definition,
    ally_team: team_id_type,
    enemy_team: team_id_type,
) {
    const cfg = sim_config.attention;
    const map_w = cfg.map_width;
    const map_h = cfg.map_height;

    // --- Chamber layout (hand-authored for a cozy crypt feel) ---
    // Coordinates tuned for ~1180×800
    const chambers: Record<string, rect_type & { size: "S" | "M" | "L" }> = {
        // Ally wing (west)
        sanctum: { x: 40, y: 260, w: 220, h: 280, size: "L" }, // home hall
        ante: { x: 40, y: 60, w: 180, h: 150, size: "M" }, // NW
        cellar: { x: 40, y: 590, w: 170, h: 150, size: "M" }, // SW
        shrine: { x: 300, y: 80, w: 130, h: 120, size: "S" }, // N chapel
        crypt: { x: 300, y: 620, w: 130, h: 120, size: "S" }, // S alcove

        // Mid
        crossroads: { x: 420, y: 280, w: 260, h: 240, size: "L" }, // central hall
        gallery: { x: 480, y: 60, w: 200, h: 140, size: "M" }, // N gallery
        cistern: { x: 480, y: 600, w: 200, h: 140, size: "M" }, // S cistern

        // East / enemy
        barracks: { x: 760, y: 300, w: 170, h: 200, size: "M" }, // contested
        vault: { x: 780, y: 60, w: 130, h: 120, size: "S" },
        ossuary: { x: 780, y: 620, w: 130, h: 120, size: "S" },
        throne: { x: 980, y: 250, w: 160, h: 300, size: "L" }, // enemy seat
    };

    const hall_w = 64; // passage thickness — must stay pathable after nav inflate
    const links: [string, string][] = [
        ["sanctum", "ante"],
        ["sanctum", "cellar"],
        ["sanctum", "shrine"],
        ["sanctum", "crypt"],
        ["sanctum", "crossroads"],
        ["shrine", "gallery"],
        ["crypt", "cistern"],
        ["crossroads", "gallery"],
        ["crossroads", "cistern"],
        ["crossroads", "barracks"],
        ["gallery", "vault"],
        ["cistern", "ossuary"],
        ["barracks", "vault"],
        ["barracks", "ossuary"],
        ["barracks", "throne"],
        ["vault", "throne"],
        ["ossuary", "throne"],
        ["ante", "shrine"],
        ["cellar", "crypt"],
    ];

    const passages: rect_type[] = [];
    for (const [a, b] of links) {
        const ca = center_of(chambers[a]);
        const cb = center_of(chambers[b]);
        passages.push(...corridor_between(ca, cb, hall_w));
    }

    const walkable: rect_type[] = [...Object.values(chambers).map(({ x, y, w, h }) => ({ x, y, w, h })), ...passages];

    // Floors only where walkable (stone tiles)
    for (const r of walkable) spawn_floor(manager, r);

    // Solid rock everywhere else
    fill_rock_from_mask(manager, map_w, map_h, walkable, 16);

    // Inner pillars in large chambers (cover, silhouette)
    const pillars: rect_type[] = [
        { x: chambers.sanctum.x + 50, y: chambers.sanctum.y + 50, w: 28, h: 28 },
        { x: chambers.sanctum.x + 140, y: chambers.sanctum.y + 180, w: 28, h: 28 },
        { x: chambers.crossroads.x + 40, y: chambers.crossroads.y + 40, w: 32, h: 32 },
        { x: chambers.crossroads.x + 180, y: chambers.crossroads.y + 150, w: 32, h: 32 },
        { x: chambers.throne.x + 40, y: chambers.throne.y + 50, w: 30, h: 30 },
        { x: chambers.throne.x + 90, y: chambers.throne.y + 200, w: 30, h: 30 },
        { x: chambers.barracks.x + 60, y: chambers.barracks.y + 70, w: 26, h: 50 },
    ];
    for (const p of pillars) spawn_pillar(manager, p);

    // --- Controllable nodes (more nodes, dungeon-paced capture) ---
    const ally_iv = cfg.ally_base_spawn_interval;
    const enemy_iv = cfg.enemy_base_spawn_interval;
    const nr = cfg.neutral_capture_range;
    const hr = cfg.home_capture_range;
    const sr = Math.round(nr * 0.78); // small chambers

    const c = (name: string) => center_of(chambers[name]);

    // Ally
    spawn_base(manager, c("sanctum").x, c("sanctum").y, ally_team, hr, "basic", ally_iv);
    spawn_base(manager, c("ante").x, c("ante").y, ally_team, nr, "basic", ally_iv);
    spawn_base(manager, c("cellar").x, c("cellar").y, null, nr, "basic", ally_iv); // contestable rear

    // Mid neutrals
    spawn_base(manager, c("crossroads").x, c("crossroads").y, null, hr, "basic", ally_iv);
    spawn_base(manager, c("gallery").x, c("gallery").y, null, nr, "basic", ally_iv);
    spawn_base(manager, c("cistern").x, c("cistern").y, null, nr, "basic", ally_iv);
    spawn_base(manager, c("shrine").x, c("shrine").y, null, sr, "basic", ally_iv);
    spawn_base(manager, c("crypt").x, c("crypt").y, null, sr, "basic", ally_iv);
    spawn_base(manager, c("barracks").x, c("barracks").y, null, nr, "basic", ally_iv);

    // Enemy
    spawn_base(manager, c("throne").x, c("throne").y, enemy_team, hr, "basic", enemy_iv);
    spawn_base(manager, c("vault").x, c("vault").y, enemy_team, sr, "basic", enemy_iv);
    spawn_base(manager, c("ossuary").x, c("ossuary").y, enemy_team, sr, "basic", enemy_iv);

    // Starting forces in home / throne
    const home = c("sanctum");
    for (let i = 0; i < cfg.ally_count; i++) {
        const unit_id = i === 0 ? "tank" : i === 1 ? "healer" : "basic";
        const traits = unit_id === "healer" ? (["healer"] as const) : (["aggressive"] as const);
        const x = home.x + rng.generate(-50, 50) + (i % 2) * 28;
        const y = home.y + rng.generate(-60, 60) + Math.floor(i / 2) * 24;
        spawn_unit(manager, rng, ally_team, x, y, [...traits], unit_id);
    }

    const throne = c("throne");
    for (let i = 0; i < cfg.enemy_count; i++) {
        const x = throne.x + rng.generate(-40, 40) + (i % 2) * 22;
        const y = throne.y + rng.generate(-70, 70) + Math.floor(i / 2) * 30;
        spawn_unit(manager, rng, enemy_team, x, y, ["aggressive"], "basic");
    }
}

/** Edge / surround spawns — prefer near enemy-owned nodes (already in chambers). */
export function spawn_attention_wave(
    manager: entity_manager_definition,
    rng: rng_definition,
    enemy_team: team_id_type,
    count: number,
    prefer_base_surround: boolean,
) {
    const w = sim_config.attention.map_width;
    const h = sim_config.attention.map_height;
    const cfg = sim_config.attention;

    const enemy_bases = manager
        .query(["location", "controllable", "spawner"])
        .filter((b) => b.components.controllable!.owner === enemy_team);

    // Fallback entry points: map edges still work if bases wiped
    const edge_pickers = [
        () => ({ x: 80 + rng.generate(0, 40), y: rng.generate(120, h - 120) }),
        () => ({ x: w - 120 - rng.generate(0, 40), y: rng.generate(120, h - 120) }),
        () => ({ x: rng.generate(100, w - 100), y: 70 + rng.generate(0, 30) }),
        () => ({ x: rng.generate(100, w - 100), y: h - 100 - rng.generate(0, 30) }),
    ];

    for (let i = 0; i < count; i++) {
        let pos: { x: number; y: number };
        const use_surround =
            prefer_base_surround && enemy_bases.length > 0 && rng.generate(0, 1) < Math.max(0.55, cfg.surround_spawn_chance);

        if (use_surround || enemy_bases.length > 0) {
            const base = enemy_bases.length > 0 ? enemy_bases[rng.generate_int(0, enemy_bases.length - 1)] : null;
            if (base) {
                const bl = base.components.location!;
                const ang = rng.generate(0, Math.PI * 2);
                const dist = rng.generate(36, cfg.surround_radius * 0.75);
                pos = {
                    x: bl.x.value + Math.cos(ang) * dist,
                    y: bl.y.value + Math.sin(ang) * dist,
                };
            } else {
                pos = edge_pickers[rng.generate_int(0, edge_pickers.length - 1)]();
            }
        } else {
            pos = edge_pickers[rng.generate_int(0, edge_pickers.length - 1)]();
        }

        pos.x = Math.max(40, Math.min(w - 40, pos.x + rng.generate(-12, 12)));
        pos.y = Math.max(40, Math.min(h - 40, pos.y + rng.generate(-12, 12)));

        spawn_unit(manager, rng, enemy_team, pos.x, pos.y, ["aggressive"], "basic");
    }
}
