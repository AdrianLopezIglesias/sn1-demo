import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { find_view_by_name } from "../view/view_helpers";
import { find_champion_entity } from "../boardgame/get_board_game_combat";
import { get_word_grid_champions } from "../wordgrid/get_word_grid";

const stage_split = 200;

export function cinema_stage_center(manager: entity_manager_definition): {
    x: number;
    y: number;
} {
    const view = find_view_by_name(manager, "main")?.components.view ?? find_view_by_name(manager, "map")?.components.view;
    return {
        x: view ? view.x + view.width / 2 : 950,
        y: view ? view.y + view.height / 2 - 20 : 410,
    };
}

export function cinema_stage_left(manager: entity_manager_definition): {
    x: number;
    y: number;
} {
    const center = cinema_stage_center(manager);
    return { x: center.x - stage_split, y: center.y };
}

export function cinema_stage_right(manager: entity_manager_definition): {
    x: number;
    y: number;
} {
    const center = cinema_stage_center(manager);
    return { x: center.x + stage_split, y: center.y };
}

export function cinema_caster_origin(manager: entity_manager_definition, champion_id: string): { x: number; y: number } {
    const ent = find_champion_entity(manager, champion_id);
    const section = ent?.components.board_game_section;
    if (section && "center" in section) return section.center;
    const word_champ = get_word_grid_champions(manager).find((e) => e.components.word_grid_champion!.champion_id === champion_id);
    const loc = word_champ?.components.location;
    if (loc) return { x: loc.x.value + 36, y: loc.y.value + 40 };
    return cinema_stage_center(manager);
}
