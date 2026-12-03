export type character_detail_mode_type = "main" | "knowledges" | "opinions";

export type character_detail_component_type = {
    mode: character_detail_mode_type;
    path: string[];
};
