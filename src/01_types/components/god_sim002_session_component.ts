export type god_sim002_select_kind_type = "sim" | "plaza" | "knowledge";

export type god_sim002_session_component_type = {
    selected_kind: god_sim002_select_kind_type | null;
    selected_id: number | null;
};
