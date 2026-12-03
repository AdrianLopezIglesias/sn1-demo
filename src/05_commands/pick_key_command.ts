import type { command_handler_type } from "./command_handler";
import type { board_game_key_id_type } from "../01_types/boardgame/dungeon_door_types";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { champion_has_key } from "../03_helpers/boardgame/dungeon_doors";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

export type pick_key_command_type = command_handler_type;

export const pick_key_command: pick_key_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const champion_id = payload.champion_id;
        const piece_id = payload.piece_id;
        if (typeof champion_id !== "string") return;
        if (typeof piece_id !== "number") return;

        const champ = find_champion(manager, champion_id);
        if (!champ || champ.life_points <= 0) return;
        const piece_ent = manager.get(piece_id);
        const piece = piece_ent?.components.board_game_piece;
        if (!piece || piece.piece_type !== "key_chip" || !piece.key_id) return;
        if (champion_has_key(champ, piece.key_id as board_game_key_id_type)) return;

        champ.keys.push(piece.key_id);

        const commands = get_command_queue(manager);
        if (!commands) return;
        enqueue_command(commands, {
            action: "destroy_entity",
            payload: { id: piece_id },
        });
    },
};
