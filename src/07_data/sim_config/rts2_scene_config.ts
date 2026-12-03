import { founder_workers_per_team } from "../identities/offspring";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { rts2_director_profile_id_type } from "../../01_types/rts2/rts2_director";
import { rts2_director_profile_ids } from "../../01_types/rts2/rts2_director";
import { type rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { rts2_resource_ids_display_order } from "../skills/skill_catalog";
import { rts2_generators, type rts2_generator_spec_type, clamp_generator_storage } from "../policy/generators";
import { rts2_consume, rts2_policy, type rts2_stock_policy_type } from "../policy/stock_policy";

export type { rts2_generator_spec_type, rts2_stock_policy_type };
export { clamp_generator_storage };

export type rts2_scene_config_type = {
    room_count: number;
    board_width: number;
    board_height: number;
    unit_px: number;
    num_players: number;
    units_per_team: number;
    units_per_base: number;
    neutral_bases: number;
    main_base_range: number;
    neutral_base_range: number;
    spawn_interval_ticks: number;
    exploration_range: number;
    area_min_rooms: number;
    area_max_rooms: number;
    map: {
        mana: {
            maximum: number;
            spawn_rate: number;
            room_spawn_min: number;
            room_spawn_max: number;
            generator_cap: number;
            pick_range: number;
            drop_range: number;
            unit_cost: number;
            deposit_amount: number;
        };
        generators: Partial<Record<rts2_resource_id_type, readonly rts2_generator_spec_type[]>>;
    };
    carry: {
        civilian: number;
        soldier: number;
        tank: number;
        base: number;
    };
    cycle_seconds: number;
    consume: Record<identity_id_type, Partial<Record<rts2_resource_id_type, number>>>;
    policy: Record<identity_id_type, rts2_stock_policy_type>;
    inventory: {
        boxes: readonly rts2_resource_id_type[];
        units_per_box: number;
        cols: number;
        rows: number;
    };
    dock: {
        unit: {
            inventory_slots: readonly rts2_resource_id_type[];
        };
    };
    director_profile: rts2_director_profile_id_type;
    market_system_enabled: boolean;
    firm_system_enabled: boolean;
    // Live knobs, changed from the Settings tab and read every tick (see rts2_tempo.ts).
    // base_ms_multiplier: workers walk this many times faster than their body's speed.
    base_ms_multiplier: number;
    // need_speed_multiplier: needs come due this many times as often.
    need_speed_multiplier: number;
    // spawners_multiplier: spawners refill this many times as often.
    spawners_multiplier: number;
};

export const rts2_scene_config: rts2_scene_config_type = {
    room_count: 396,
    board_width: 14000,
    board_height: 14000,
    unit_px: 80,
    num_players: 1,
    units_per_team: founder_workers_per_team,
    units_per_base: 48,
    neutral_bases: 23,
    main_base_range: 50,
    neutral_base_range: 55,
    spawn_interval_ticks: 15000,
    exploration_range: 3,
    area_min_rooms: 38,
    area_max_rooms: 38,
    map: {
        mana: {
            maximum: 60,
            spawn_rate: 10000,
            room_spawn_min: 8000,
            room_spawn_max: 28000,
            generator_cap: 1,
            pick_range: 56,
            drop_range: 100,
            unit_cost: 9,
            deposit_amount: 10,
        },
        generators: rts2_generators,
    },
    carry: {
        civilian: 800,
        soldier: 8,
        tank: 12,
        base: 80,
    },
    cycle_seconds: 10,
    consume: rts2_consume,
    policy: rts2_policy,
    inventory: {
        boxes: rts2_resource_ids_display_order,
        units_per_box: 3,
        cols: 6,
        rows: 4,
    },
    dock: {
        unit: {
            inventory_slots: rts2_resource_ids_display_order,
        },
    },
    director_profile: rts2_director_profile_ids.next,
    market_system_enabled: true,
    firm_system_enabled: true,
    base_ms_multiplier: 4,
    need_speed_multiplier: 4,
    spawners_multiplier: 8,
};
