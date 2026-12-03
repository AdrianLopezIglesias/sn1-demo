import type { event_handler_type } from "./event_handler";
import { cinema_explore_room_cards_ticks } from "../03_helpers/dispatch/cinema_timing";
import { exit_room_cards } from "../03_helpers/boardgame/explore_cards";

export const explore_room_cards_swap_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: cinema_explore_room_cards_ticks,
    handle(manager) {
        exit_room_cards(manager);
    },
};
