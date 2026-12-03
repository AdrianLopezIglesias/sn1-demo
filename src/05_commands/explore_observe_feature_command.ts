import type { command_handler_type } from "./command_handler";
import { get_explore_session, set_selected_section_id } from "../03_helpers/boardgame/explore_session";
import { set_observed_feature } from "../03_helpers/boardgame/explore_feature";
import { apply_observed_explore_inspect, show_explore_room_cards } from "../03_helpers/boardgame/explore_cards";
import { begin_explore_room_card_swap } from "../03_helpers/boardgame/explore_room_card_swap";

export type explore_observe_feature_command_type = command_handler_type;

export const explore_observe_feature_command: explore_observe_feature_command_type = {
    execute(manager, _rng, _tick, payload) {
        const session = get_explore_session(manager);
        if (!session || session.lost) return;
        if (!payload || payload.kind == null) {
            begin_explore_room_card_swap(manager, null);
            set_observed_feature(manager, null);
            set_selected_section_id(manager, null);
            return;
        }
        const kind = payload.kind;
        if (kind === "item") {
            if (typeof payload.piece_id !== "number") return;
            const section_id = manager.get(payload.piece_id)?.components.board_game_piece?.section_id;
            if (typeof section_id === "string") {
                begin_explore_room_card_swap(manager, section_id);
                show_explore_room_cards(manager, section_id);
            }
            set_observed_feature(manager, { kind: "item", piece_id: payload.piece_id });
            apply_observed_explore_inspect(manager);
            return;
        }
        if (kind === "room") {
            if (typeof payload.section_id !== "string") return;
            begin_explore_room_card_swap(manager, payload.section_id);
            set_selected_section_id(manager, payload.section_id);
            set_observed_feature(manager, {
                kind: "room",
                section_id: payload.section_id,
            });
            return;
        }
        if (kind === "toll" || kind === "fountain") {
            if (typeof payload.section_id !== "string") return;
            begin_explore_room_card_swap(manager, payload.section_id);
            show_explore_room_cards(manager, payload.section_id);
            set_observed_feature(manager, {
                kind,
                section_id: payload.section_id,
            });
            apply_observed_explore_inspect(manager);
        }
    },
};
