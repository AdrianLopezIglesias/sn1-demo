export type actions_mode_type = "main" | "request_to" | "request_what" | "give_to" | "give_what" | "give_where";

export type actions_component_type = {
    mode: actions_mode_type;
    to_actor_id: string | null;
    about_actor_id: string | null;
};
