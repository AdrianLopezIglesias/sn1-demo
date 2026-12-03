export type command_type = {
    action: string;
    payload?: Record<string, unknown>;
};

export type command_queue_component_type = {
    commands: command_type[];
    immediate: command_type[];
};
