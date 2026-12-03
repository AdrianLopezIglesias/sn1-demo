import type { rts2_upkeep_id_type } from "../rts2/rts2_upkeep";

export type rts2_dock_menu_type =
    | { kind: "preferred_mana"; unit_id: number }
    | { kind: "baseRegion"; unit_id: number }
    | { kind: "unitRole"; unit_id: number }
    | { kind: "unit_job"; unit_id: number }
    | { kind: "followTarget"; unit_id: number };

export type rts2_dock_tab_type = "units" | "bases" | "actions" | "settings";

export type rts2_unit_tab_type = "needs" | "skills" | "trades";

export type rts2_main_view_type = "map" | "notebook" | "board";

export type rts2_board_tab_type = "resources" | "workers";

// What the Global panel lists: every good in the world, or every recipe.
export type rts2_global_tab_type = "goods" | "crafting";

export type rts2_dock_component_type = {
    menu: rts2_dock_menu_type | null;
    tab: rts2_dock_tab_type;
    // Which tab of the worker page is open: her needs, her skills, or her trades. Older saves lack it, or hold a tab
    // that is gone ("statistics", "genetic", "craft"); all of those open on needs.
    unit_tab?: rts2_unit_tab_type | "statistics" | "genetic" | "craft";
    selected_base_id: number | null;
    focus_id: number | null;
    researched_techs: string[];
    main_view: rts2_main_view_type;
    board_tab: rts2_board_tab_type;
    // When on, the worker detail panel shows the whole world instead of one worker,
    // and each worker row shows her numbers for the good or recipe picked there. Older saves lack it.
    global_view?: boolean;
    global_tab?: rts2_global_tab_type;
    // The good and the recipe picked on the Global panel. Null or missing: the first one listed.
    global_resource_id?: string | null;
    global_skill_id?: string | null;
    // The filter the resource lists share (her wishlist and the Global panel).
    // tier_filter: the craft tier picked in the dropdown (1 is basic); only that tier's goods show. Null or missing: every tier.
    // filter_item_id: a good picked on a list; it and everything needed to make it show. It wins over the tier while set.
    // Older saves lack both.
    tier_filter?: number | null;
    filter_item_id?: string | null;
    // True while the tier dropdown is open.
    tier_menu_open?: boolean;
    // The page the resource lists (her wishlist, the Global list) and the workers list show, from 0. Older saves lack them.
    resource_page?: number;
    unit_page?: number;
    ledger_side_filter: "any" | "buy" | "sell";
    ledger_resource_filter: string;
    ledger_operator_filter: number | "any";
    ledger_station_filter: number | "any";
    // When on, the map lights the rooms the selected worker spends the most time in and dims the rest.
    room_heatmap?: boolean;
    // When on with Global, the map paints every room no living worker knows black, and the known ones from blue to green by how many living workers know them.
    global_heatmap?: boolean;
    // The partner the trades panel is narrowed to, picked with her trust boxes on the unit rows.
    // It only applies while worker_id is still the one selected; otherwise the panel shows every partner.
    trade_partner?: { worker_id: number; partner_id: number } | null;
    // Which goods the trades panel shows, read against the resource list's filter: every good, only the picked item,
    // or the picked item and its parts (what the filter shows). Older saves lack it: item and parts.
    trades_scope?: "all" | "item" | "item_parts";
    // The whole colony's needs over the game so far, kept here so the counts of workers who have died stay in.
    // Each need id -> times it was paid (satisfied), times it was missed, and the hp those misses cost. Older saves lack it.
    colony_needs?: Partial<Record<rts2_upkeep_id_type, rts2_colony_need_tally_type>>;
};

export type rts2_colony_need_tally_type = { satisfied: number; missed: number; missed_hp: number };
