import type { command_handler_type } from "./command_handler";
import type { entity_type } from "../01_types/entity";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import type { word_grid_player_id_type } from "../01_types/wordgrid/word_grid_types";
import type { ability_cinema_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { get_word_grid, get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { find_champion_move } from "../07_data/word_grid_moves";
import { can_pay_mana, pay_mana } from "../03_helpers/wordgrid/mana_cost";
import { find_word_placement } from "../03_helpers/wordgrid/find_word_placement";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";
import { word_grid_card_w } from "../03_helpers/wordgrid/word_grid_hud";

export type use_word_grid_move_command_type = command_handler_type;

function other_player(id: word_grid_player_id_type): word_grid_player_id_type {
    return id === "p1" ? "p2" : "p1";
}

function shuffle_copy<T>(items: readonly T[], rng: rng_definition): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }
    return out;
}

function pick_ally_word(manager: entity_manager_definition, player_id: word_grid_player_id_type, rng: rng_definition) {
    const champs = get_word_grid_champions(manager)
        .map((e) => e.components.word_grid_champion!)
        .filter((c) => c.player_id === player_id);
    const grid = get_word_grid(manager);
    if (!grid) return null;
    for (const champ of shuffle_copy(champs, rng)) {
        for (const word of shuffle_copy(champ.liked_words, rng)) {
            const path = find_word_placement(grid.cells, word);
            if (path) return { champ, word, path };
        }
    }
    return null;
}

export const use_word_grid_move_command: use_word_grid_move_command_type = {
    execute(manager, rng, _tick, payload) {
        const grid = get_word_grid(manager);
        if (!grid || grid.winner || grid.resolve || grid.bounce) return;
        if (!payload) return;

        const champion_id = payload.champion_id;
        const move_id = payload.move_id;
        const target_champion_id = payload.target_champion_id;
        if (typeof champion_id !== "string" || typeof move_id !== "string") return;

        const champs = get_word_grid_champions(manager);
        const caster_ent = champs.find((e) => e.components.word_grid_champion!.champion_id === champion_id);
        if (!caster_ent) return;
        const caster = caster_ent.components.word_grid_champion!;
        if (caster.player_id !== grid.current_player_id) return;

        const move = find_champion_move(caster.name, move_id);
        if (!move) return;
        if (!can_pay_mana(caster.mana, move.cost)) {
            grid.status_text = "Not enough mana";
            grid.pending_move = null;
            return;
        }

        let target_ent: entity_type | undefined;
        if (move.target !== "none") {
            if (typeof target_champion_id !== "string") {
                grid.status_text = "Choose a target";
                return;
            }
            target_ent = champs.find((e) => e.components.word_grid_champion!.champion_id === target_champion_id);
            if (!target_ent) return;
            const target = target_ent.components.word_grid_champion!;
            if (move.target === "enemyChampion" && target.player_id === caster.player_id) {
                return;
            }
            if (move.target === "allyChampion" && target.player_id !== caster.player_id) {
                return;
            }
        }

        const auto_word = move.effects.some((e) => e.kind === "autoResolve") ? pick_ally_word(manager, caster.player_id, rng) : null;
        if (move.effects.some((e) => e.kind === "autoResolve") && !auto_word) {
            grid.status_text = "No ally word on the grid";
            grid.pending_move = null;
            return;
        }

        const spent = pay_mana(caster.mana, move.cost, rng);
        grid.pending_move = null;
        const foe = other_player(caster.player_id);
        const notes: string[] = [];
        const events = get_event_queue(manager);
        const commands = get_command_queue(manager);
        if (!events || !commands) return;

        const spent_chips = (Object.keys(spent) as (keyof typeof spent)[]).flatMap((color) =>
            Array.from({ length: spent[color] }, () => color),
        );
        const foe_ent = champs.find((e) => e.components.word_grid_champion!.player_id === foe);
        const foe_loc = foe_ent?.components.location;
        const impact_points = foe_loc ? [{ x: foe_loc.x.value + word_grid_card_w / 2, y: foe_loc.y.value - 24 }] : [];

        const cinema: ability_cinema_payload_type = {
            caster_champion_id: caster.champion_id,
            caster_name: caster.name,
            caster_player_id: caster.player_id,
            move_name: move.name,
            effect_text: `${caster.name} ${move.name}`,
            spent_chips,
            is_damage: move.effects.some((e) => e.kind === "damageLp" || e.kind === "percentLp"),
            impact_points,
        };

        enqueue_registered_event(events, {
            type: "ability_cast_started",
            payload: cinema,
        });

        for (const effect of move.effects) {
            if (effect.kind === "damageLp") {
                notes.push(`-${effect.amount} LP`);
                enqueue_command(commands, {
                    action: "damage_player",
                    payload: { player_id: foe, amount: effect.amount },
                });
            } else if (effect.kind === "percentLp") {
                const dmg = Math.ceil(grid.life_points[foe] * effect.portion);
                notes.push(`-${dmg} LP`);
                enqueue_command(commands, {
                    action: "damage_player",
                    payload: { player_id: foe, amount: dmg },
                });
            } else if (effect.kind === "healLp") {
                notes.push(`+${effect.amount} LP`);
                enqueue_command(commands, {
                    action: "heal_player",
                    payload: { player_id: caster.player_id, amount: effect.amount },
                });
            } else if (effect.kind === "stripMana" && target_ent) {
                enqueue_command(commands, {
                    action: "strip_mana",
                    payload: {
                        champion_id: target_ent.components.word_grid_champion!.champion_id,
                        amount: effect.amount,
                    },
                });
            } else if (effect.kind === "stealMana" && target_ent) {
                enqueue_command(commands, {
                    action: "steal_mana",
                    payload: {
                        from_champion_id: target_ent.components.word_grid_champion!.champion_id,
                        to_champion_id: caster.champion_id,
                        amount: effect.amount,
                    },
                });
            } else if (effect.kind === "grantMana" && target_ent) {
                enqueue_command(commands, {
                    action: "grant_mana",
                    payload: {
                        champion_id: target_ent.components.word_grid_champion!.champion_id,
                        amount: effect.amount,
                    },
                });
            } else if (effect.kind === "autoResolve" && auto_word) {
                enqueue_command(commands, {
                    action: "auto_resolve_word",
                    payload: {
                        champion_id: auto_word.champ.champion_id,
                        word: auto_word.word,
                        path: auto_word.path,
                    },
                });
            }
        }

        cinema.effect_text = notes.length > 0 ? notes.join("   ") : cinema.effect_text;
        if (!cinema.is_damage) {
            enqueue_command(commands, {
                action: "present_ability_effect",
                payload: cinema,
            });
        }
        if (auto_word) {
            enqueue_command(commands, { action: "start_word_resolve_cinema" });
        }
        grid.status_text = `${caster.name} is casting ${move.name}!!!`;
    },
};
