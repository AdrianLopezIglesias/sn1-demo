import type { rng_definition } from "../../02_engine/rng";
import { generate_chamber_dungeon } from "./generate_chamber_dungeon";
import {
    place_explore_map_features,
    type explore_map_challenge_type,
    type explore_map_fountain_type,
    type explore_map_item_type,
} from "./place_explore_map_features";

export type { explore_map_challenge_type, explore_map_fountain_type, explore_map_item_type };

export type explore_map_plan_type = {
    dungeon: ReturnType<typeof generate_chamber_dungeon>;
    items: explore_map_item_type[];
    challenges: explore_map_challenge_type[];
    fountains: explore_map_fountain_type[];
};

export type create_explore_map_opts_type = {
    board_width: number;
    board_height: number;
    room_count: number;
    unit_px: number;
    item_count: number;
    diamond_count: number;
    challenge_count: number;
    fountain_count: number;
    vital_base: number;
};

export function create_explore_map(rng: rng_definition, opts: create_explore_map_opts_type): explore_map_plan_type {
    const dungeon = generate_chamber_dungeon(
        rng,
        { x: opts.board_width / 2, y: opts.board_height / 2 },
        opts.board_width,
        opts.board_height,
        opts.room_count,
        opts.unit_px,
    );
    const placed = place_explore_map_features({
        rng,
        dungeon,
        item_count: opts.item_count,
        diamond_count: opts.diamond_count,
        challenge_count: opts.challenge_count,
        fountain_count: opts.fountain_count,
        vital_base: opts.vital_base,
    });
    return { dungeon, ...placed };
}
