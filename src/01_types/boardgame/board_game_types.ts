/** Stable piece class for drop policy (not asset id). */
export type board_game_piece_type = "champion_marker" | "mana_chip" | "key_chip" | "player_token" | "scenery" | "explore_item";

/** Rule class for a region (not shape kind box|voronoi). */
export type board_game_section_type = "champion_home" | "hand" | "board_cell" | "settlement_slot";

/** @deprecated Prefer match_flow.phase_id; kept for compat. */
export type board_game_stage_id_type = "play" | "locked";

/** Who attempts the placement / command. */
export type board_game_actor_id_type = "local_player" | "system";

export type board_game_portal_color_type = "red" | "blue" | "green" | "yellow";
