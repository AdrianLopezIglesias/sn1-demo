import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import {
    explorer_screen_point,
    find_explorer_marker,
    get_explore_session,
    set_selected_section_id,
} from "../03_helpers/boardgame/explore_session";
import {
    apply_fountain_in_room,
    challenge_toll_text,
    find_challenge,
    fountain_restore_text,
    resolve_challenge_toll,
} from "../03_helpers/boardgame/explore_challenge";
import { any_vital_depleted, mark_explore_lost, pay_vital_toll } from "../03_helpers/boardgame/explore_vitals";
import { is_room_blackmask, refresh_explore_reveal } from "../03_helpers/boardgame/explore_reveal";
import { set_observed_feature } from "../03_helpers/boardgame/explore_feature";
import { begin_explore_room_card_swap } from "../03_helpers/boardgame/explore_room_card_swap";
import { get_room_theme } from "../07_data/room_theme_catalog";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type explore_move_command_type = command_handler_type;

export const explore_move_command: explore_move_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const section_id = payload.section_id;
        if (typeof section_id !== "string") return;

        const session = get_explore_session(manager);
        if (!session || session.lost) return;

        const marker = find_explorer_marker(manager);
        const piece = marker?.components.board_game_piece;
        if (!marker || !piece || !marker.components.location) return;

        let center: { x: number; y: number } | null = null;
        let title = "a room";
        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.section_id !== section_id || s.kind !== "chamber") continue;
            center = s.center;
            if (s.theme_id) title = get_room_theme(s.theme_id).title;
            break;
        }
        if (!center) return;
        if (is_room_blackmask(manager, section_id)) return;

        set_observed_feature(manager, null);
        begin_explore_room_card_swap(manager, section_id);
        piece.section_id = section_id;
        set_selected_section_id(manager, section_id);
        const dest_x = typeof payload.x === "number" ? payload.x : center.x;
        const dest_y = typeof payload.y === "number" ? payload.y : center.y;
        piece.assigned_destination = { x: dest_x, y: dest_y };
        refresh_explore_reveal(manager);

        const challenge = find_challenge(manager, section_id);
        if (challenge) {
            const toll = resolve_challenge_toll(challenge);
            if (toll) {
                for (const part of toll.tolls) {
                    pay_vital_toll(manager, part.color, part.amount);
                    enqueue_explore_vital_message(manager, {
                        text: `-${part.amount}${part.color[0]!.toUpperCase()}`,
                        kind: "hit",
                    });
                }
                session.status_text = `Endured ${challenge_toll_text(challenge)} in ${title}.`;
                if (any_vital_depleted(manager)) {
                    mark_explore_lost(manager, "A vital bar hit 0. You are lost.");
                }
                return;
            }
        }

        const fountain = apply_fountain_in_room(manager, section_id);
        if (fountain) {
            session.status_text = `Fountain ${fountain_restore_text(fountain)} in ${title}.`;
            enqueue_explore_vital_message(manager, {
                text: `+ ${fountain_restore_text(fountain)}`,
                kind: "heal",
            });
            return;
        }

        session.status_text = `Entered ${title}.`;
    },
};

function enqueue_explore_vital_message(manager: entity_manager_definition, payload: { text: string; kind: "hit" | "heal" }): void {
    const events = get_event_queue(manager);
    if (!events) return;
    const point = explorer_screen_point(manager);
    enqueue_registered_event(events, {
        type: "message_prompt",
        payload: {
            text: payload.text,
            kind: payload.kind,
            x: point?.x,
            y: point?.y,
        },
    });
}
