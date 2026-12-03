import { type system_type } from "../02_engine/tick_engine";
import { get_entity_center } from "../03_helpers/math/geometry";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_missing, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { enqueue_registered_event } from "../06_events/event_registry";

export const death_system: system_type = {
    update(manager) {
        const command_queues = manager.query(["command_queue"]);
        const no_command_queue = is(command_queues.length, "equal_to", 0);
        if (no_command_queue) {
            return;
        }
        const command_queue = command_queues[0].components.command_queue;
        if (is_missing(command_queue)) {
            return;
        }
        const event_queues = manager.query(["event_queue"]);
        let event_queue = null;
        const event_queue_exists = is(event_queues.length, "larger_than", 0);
        if (event_queue_exists) {
            event_queue = event_queues[0].components.event_queue;
        }
        const units = manager.query(["hp"]);
        for (const unit of units) {
            const unit_has_died = unit_is_dead(unit);
            if (not(unit_has_died)) {
                continue;
            }
            const death_already_processed = not(is_missing(unit, "components.dead"));
            if (death_already_processed) {
                continue;
            }
            unit.components.dead = {
                is_dead: true,
            };
            if (not(is_missing(event_queue))) {
                let center = { x: 0, y: 0 };
                const unit_has_location = not(is_missing(unit, "components.location"));
                if (unit_has_location) {
                    center = get_entity_center(unit);
                }
                const team_id = get_property(unit, "components.team.id");
                const payload: Record<string, unknown> = {
                    entity_id: unit.id,
                    x: center.x,
                    y: center.y,
                };
                if (is_string(team_id)) {
                    payload.team_id = team_id;
                }
                enqueue_registered_event(event_queue, {
                    type: "unit_died",
                    payload,
                });
            }
            command_queue.commands.push({
                action: "destroy_entity",
                payload: { id: unit.id },
            });
        }
    },
};
