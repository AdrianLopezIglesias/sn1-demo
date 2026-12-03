export type explore_feature_kind_type = "toll" | "fountain";

export type explore_feature_component_type = {
    kind: explore_feature_kind_type;
    section_id: string;
    radius: number;
};
