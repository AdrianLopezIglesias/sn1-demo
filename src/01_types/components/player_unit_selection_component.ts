export type command_mode_type = "attack" | "follow" | "heal" | "go";

export type player_unit_selection_component_type = {
    selected_entities: number[];
    available_modes: command_mode_type[];
    active_mode: command_mode_type | null;
    valid_hover: boolean;
    selection_box?: {
        active: boolean;
        start_x: number;
        start_y: number;
        current_x: number;
        current_y: number;
    };
    hud_panel_rect?: { x: number; y: number; w: number; h: number };
    // More screen areas whose clicks belong to the HUD, not the map.
    hud_extra_rects?: { x: number; y: number; w: number; h: number }[];
    hud_boxes?: { id: number; rect: { x: number; y: number; w: number; h: number } }[];
};
