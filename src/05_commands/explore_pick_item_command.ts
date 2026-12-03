import type { command_handler_type } from "./command_handler";
import { can_carry, find_explorer_inventory, find_explorer_marker, get_explore_session } from "../03_helpers/boardgame/explore_session";
import { set_observed_feature } from "../03_helpers/boardgame/explore_feature";
import { retarget_explore_item_card } from "../03_helpers/boardgame/explore_cards";
import { apply_fountain_in_room } from "../03_helpers/boardgame/explore_challenge";
import { any_vital_depleted, clamp_vitals_to_max, mark_explore_lost } from "../03_helpers/boardgame/explore_vitals";

export type explore_pick_item_command_type = command_handler_type;

export const explore_pick_item_command: explore_pick_item_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const piece_id = payload.piece_id;
        if (typeof piece_id !== "number") return;

        const item_ent = manager.get(piece_id);
        const item = item_ent?.components.explore_item;
        const piece = item_ent?.components.board_game_piece;
        if (!item_ent || !item || !piece || item.stowed) return;

        const session = get_explore_session(manager);
        if (!session || session.lost) return;
        const marker = find_explorer_marker(manager);
        const here_id = marker?.components.board_game_piece?.section_id;
        if (!here_id || piece.section_id !== here_id) return;

        const inventory = find_explorer_inventory(manager);
        if (!inventory) return;
        if (!can_carry(inventory, item.size)) {
            session.status_text = `${item.name} is too heavy (${item.size}).`;
            return;
        }

        set_observed_feature(manager, null);
        item.stowed = true;
        piece.can_pick = false;
        inventory.items.push({
            item_id: item.item_id,
            name: item.name,
            size: item.size,
            piece_id,
            vital_mods: item.vital_mods,
            carry_weight: item.carry_weight,
        });
        retarget_explore_item_card(manager, piece_id, "bag", "vertical", null);
        clamp_vitals_to_max(manager);
        apply_fountain_in_room(manager, here_id);
        session.status_text = `Picked ${item.name} (${item.size}).`;
        if (any_vital_depleted(manager)) {
            mark_explore_lost(manager, "A vital bar hit 0. You are lost.");
        }
    },
};
