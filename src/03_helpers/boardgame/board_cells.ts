import type { board_game_section_component_type } from "../../01_types/components/board_game_section_component";
import { point_in_rects } from "./chamber_geometry";

export function is_walkable_board_section(section: board_game_section_component_type): boolean {
    if (section.kind === "voronoi") return true;
    if (section.kind === "chamber") return section.chamber_role === "room";
    return false;
}

export function section_neighbor_ids(section: board_game_section_component_type): string[] {
    if (section.kind === "voronoi") return section.neighbor_section_ids ?? [];
    if (section.kind === "chamber" && section.chamber_role === "room") {
        return section.neighbor_section_ids ?? [];
    }
    return [];
}

export function point_hits_walkable_section(section: board_game_section_component_type, x: number, y: number): boolean {
    if (section.kind !== "chamber" || section.chamber_role !== "room") {
        return false;
    }
    return point_in_rects(x, y, section.rects);
}
