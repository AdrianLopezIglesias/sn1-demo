export type level_map_spec_type = { kind: "fixed"; seed: number } | { kind: "roll" };

export type level_run_spec_type = {
    seed: number;
};

export type level_roster_entry_type = {
    slot: string;
    template_id: string;
};

export type level_roster_spec_type =
    | {
          kind: "fixed";
          players: Record<string, readonly level_roster_entry_type[]>;
      }
    | {
          kind: "roll";
          slots_per_player: number;
          player_ids: readonly string[];
          pool: readonly string[];
      };

export type level_tunables_type = {
    room_count?: number;
    player_life?: number;
    champion_life?: number;
    champion_base_ap?: number;
    initial_board_mana?: number;
    mana_drop?: number;
    champion_mana_cap?: number;
    portal_min_hops?: number;
    portal_group_sizes?: readonly number[];
    door_count?: number;
    inventory_weight?: number;
    initial_item_count?: number;
    diamond_count?: number;
    challenge_count?: number;
    fountain_count?: number;
    vital_base?: number;
    vision_range?: number;
};

export type level_definition_type = {
    id: string;
    title: string;
    scene_id: string;
    map: level_map_spec_type;
    run: level_run_spec_type;
    roster: level_roster_spec_type;
    tunables?: level_tunables_type;
};

export type resolved_roster_slot_type = {
    player_id: string;
    slot: string;
    champion_id: string;
    template_id: string;
    name: string;
    move_ids: readonly string[];
};

export type resolved_level_type = {
    id: string;
    title: string;
    scene_id: string;
    map_seed: number;
    run_seed: number;
    roster: readonly resolved_roster_slot_type[];
    tunables: level_tunables_type;
};
