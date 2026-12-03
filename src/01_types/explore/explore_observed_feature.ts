export type explore_observed_feature_type =
    | { kind: "toll"; section_id: string }
    | { kind: "fountain"; section_id: string }
    | { kind: "item"; piece_id: number }
    | { kind: "room"; section_id: string };
