import type { chamber_rect_type } from "./board_game_section_component";

export type dungeon_passage_type = {
    rects: chamber_rect_type[];
};

export type dungeon_passages_component_type = {
    passages: dungeon_passage_type[];
};
