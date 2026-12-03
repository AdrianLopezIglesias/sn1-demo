import type { board_game_mana_color_type } from "./board_game_combat_types";

export type choose_target_payload_type = {
    caster_champion_id: string;
    caster_name: string;
    move_id: string;
    move_name: string;
    effect_text: string;
    prompt_text: string;
    option_champion_ids: string[];
    option_section_ids?: string[];
};

export type ability_cinema_payload_type = {
    caster_champion_id: string;
    caster_name: string;
    caster_player_id: string;
    move_name: string;
    effect_text: string;
    spent_chips: board_game_mana_color_type[];
    is_damage: boolean;
    impact_points: { x: number; y: number }[];
};

export type ability_power_apply_type = {
    action: string;
    payload: Record<string, unknown>;
};

export type ability_power_roll_payload_type = {
    locks: boolean[];
    plus_count: number;
    rolled_label: string;
    outer_color: string;
    inner_color: string;
    glyph_color: string;
    applies: ability_power_apply_type[];
    cinema: ability_cinema_payload_type;
};

export type word_resolve_letter_payload_type = {
    row: number;
    col: number;
    letter: string;
    color: string;
};

export type word_resolve_reveal_payload_type = {
    row: number;
    col: number;
    cell: { letter: string; color: string };
};

export type word_resolve_cinema_payload_type = {
    champion_id: string;
    champion_name: string;
    word: string;
    next_player_id: string;
    letters: word_resolve_letter_payload_type[];
    reveals: word_resolve_reveal_payload_type[];
};
