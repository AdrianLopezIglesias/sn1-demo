import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { command_mode_type } from "../01_types/components/player_unit_selection_component";

export const select_unit_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng, _tick, payload) {
        if (!payload?.ids) return;

        const locals = manager.query(["player", "keyboard_input", "player_selection"]);
        if (locals.length === 0) return;

        const selection = locals[0].components.player_selection!;
        selection.selected_entities = payload.ids as number[];

        let has_attack = false;
        let has_heal = false;

        for (const id of selection.selected_entities) {
            const unit = manager.query(["team", "personality"]).find((e) => e.id === id);
            if (!unit) continue;

            const is_healer = unit.components.personality?.traits.has("healer");
            const can_attack = manager.query(["attack"]).some((e) => e.id === id);

            if (can_attack && !is_healer) has_attack = true;
            if (is_healer) has_heal = true;
        }

        const modes: command_mode_type[] = [];
        if (has_attack) modes.push("attack");
        modes.push("follow");
        if (has_heal) modes.push("heal");
        modes.push("go");

        selection.available_modes = modes;
        selection.active_mode = modes[0];
    },
};
