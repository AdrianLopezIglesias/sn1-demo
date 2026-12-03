import type { entity_type } from "../../01_types/entity";
import { cover_missing_founder_skills } from "../rts2/rts2_skill_genes";
import { standard_worker_body, worker_bodies } from "../../07_data/identities/genetics";
import { founder_dough_crafters_per_team, founder_dough_skill_id, founder_extra_bodies_per_team } from "../../07_data/identities/offspring";
import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { team_id_type } from "../../01_types/components/team_component";
import { sim_config } from "../../../sim_config";
import { generate_chamber_dungeon, type generated_chamber_type } from "../boardgame/generate_chamber_dungeon";
import { random_point_in_rects } from "../boardgame/chamber_geometry";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { set_week_knobs } from "../rts2/rts2_desire_knobs";
import { stamp_self_desire_rows } from "../rts2/rts2_desire";
import { with_location } from "../../04_builders/with_location";
import { with_size } from "../../04_builders/with_size";
import { with_terrain } from "../../04_builders/with_terrain";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_spawner } from "../../04_builders/with_spawner";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_base_home } from "../../04_builders/with_rts2_base_home";
import { with_rts2_socket } from "../../04_builders/with_rts2_socket";
import { with_selectionable } from "../../04_builders/with_selectionable";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_firm_wallet } from "../../04_builders/with_firm_wallet";
import { with_firm_shop } from "../../04_builders/with_firm_shop";
import { firm_starting_shop_credits } from "../../11_market/firm_types";
import { skills_for_socket } from "../../07_data/skills/skill_catalog";
import type { rts2_socket_kind_type } from "../../01_types/rts2/rts2_socket";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import { with_rts2_base_regions } from "../../04_builders/with_rts2_base_regions";
import { assign_base_areas } from "../rts2/rts2_room_regions";
import { with_board_game_chamber_section } from "../../04_builders/with_board_game_section";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { place_rts2_home_kits } from "../rts2/place_rts2_home_kit";
import { with_dungeon_passages } from "../../04_builders/with_dungeon_passages";
import { with_board_view } from "../../04_builders/with_board_view";
import { dress_chambers } from "../boardgame/dress_chambers";
import { clamp } from "../math/clamp";

function spawn_floor(manager: entity_manager_definition, x: number, y: number, w: number, h: number) {
    pipe(manager.spawn(), with_location(x, y, 0), with_size(w, h), with_terrain(true, 1));
}

function pick_neutral_socket(
    chamber: generated_chamber_type,
    rng: rng_definition,
): { kind: rts2_socket_kind_type; specialty: board_game_mana_color_type | null } {
    if (chamber.neighbor_section_ids.length <= 2) {
        return { kind: "choke", specialty: null };
    }
    if (rng.generate_int(0, 99) < 45) {
        const specialty = board_game_mana_colors[rng.generate_int(0, board_game_mana_colors.length - 1)] ?? null;
        return { kind: "spawner", specialty };
    }
    return { kind: "vault", specialty: null };
}

function spawn_base(
    manager: entity_manager_definition,
    x: number,
    y: number,
    team: team_id_type | null,
    range: number,
    unit_id: string,
    interval_ticks: number,
    home_section_id: string,
    kind: rts2_socket_kind_type,
    specialty: board_game_mana_color_type | null = null,
) {
    const ent = pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_controllable(team, range),
        with_selectionable(),
        with_spawner(unit_id, interval_ticks),
        with_mana(sim_config.rts2.carry.base),
        with_rts2_base_home(home_section_id),
        with_rts2_socket(kind, specialty),
        with_rts2_skills(skills_for_socket(kind)),
    );
    if (kind === "base") {
        with_rts2_crafter({
            slot_cap: sim_config.rts2.carry.base,
            thread_count: 1,
            auto_skill_id: "brew_coffee",
            provides: [],
        })(ent);
        with_firm_wallet(firm_starting_shop_credits)(ent);
        with_firm_shop()(ent);
    }
    return ent.id;
}

function assign_homes(
    chambers: generated_chamber_type[],
    start_room_id: string,
    teams: team_id_type[],
): Map<team_id_type, generated_chamber_type> {
    const homes = new Map<team_id_type, generated_chamber_type>();
    if (chambers.length === 0 || teams.length === 0) return homes;

    const start = chambers.find((c) => c.section_id === start_room_id) ?? chambers[0];
    const used = new Set<string>();

    for (let i = 0; i < teams.length; i++) {
        const team = teams[i];
        let pick = i === 0 ? start : farthest_chamber(chambers, used);
        if (!pick) pick = chambers.find((c) => !used.has(c.section_id));
        if (!pick) break;
        homes.set(team, pick);
        used.add(pick.section_id);
    }
    return homes;
}

function farthest_chamber(chambers: generated_chamber_type[], used: Set<string>): generated_chamber_type | undefined {
    const placed = chambers.filter((c) => used.has(c.section_id));
    if (placed.length === 0) return chambers[0];

    let best: generated_chamber_type | undefined;
    let best_score = -1;
    for (const chamber of chambers) {
        if (used.has(chamber.section_id)) continue;
        let nearest = Infinity;
        for (const home of placed) {
            const d = Math.hypot(chamber.center.x - home.center.x, chamber.center.y - home.center.y);
            if (d < nearest) nearest = d;
        }
        if (nearest > best_score) {
            best_score = nearest;
            best = chamber;
        }
    }
    return best;
}

function pan_camera_to(manager: entity_manager_definition, world_x: number, world_y: number) {
    const cams = manager.query(["camera"]);
    for (const ent of cams) {
        const cam = ent.components.camera;
        if (!cam) continue;
        cam.x = clamp(world_x - 640, 0, Math.max(0, sim_config.map_width - 10));
        cam.y = clamp(world_y - 360, 0, Math.max(0, sim_config.map_height - 10));
    }
}

export function generate_rts_chamber_map(manager: entity_manager_definition, rng: rng_definition, active_teams: team_id_type[]) {
    const cfg = sim_config.rts2;
    const map_w = cfg.board_width;
    const map_h = cfg.board_height;
    sim_config.map_width = map_w;
    sim_config.map_height = map_h;

    const dungeon = generate_chamber_dungeon(rng, { x: map_w / 2, y: map_h / 2 }, map_w, map_h, cfg.room_count, cfg.unit_px);

    const dressings = dress_chambers(dungeon.chambers, cfg.unit_px, rng);
    pipe(manager.spawn(), with_dungeon_passages({ passages: dungeon.passages }));
    pipe(
        manager.spawn(),
        with_board_view({
            world_x: 0,
            world_y: 0,
            world_w: map_w,
            world_h: map_h,
        }),
    );

    for (const chamber of dungeon.chambers) {
        const dressing = dressings.get(chamber.section_id);
        pipe(
            manager.spawn(),
            with_location(chamber.center.x, chamber.center.y, 0),
            with_board_game_chamber_section(
                chamber.section_id,
                "board_cell",
                "room",
                chamber.center.x,
                chamber.center.y,
                chamber.rects,
                chamber.neighbor_section_ids,
                undefined,
                dressing?.theme_id,
                dressing,
            ),
        );
        for (const rect of chamber.rects) {
            spawn_floor(manager, rect.x, rect.y, rect.w, rect.h);
        }
    }

    const homes = assign_homes(dungeon.chambers, dungeon.start_room_id, active_teams);
    const spawned_base_ids: number[] = [];
    for (const [team, chamber] of homes) {
        const base_id = spawn_base(
            manager,
            chamber.center.x,
            chamber.center.y,
            team,
            cfg.main_base_range,
            "tank",
            cfg.spawn_interval_ticks,
            chamber.section_id,
            "base",
        );
        spawned_base_ids.push(base_id);
        const starter_prefs = ["green", "red", "purple"] as const;
        const founders: entity_type[] = [];
        for (let i = 0; i < cfg.units_per_team; i++) {
            const p = random_point_in_rects(chamber.rects, rng, 24);
            founders.push(spawn_unit(manager, rng, team, p.x, p.y, ["aggressive"], "civilian", base_id, starter_prefs[i] ?? "red", "civilian", {
                sex: i % 2 === 0 ? "female" : "male",
                body: { ...standard_worker_body },
            }));
        }
        // The dough crafters: extra standard founders who all knead dough, half of them female.
        for (let i = 0; i < founder_dough_crafters_per_team; i++) {
            const p = random_point_in_rects(chamber.rects, rng, 24);
            founders.push(spawn_unit(manager, rng, team, p.x, p.y, ["aggressive"], "civilian", base_id, starter_prefs[i] ?? "red", "civilian", {
                sex: i % 2 === 0 ? "female" : "male",
                body: { ...standard_worker_body },
                required_skills: [founder_dough_skill_id],
            }));
        }
        // The extra founders: a few chunky and a few fast workers, half of each female.
        for (const [body_id, count] of Object.entries(founder_extra_bodies_per_team)) {
            const body = worker_bodies[body_id as keyof typeof worker_bodies];
            for (let i = 0; i < count; i++) {
                const p = random_point_in_rects(chamber.rects, rng, 24);
                founders.push(spawn_unit(manager, rng, team, p.x, p.y, ["aggressive"], "civilian", base_id, starter_prefs[i] ?? "red", "civilian", {
                    sex: i % 2 === 0 ? "female" : "male",
                    body: { ...body },
                }));
            }
        }
        // Every recipe gets at least one founder who knows it, so no good starts without a maker.
        // A founder handed a recipe needs its ingredients too, so her knobs are worked out again.
        cover_missing_founder_skills(rng, founders);
        for (const founder of founders) {
            set_week_knobs(founder, "civilian");
            stamp_self_desire_rows(founder, "civilian");
        }
    }

    // One base only: the team's home in the start room, the middle of the map.
    const kit_homes: generated_chamber_type[] = [...homes.values()];

    const { kits } = place_rts2_home_kits(manager, rng, dungeon.chambers, kit_homes);

    const home_ids = spawned_base_ids
        .map((id) => manager.get(id)?.components.rts2_base_home?.section_id)
        .filter((id): id is string => id != null);
    const areas = assign_base_areas(dungeon.chambers, home_ids, cfg.area_min_rooms, cfg.area_max_rooms, kits);
    for (const base_id of spawned_base_ids) {
        const base_ent = manager.get(base_id);
        const home_id = base_ent?.components.rts2_base_home?.section_id;
        if (!base_ent || !home_id) continue;
        with_rts2_base_regions(home_id, areas.get(home_id) ?? [home_id])(base_ent);
    }

    const p1_home = homes.get(active_teams[0]!);
    if (p1_home) pan_camera_to(manager, p1_home.center.x, p1_home.center.y);
}
