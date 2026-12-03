import type { command_handler_type } from "./command_handler";
import {
    explorer_screen_point,
    find_explorer_inventory,
    find_explorer_marker,
    get_explore_session,
    is_start_fountain_room,
} from "../03_helpers/boardgame/explore_session";
import { set_observed_feature } from "../03_helpers/boardgame/explore_feature";
import { retarget_explore_item_card } from "../03_helpers/boardgame/explore_cards";
import { place_explore_item_in_room } from "../03_helpers/boardgame/explore_item_floor";
import { apply_fountain_in_room } from "../03_helpers/boardgame/explore_challenge";
import { any_vital_depleted, clamp_vitals_to_max, mark_explore_lost } from "../03_helpers/boardgame/explore_vitals";
import { is_explore_diamond } from "../07_data/explore_item_catalog";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type explore_leave_item_command_type = command_handler_type;

export const explore_leave_item_command: explore_leave_item_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload) return;
        const session = get_explore_session(manager);
        if (!session || session.lost) return;
        const inventory = find_explorer_inventory(manager);
        const marker = find_explorer_marker(manager);
        const here_id = marker?.components.board_game_piece?.section_id;
        if (!inventory || !here_id) return;

        let index = typeof payload.index === "number" ? payload.index : -1;
        if (typeof payload.piece_id === "number") {
            index = inventory.items.findIndex((item) => item.piece_id === payload.piece_id);
        }
        if (index < 0) return;
        const held = inventory.items[index];
        if (!held) return;
        const item_ent = manager.get(held.piece_id);
        if (!item_ent?.components.explore_item) return;

        if (is_explore_diamond(held.item_id) && is_start_fountain_room(manager, here_id)) {
            set_observed_feature(manager, null);
            inventory.items.splice(index, 1);
            manager.destroy(held.piece_id);
            session.banked_score += 1;
            session.status_text = `Banked a Diamond (${session.banked_score}/${session.score_target}).`;
            const events = get_event_queue(manager);
            const point = explorer_screen_point(manager);
            if (events) {
                enqueue_registered_event(events, {
                    type: "message_prompt",
                    payload: {
                        text: `+1 Diamond`,
                        kind: "heal",
                        x: point?.x,
                        y: point?.y,
                    },
                });
            }
            clamp_vitals_to_max(manager);
            apply_fountain_in_room(manager, here_id);
            if (any_vital_depleted(manager)) {
                mark_explore_lost(manager, "A vital bar hit 0. You are lost.");
            }
            return;
        }

        if (!place_explore_item_in_room(manager, item_ent, here_id, rng)) return;

        set_observed_feature(manager, null);
        retarget_explore_item_card(manager, held.piece_id, "selected_room", "vertical", here_id);
        inventory.items.splice(index, 1);
        clamp_vitals_to_max(manager);
        apply_fountain_in_room(manager, here_id);
        session.status_text = `Left ${held.name} in the room.`;
        if (any_vital_depleted(manager)) {
            mark_explore_lost(manager, "A vital bar hit 0. You are lost.");
        }
    },
};
