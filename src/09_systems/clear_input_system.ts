// src/09_systems/clear_input_system.ts
import { type system_type } from "../02_engine/tick_engine";

export const clear_input_system: system_type = {
    update(manager) {
        const players = manager.query(["keyboard_input"]);
        if (players.length === 0) return;

        const state = players[0].components.keyboard_input!;
        state.pressed.clear();
        state.released.clear();
        state.wheel_delta = 0;
    },
};
