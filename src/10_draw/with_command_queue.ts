import { type entity_type } from "../01_types/entity";

export const with_command_queue =
    () =>
    (e: entity_type): entity_type => {
        e.components.command_queue = { commands: [], immediate: [] };
        return e;
    };
