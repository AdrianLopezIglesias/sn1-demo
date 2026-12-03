import type { explore_observed_feature_type } from "../explore/explore_observed_feature";

export type explore_session_component_type = {
    explorer_champion_id: string;
    status_text: string;
    lost: boolean;
    observed_feature: explore_observed_feature_type | null;
    selected_section_id: string | null;
    start_section_id: string;
    banked_score: number;
    score_target: number;
};
