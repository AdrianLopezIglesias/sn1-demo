import type {
    board_game_mana_color_type,
    board_game_mana_cost_type,
    board_game_move_def_type,
} from "../../01_types/boardgame/board_game_combat_types";
import type { champion_desire_next_kind_type, champion_goal_metadata_type } from "../../01_types/boardgame/champion_goal_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { find_board_game_move } from "../../07_data/boardgame001_moves";
import { build_travel_table, travel_first_step, travel_hops, type travel_table_type } from "./board_travel";
import { is_desire_move, score_move_benefit } from "./champion_desire_benefit";
import { champion_entities, other_board_game_player_id } from "./get_board_game_combat";
import { board_game_mana_colors } from "./mana_colors";
import { board_game_mana_held, can_pay_board_game_mana, champion_mana_cap } from "./mana_cost";
import { get_match_flow } from "./match_flow";
import { portal_destinations } from "./portal_travel";
import { section_neighbor_ids } from "./board_cells";
import { champion_marker_section_id, is_section_in_move_range, is_unlimited_move_range, walkable_neighbor_map } from "./section_range";

const max_plan_chips = 4;
const now_bias = 1.35;

export type board_chip_type = {
    id: number;
    color: board_game_mana_color_type;
    section_id: string;
};

export type desire_plan_type = {
    feasible: boolean;
    cost_ap: number;
    benefit: number;
    score: number;
    next_kind: champion_desire_next_kind_type;
    metadata: champion_goal_metadata_type;
};

type chip_need_type = {
    missing: Record<board_game_mana_color_type, number>;
    any_need: number;
};

function empty_missing(): Record<board_game_mana_color_type, number> {
    return { red: 0, green: 0, blue: 0, yellow: 0, purple: 0 };
}

export function mana_need(have: Record<board_game_mana_color_type, number>, cost: board_game_mana_cost_type): chip_need_type {
    const missing = empty_missing();
    let leftover = 0;
    for (const color of board_game_mana_colors) {
        const need = cost[color] ?? 0;
        const held = have[color] ?? 0;
        missing[color] = Math.max(0, need - held);
        leftover += Math.max(0, held - need);
    }
    return {
        missing,
        any_need: Math.max(0, (cost.any ?? 0) - leftover),
    };
}

export function merge_costs(a: board_game_mana_cost_type, b: board_game_mana_cost_type): board_game_mana_cost_type {
    const out: board_game_mana_cost_type = { ...a };
    for (const color of board_game_mana_colors) {
        const n = (a[color] ?? 0) + (b[color] ?? 0);
        if (n > 0) out[color] = n;
    }
    const any = (a.any ?? 0) + (b.any ?? 0);
    if (any > 0) out.any = any;
    return out;
}

export function list_board_chips(manager: entity_manager_definition): board_chip_type[] {
    const chips: board_chip_type[] = [];
    for (const e of manager.query(["board_game_piece"])) {
        const piece = e.components.board_game_piece!;
        if (!piece.mana_color) continue;
        if (piece.piece_type !== "mana_chip" && piece.piece_type !== "scenery") {
            continue;
        }
        chips.push({
            id: e.id,
            color: piece.mana_color,
            section_id: piece.section_id,
        });
    }
    return chips;
}

function pick_greedy_chips(
    table: travel_table_type,
    from_section: string,
    chips: board_chip_type[],
    need: chip_need_type,
    bank_held: number,
): board_chip_type[] | null {
    const used = new Set<number>();
    const picked: board_chip_type[] = [];
    let at = from_section;
    const take = (color: board_game_mana_color_type | "any", count: number): boolean => {
        for (let n = 0; n < count; n++) {
            let best: { chip: board_chip_type; hops: number } | null = null;
            for (const chip of chips) {
                if (used.has(chip.id)) continue;
                if (color !== "any" && chip.color !== color) continue;
                const hops = travel_hops(table, at, chip.section_id);
                if (hops == null) continue;
                if (!best || hops < best.hops) best = { chip, hops };
            }
            if (!best) return false;
            used.add(best.chip.id);
            picked.push(best.chip);
            at = best.chip.section_id;
        }
        return true;
    };
    for (const color of board_game_mana_colors) {
        if (!take(color, need.missing[color])) return null;
    }
    if (!take("any", need.any_need)) return null;
    if (picked.length > max_plan_chips) return null;
    if (bank_held + picked.length > champion_mana_cap()) return null;
    return picked;
}

function step_kind(manager: entity_manager_definition, from_id: string, step_id: string): "walk" | "portal" {
    const portals = portal_destinations(manager, from_id);
    if (!portals.includes(step_id)) return "walk";
    for (const e of manager.query(["board_game_section"])) {
        const section = e.components.board_game_section!;
        if (section.section_id !== from_id) continue;
        if (section_neighbor_ids(section).includes(step_id)) return "walk";
    }
    return "portal";
}

function path_cost_and_first(
    manager: entity_manager_definition,
    table: travel_table_type,
    from_section: string,
    chips: board_chip_type[],
    close_section: string | null,
): {
    cost: number;
    next_kind: champion_desire_next_kind_type;
    section_id?: string;
    mana_id?: number;
} | null {
    let at = from_section;
    let cost = 0;
    let next_kind: champion_desire_next_kind_type | null = null;
    let section_id: string | undefined;
    let mana_id: number | undefined;
    const note_step = (kind: champion_desire_next_kind_type, sid?: string, mid?: number) => {
        if (next_kind) return;
        next_kind = kind;
        section_id = sid;
        mana_id = mid;
    };
    for (const chip of chips) {
        const hops = travel_hops(table, at, chip.section_id);
        if (hops == null) return null;
        if (hops === 0) {
            note_step("pickMana", chip.section_id, chip.id);
        } else {
            const step = travel_first_step(table, at, chip.section_id);
            if (!step) return null;
            note_step(step_kind(manager, at, step), step);
        }
        cost += hops + 1;
        at = chip.section_id;
    }
    if (close_section) {
        const hops = travel_hops(table, at, close_section);
        if (hops == null) return null;
        if (hops > 0) {
            const step = travel_first_step(table, at, close_section);
            if (!step) return null;
            note_step(step_kind(manager, at, step), step);
        }
        cost += hops;
    }
    return { cost, next_kind: next_kind ?? "cast", section_id, mana_id };
}

function last_chip_section(from_section: string, chips: board_chip_type[]): string {
    return chips.length > 0 ? chips[chips.length - 1].section_id : from_section;
}

function best_cast_room(
    manager: entity_manager_definition,
    table: travel_table_type,
    from_section: string,
    target_section: string | null,
    range: number | undefined,
    champion_id?: string,
): string | null {
    if (target_section == null || is_unlimited_move_range(range)) return from_section;
    if (range === 0) return from_section;
    const rooms = [...walkable_neighbor_map(manager).keys()];
    let best: { id: string; hops: number } | null = null;
    for (const room of rooms) {
        if (!is_section_in_move_range(manager, room, target_section, range, champion_id)) continue;
        const hops = travel_hops(table, from_section, room);
        if (hops == null) continue;
        if (!best || hops < best.hops) best = { id: room, hops };
    }
    return best?.id ?? null;
}

function finish_plan(
    path: {
        cost: number;
        next_kind: champion_desire_next_kind_type;
        section_id?: string;
        mana_id?: number;
    },
    benefit: number,
    ap_left: number,
    extra_ap: number,
    meta: champion_goal_metadata_type,
): desire_plan_type {
    const cost_ap = path.cost + extra_ap + 1;
    const biased = cost_ap <= ap_left ? benefit * now_bias : benefit;
    const next_kind = path.next_kind;
    return {
        feasible: true,
        cost_ap,
        benefit,
        score: biased / Math.max(cost_ap, 1),
        next_kind,
        metadata: {
            ...meta,
            next_kind,
            mana_id: path.mana_id,
            section_id: path.section_id ?? meta.section_id,
        },
    };
}

function infeasible(): desire_plan_type {
    return {
        feasible: false,
        cost_ap: 0,
        benefit: 0,
        score: 0,
        next_kind: "end_turn",
        metadata: { next_kind: "end_turn" },
    };
}

function plan_walk_line(
    manager: entity_manager_definition,
    table: travel_table_type,
    chips: board_chip_type[],
    champ: board_game_champion_component_type,
    from_section: string,
    cost: board_game_mana_cost_type,
    close_section: string | null,
    benefit: number,
    ap_left: number,
    meta: champion_goal_metadata_type,
    extra_ap = 0,
): desire_plan_type | null {
    const need = mana_need(champ.mana, cost);
    const picked = pick_greedy_chips(table, from_section, chips, need, board_game_mana_held(champ.mana));
    if (!picked) return null;
    const after = last_chip_section(from_section, picked);
    const dest =
        close_section == null
            ? after
            : best_cast_room(manager, table, after, close_section, undefined, champ.champion_id) == after
              ? after
              : close_section;
    const path = path_cost_and_first(manager, table, from_section, picked, dest === after ? null : dest);
    if (!path) return null;
    return finish_plan(path, benefit, ap_left, extra_ap, meta);
}

export function plan_desire_move(
    manager: entity_manager_definition,
    table: travel_table_type,
    chips: board_chip_type[],
    champ: board_game_champion_component_type,
    move: board_game_move_def_type,
    target:
        | { kind: "champion"; champion_id: string; section_id: string }
        | { kind: "player"; player_id: string }
        | { kind: "self" }
        | { kind: "champions"; champion_ids: string[]; section_ids: string[] },
): desire_plan_type {
    const from_section = champion_marker_section_id(manager, champ.champion_id);
    if (!from_section) return infeasible();
    const flow = get_match_flow(manager);
    const ap_left = flow?.action_points ?? 0;
    const benefit = score_move_benefit(
        manager,
        champ,
        move,
        target.kind === "champion"
            ? { kind: "champion", champion_id: target.champion_id }
            : target.kind === "player"
              ? { kind: "player", player_id: target.player_id }
              : target.kind === "self"
                ? { kind: "self" }
                : { kind: "champions", champion_ids: target.champion_ids },
    );
    if (benefit <= 0) return infeasible();

    const target_section = target.kind === "champion" ? target.section_id : target.kind === "self" ? from_section : null;
    const meta: champion_goal_metadata_type = {
        move_id: move.move_id,
        target_champion_id: target.kind === "champion" ? target.champion_id : undefined,
        target_section_id: target.kind === "champion" ? target.section_id : undefined,
    };

    const close_for_range = (from: string): string | null => {
        if (target.kind === "player" || is_unlimited_move_range(move.range)) {
            return from;
        }
        if (target.kind === "self") return from;
        if (target.kind === "champions") {
            return best_room_for_many(manager, table, from, target.section_ids, move.range, champ.champion_id);
        }
        if (!target_section) return from;
        return best_cast_room(manager, table, from, target_section, move.range, champ.champion_id);
    };

    const walk_plan = plan_line(manager, table, chips, champ, from_section, move.cost, close_for_range, benefit, ap_left, meta, 0, "cast");
    let best = walk_plan;

    const rift = transport_tool_for(champ);
    if (rift && target.kind !== "player" && !is_unlimited_move_range(move.range)) {
        const combined = merge_costs(move.cost, rift.cost);
        const teleport_to =
            target.kind === "champion"
                ? target.section_id
                : target.kind === "champions"
                  ? best_room_for_many(manager, table, from_section, target.section_ids, move.range, champ.champion_id)
                  : from_section;
        const can_teleport =
            !rift.require_mana_color ||
            (!!teleport_to && chips.some((chip) => chip.section_id === teleport_to && chip.color === rift.require_mana_color));
        if (can_teleport) {
            const rift_plan = plan_line(
                manager,
                table,
                chips,
                champ,
                from_section,
                combined,
                (after) => after,
                benefit,
                ap_left,
                { ...meta, target_section_id: teleport_to ?? undefined },
                1,
                "cast",
                rift.move_id,
            );
            best = cheaper_plan(best, rift_plan);
        }
    }

    const corruption = find_board_game_move("onn_corruption");
    if (corruption && champ.move_ids.includes(corruption.move_id) && mana_need(champ.mana, move.cost).missing.purple > 0) {
        const reduced = { ...move.cost };
        reduced.purple = Math.max(0, (reduced.purple ?? 0) - 1);
        if ((reduced.purple ?? 0) === 0) delete reduced.purple;
        const with_yellow = merge_costs(reduced, corruption.cost);
        const convert_plan = plan_line(
            manager,
            table,
            chips,
            champ,
            from_section,
            with_yellow,
            close_for_range,
            benefit,
            ap_left,
            meta,
            1,
            "cast",
        );
        const before = best;
        best = cheaper_plan(best, convert_plan);
        if (best && best === convert_plan && convert_plan !== before && can_pay_board_game_mana(champ.mana, corruption.cost)) {
            best.next_kind = "cast";
            best.metadata.next_kind = "cast";
            best.metadata.move_id = corruption.move_id;
        }
    }

    return best ?? infeasible();
}

function plan_line(
    manager: entity_manager_definition,
    table: travel_table_type,
    chips: board_chip_type[],
    champ: board_game_champion_component_type,
    from_section: string,
    cost: board_game_mana_cost_type,
    close_for_range: (after: string) => string | null,
    benefit: number,
    ap_left: number,
    meta: champion_goal_metadata_type,
    extra_ap: number,
    ready_kind: champion_desire_next_kind_type,
    tool_move_id?: string,
): desire_plan_type | null {
    const need = mana_need(champ.mana, cost);
    const picked = pick_greedy_chips(table, from_section, chips, need, board_game_mana_held(champ.mana));
    if (!picked) return null;
    const after = last_chip_section(from_section, picked);
    const close_section = close_for_range(after);
    if (close_section == null) return null;
    const path = path_cost_and_first(manager, table, from_section, picked, after === close_section ? null : close_section);
    if (!path) return null;
    const with_dest = {
        ...meta,
        target_section_id: meta.target_section_id ?? close_section,
    };
    const finished = finish_plan(path, benefit, ap_left, extra_ap, with_dest);
    if (finished.next_kind === "cast" && tool_move_id) {
        finished.metadata.move_id = tool_move_id;
        finished.metadata.next_kind = "cast";
        finished.next_kind = "cast";
    } else if (finished.next_kind === "cast") {
        finished.metadata.next_kind = ready_kind;
        finished.next_kind = ready_kind;
    }
    return finished;
}

function cheaper_plan(a: desire_plan_type | null, b: desire_plan_type | null): desire_plan_type | null {
    if (!a || !a.feasible) return b;
    if (!b || !b.feasible) return a;
    if (b.cost_ap < a.cost_ap) return b;
    if (b.cost_ap === a.cost_ap && b.score > a.score) return b;
    return a;
}

function best_room_for_many(
    manager: entity_manager_definition,
    table: travel_table_type,
    from_section: string,
    target_sections: string[],
    range: number | undefined,
    champion_id?: string,
): string | null {
    if (is_unlimited_move_range(range) || target_sections.length === 0) {
        return from_section;
    }
    const rooms = [...walkable_neighbor_map(manager).keys()];
    let best: { id: string; hits: number; hops: number } | null = null;
    for (const room of rooms) {
        let hits = 0;
        for (const target of target_sections) {
            if (is_section_in_move_range(manager, room, target, range, champion_id)) {
                hits += 1;
            }
        }
        if (hits === 0) continue;
        const hops = travel_hops(table, from_section, room);
        if (hops == null) continue;
        if (!best || hits > best.hits || (hits === best.hits && hops < best.hops)) {
            best = { id: room, hits, hops };
        }
    }
    return best?.id ?? null;
}

export function list_desire_targets(
    manager: entity_manager_definition,
    champ: board_game_champion_component_type,
    move: board_game_move_def_type,
): Array<
    | { kind: "champion"; champion_id: string; section_id: string }
    | { kind: "player"; player_id: string }
    | { kind: "self" }
    | { kind: "champions"; champion_ids: string[]; section_ids: string[] }
> {
    const living = champion_entities(manager)
        .map((e) => e.components.board_game_champion!)
        .filter((c) => c.life_points > 0);
    const section_of = (id: string) => champion_marker_section_id(manager, id);
    const enemies = living.filter((c) => c.player_id !== champ.player_id);
    const allies = living.filter((c) => c.player_id === champ.player_id && c.champion_id !== champ.champion_id);
    const as_champ = (c: board_game_champion_component_type) => {
        const section_id = section_of(c.champion_id);
        if (!section_id) return null;
        return {
            kind: "champion" as const,
            champion_id: c.champion_id,
            section_id,
        };
    };
    if (move.target === "rival") {
        const foe = other_board_game_player_id(manager, champ.player_id);
        return foe ? [{ kind: "player", player_id: foe }] : [];
    }
    if (move.target === "self") return [{ kind: "self" }];
    if (move.target === "allEnemies") {
        const packed = enemies.map(as_champ).filter((v): v is NonNullable<typeof v> => !!v);
        if (packed.length === 0) return [];
        return [
            {
                kind: "champions",
                champion_ids: packed.map((p) => p.champion_id),
                section_ids: packed.map((p) => p.section_id),
            },
        ];
    }
    if (move.target === "weakestEnemy" || move.target === "randomEnemy") {
        return enemies.map(as_champ).filter((v): v is NonNullable<typeof v> => !!v);
    }
    if (move.target === "weakestAlly" || move.target === "targetAlly") {
        const pool = [champ, ...allies];
        return pool.map(as_champ).filter((v): v is NonNullable<typeof v> => !!v);
    }
    if (move.target === "targetEnemy") {
        return enemies.map(as_champ).filter((v): v is NonNullable<typeof v> => !!v);
    }
    if (move.target === "targetMapLocation") return [];
    return living.map(as_champ).filter((v): v is NonNullable<typeof v> => !!v);
}

function transport_tool_for(champ: board_game_champion_component_type): board_game_move_def_type | undefined {
    for (const id of champ.move_ids) {
        const tool = find_board_game_move(id);
        if (!tool || tool.role !== "tool") continue;
        if (tool.effects.some((effect) => effect.kind === "transportChampion")) {
            return tool;
        }
    }
    return undefined;
}

export function desire_moves_for(champ: board_game_champion_component_type): board_game_move_def_type[] {
    const moves: board_game_move_def_type[] = [];
    for (const id of champ.move_ids) {
        const move = find_board_game_move(id);
        if (move && is_desire_move(move)) moves.push(move);
    }
    return moves;
}

let travel_cache: { key: string; table: travel_table_type } | null = null;

export function travel_table_for(manager: entity_manager_definition, tick: number, champion_id?: string): travel_table_type {
    const key = `${tick}:${champion_id ?? ""}`;
    if (travel_cache && travel_cache.key === key) return travel_cache.table;
    const table = build_travel_table(manager, champion_id);
    travel_cache = { key, table };
    return table;
}

export function plan_to_metadata(plan: desire_plan_type): champion_goal_metadata_type {
    return plan.metadata;
}
