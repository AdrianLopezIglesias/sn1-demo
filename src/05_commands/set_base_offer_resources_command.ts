import type { command_handler_type } from "./command_handler";

export type set_base_offer_resources_command_type = command_handler_type;

export const set_base_offer_resources_command: set_base_offer_resources_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const base_id = payload.base_id;
        const offer_resources = payload.offer_resources;
        if (typeof base_id !== "number") return;
        if (typeof offer_resources !== "boolean") return;
        const base = manager.get(base_id);
        const home = base?.components.rts2_base_home;
        const owner = base?.components.controllable?.owner;
        if (!home || !owner) return;
        home.offer_resources = offer_resources;
    },
};
