import type { command_handler_type } from "./command_handler";
import type { board_game_actor_id_type, board_game_section_type } from "../01_types/boardgame/board_game_types";
import { evaluate_drop } from "../03_helpers/boardgame/evaluate_drop";
import { boardgame001_rules } from "../07_data/boardgame001_rules";
import { get_match_flow } from "../03_helpers/boardgame/match_flow";
import { palette_from_entity } from "../03_helpers/boardgame/piece_color";
import { spawn_seismic_wave } from "../08_spwaners/spawn_seismic_wave";
import { champion_by_home_section } from "../03_helpers/boardgame/get_board_game_combat";
import { enqueue_command_next, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

/**
 * Place / reassign a boardgame piece to a section.
 * travel: keep world pos (pull moves). harvest_fx: enqueue harvest_started.
 */
export const place_board_game_piece_command: command_handler_type = {
    execute(manager, rng, tick, payload) {
        if (!payload) return;

        const piece_id = payload.piece_id;
        const section_id = payload.section_id;
        if (typeof piece_id !== "number" || typeof section_id !== "string") return;

        const piece_ent = manager.get(piece_id);
        const piece = piece_ent?.components.board_game_piece;
        const loc = piece_ent?.components.location;
        if (!piece || !loc) return;

        let from_section_type: board_game_section_type | undefined;
        let to_section_type: board_game_section_type | undefined;
        let to_center: { x: number; y: number } | undefined;

        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.section_id === piece.section_id) {
                from_section_type = s.section_type;
            }
            if (s.section_id === section_id) {
                to_section_type = s.section_type;
                to_center = s.center;
            }
        }
        if (!from_section_type || !to_section_type || !to_center) return;

        if (payload.skip_policy !== true) {
            const flow = get_match_flow(manager);
            const phase_id = flow?.phase_id ?? "main";
            const actor = (payload.actor as board_game_actor_id_type | undefined) ?? "system";
            const decision = evaluate_drop(
                {
                    piece_type: piece.piece_type,
                    from_section_type,
                    to_section_type,
                    phase_id,
                    actor,
                },
                boardgame001_rules,
            );
            if (!decision.ok) return;
        }

        const prev_section_id = piece.section_id;
        const chip_x = loc.x.value;
        const chip_y = loc.y.value;
        const section_changed = prev_section_id !== section_id;

        piece.section_id = section_id;
        piece.is_selected = false;

        const travel = payload.travel === true;
        const dest_x = typeof payload.dest_x === "number" ? payload.dest_x : to_center.x;
        const dest_y = typeof payload.dest_y === "number" ? payload.dest_y : to_center.y;
        piece.assigned_destination = { x: dest_x, y: dest_y };
        if (!travel) {
            loc.x.set(dest_x);
            loc.y.set(dest_y);
            const rep = piece_ent.components.representation;
            if (rep) {
                rep.x = dest_x;
                rep.y = dest_y;
            }
        }

        if (piece_ent.components.levitating) {
            delete piece_ent.components.levitating;
        }

        if (section_changed && piece.piece_type === "mana_chip" && to_section_type === "champion_home" && piece.mana_color) {
            const champ = champion_by_home_section(manager, section_id);
            const commands = get_command_queue(manager);
            if (champ && champ.life_points > 0 && commands) {
                enqueue_command_next(commands, {
                    action: "pick_mana",
                    payload: {
                        champion_id: champ.champion_id,
                        mana_color: piece.mana_color,
                        piece_id,
                    },
                });
            }
        }

        if (section_changed && payload.harvest_fx === true) {
            const events = get_event_queue(manager);
            if (events) {
                enqueue_registered_event(events, {
                    type: "harvest_started",
                    payload: {
                        piece_id,
                        from_x: to_center.x,
                        from_y: to_center.y,
                        to_x: chip_x,
                        to_y: chip_y,
                        colors: palette_from_entity(piece_ent),
                    },
                });
            }
            return;
        }

        if (payload.fx === false) return;
        if (travel) return;
        if (to_section_type !== "settlement_slot") return;

        spawn_seismic_wave(manager, {
            x: to_center.x,
            y: to_center.y,
            tick,
            colors: palette_from_entity(piece_ent),
        });
    },
};
