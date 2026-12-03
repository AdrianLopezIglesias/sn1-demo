import { type system_type } from "../02_engine/tick_engine";

export const debug_input_system: system_type = {
    update(manager) {
        const players = manager.query(["keyboard_input"]);
        if (players.length === 0) return;

        const state = players[0].components.keyboard_input!;
        if (state.pressed.size > 0) {
            // console.log("Pressed ", Array.from(state.pressed))
        }
        if (state.held.size > 0) {
            // console.log("Held:", Array.from(state.held));
        }
        if (state.released.size > 0) {
            // console.log("Released ", Array.from(state.released))
        }
    },
};
