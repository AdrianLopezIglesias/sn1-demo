import type {
    board_game_status_id_type,
    board_game_status_instance_type,
    board_game_status_polarity_type,
} from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { rng_definition } from "../../02_engine/rng";

const status_polarity_by_id: Record<board_game_status_id_type, board_game_status_polarity_type> = {
    injured: "debuff",
    poison: "debuff",
    haste: "buff",
};

const status_decay_chance_by_id: Record<board_game_status_id_type, number> = {
    injured: 0.65,
    poison: 0.4,
    haste: 0.4,
};

export function status_polarity(status_id: board_game_status_id_type): board_game_status_polarity_type {
    return status_polarity_by_id[status_id] ?? "debuff";
}

export function is_debuff_status(status_id: board_game_status_id_type): boolean {
    return status_polarity(status_id) === "debuff";
}

export function status_decay_chance(status_id: board_game_status_id_type): number {
    return status_decay_chance_by_id[status_id] ?? 0.4;
}

export function poison_damage_for(champ: board_game_champion_component_type): number {
    let amount = 0;
    for (const status of champ.statuses) {
        if (status.status_id === "poison") amount += status.level;
    }
    return amount;
}

export function apply_or_stack_status(
    champ: board_game_champion_component_type,
    status_id: board_game_status_id_type,
    level: number,
    since_turn: number,
    duration_turns = 0,
): board_game_status_instance_type {
    const existing = champ.statuses.find((s) => s.status_id === status_id);
    if (existing) {
        existing.level += level;
        return existing;
    }
    const created: board_game_status_instance_type = {
        status_id,
        level,
        since_turn,
        duration_turns,
    };
    champ.statuses.push(created);
    return created;
}

export function tick_champion_statuses(champ: board_game_champion_component_type, rng?: rng_definition): { poison_damage: number } {
    const poison_damage = poison_damage_for(champ);
    if (rng) {
        champ.statuses = champ.statuses
            .map((s) => {
                const chance = status_decay_chance(s.status_id);
                if (rng.generate(0, 1) < chance) {
                    return { ...s, level: s.level - 1 };
                }
                return s;
            })
            .filter((s) => s.level > 0);
    }
    return { poison_damage };
}

export function status_ap_delta(champ: board_game_champion_component_type): number {
    let delta = 0;
    for (const s of champ.statuses) {
        if (s.status_id === "injured") delta -= s.level;
        if (s.status_id === "haste") delta += s.level;
    }
    return delta;
}

export function effective_ap(champ: board_game_champion_component_type): number {
    return Math.max(1, champ.base_ap + status_ap_delta(champ));
}

export function remove_random_status_levels(
    champ: board_game_champion_component_type,
    polarity: board_game_status_polarity_type,
    levels: number,
    rng: rng_definition,
): board_game_status_instance_type | null {
    const matches = champ.statuses.filter((s) => status_polarity(s.status_id) === polarity);
    if (matches.length === 0 || levels <= 0) return null;
    const pick = matches[rng.generate_int(0, matches.length - 1)];
    pick.level -= levels;
    if (pick.level <= 0) {
        champ.statuses = champ.statuses.filter((s) => s !== pick);
        return { ...pick, level: 0 };
    }
    return pick;
}
