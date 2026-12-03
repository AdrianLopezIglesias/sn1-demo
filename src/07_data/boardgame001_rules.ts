import type { board_section_rule_type } from "../01_types/boardgame/board_section_rule";

/**
 * Markers move board_cell <-> board_cell during main.
 * Mana may travel to champion_home when picked (system).
 */
export const boardgame001_rules: readonly board_section_rule_type[] = [
    {
        piece_types: ["champion_marker"],
        section_types: ["board_cell"],
        from_section_types: ["board_cell"],
        phase_ids: ["main"],
        actors: ["local_player", "system"],
        effect: "allow",
    },
    {
        piece_types: ["mana_chip", "scenery"],
        section_types: ["champion_home", "board_cell"],
        from_section_types: ["board_cell", "champion_home"],
        phase_ids: ["main", "mana_discovery"],
        actors: ["system", "local_player"],
        effect: "allow",
    },
];
