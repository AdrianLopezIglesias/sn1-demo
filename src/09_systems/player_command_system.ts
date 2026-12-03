import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class player_command_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const inputs = manager.query(["keyboard_input", "player_selection", "player"]);
        const queues = manager.query(["command_queue"]);

        if (!inputs.length || !queues.length) return;

        const input = inputs[0].components.keyboard_input!;
        const queue = queues[0].components.command_queue!;
        const selection = inputs[0].components.player_selection!;
        const local_team = inputs[0].components.player!.team_id;

        selection.valid_hover = false;
        if (selection.selected_entities.length === 0 || !selection.active_mode) return;

        const { x, y } = input.world_mouse;
        const targets = manager.query(["location", "collision", "hp"]);
        let target_id: number | null = null;

        for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            const loc = t.components.location!;
            const col = t.components.collision!;

            let is_hit = false;
            if (col.shape === "circle") {
                const dx = x - (loc.x.value + col.radius);
                const dy = y - (loc.y.value + col.radius);
                if (Math.sqrt(dx * dx + dy * dy) <= col.radius) is_hit = true;
            } else if (col.shape === "rectangle") {
                if (x >= loc.x.value && x <= loc.x.value + col.width && y >= loc.y.value && y <= loc.y.value + col.height) is_hit = true;
            }

            if (is_hit) {
                const t_team = t.components.team?.id;
                const is_enemy = t_team !== local_team;

                if (selection.active_mode === "attack" && is_enemy) {
                    target_id = t.id;
                    selection.valid_hover = true;
                    break;
                }
                if (selection.active_mode === "heal" && !is_enemy && t.components.hp!.current < t.components.hp!.max) {
                    target_id = t.id;
                    selection.valid_hover = true;
                    break;
                }
                if (selection.active_mode === "follow" && t.id !== selection.selected_entities[0]) {
                    target_id = t.id;
                    selection.valid_hover = true;
                    break;
                }
            }
        }

        if (selection.active_mode === "go") {
            selection.valid_hover = true;
        }

        if (!input.pressed.has("Mouse2")) return;

        queue.commands.push({
            action: "issue_order",
            payload: {
                unit_ids: [...selection.selected_entities],
                target_id,
                x,
                y,
                mode: selection.active_mode,
            },
        });
    }
}
