import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { game_state_component_type } from "../../01_types/components/game_state_component";
import type {
    effect_stack_item_type,
    marker_turn_entry_type,
    match_flow_state_type,
    match_player_id_type,
    phase_id_type,
} from "../../01_types/boardgame/phase_types";
import type { phase_definition_type } from "../../01_types/boardgame/phase_types";
import {
    boardgame001_initial_phase_id,
    boardgame001_phases,
    mana_drop_count,
    marker_action_points,
} from "../../07_data/boardgame001_phases";
import { find_champion, get_board_game_combat } from "./get_board_game_combat";
import { effective_ap, tick_champion_statuses } from "./board_game_status";
import { enqueue_command, get_command_queue, get_event_queue } from "../dispatch/queue_helpers";
import { enqueue_registered_event } from "../../06_events/event_registry";

export function get_game_state(manager: entity_manager_definition): game_state_component_type | undefined {
    return manager.query(["game_state"])[0]?.components.game_state;
}

export function get_match_flow(manager: entity_manager_definition): match_flow_state_type | undefined {
    return get_game_state(manager)?.match_flow;
}

export function get_phase_def(phase_id: phase_id_type): phase_definition_type | undefined {
    return boardgame001_phases[phase_id];
}

export function current_player_id(flow: match_flow_state_type): match_player_id_type {
    return flow.player_order[flow.turn_index] ?? flow.player_order[0];
}

export function other_player_id(flow: match_flow_state_type, player_id: match_player_id_type): match_player_id_type | null {
    const other = flow.player_order.find((p) => p !== player_id);
    return other ?? null;
}

export function create_match_flow(player_order: match_player_id_type[] = ["p1", "p2"]): match_flow_state_type {
    const phase_id = boardgame001_initial_phase_id;
    const def = boardgame001_phases[phase_id];
    return {
        phase_id,
        player_order: [...player_order],
        turn_index: 0,
        turn_round: 1,
        priority_player_id: def?.uses_priority ? player_order[0] : null,
        effect_stack: [],
        next_stack_id: 1,
        marker_turn_order: [],
        marker_turn_index: 0,
        active_marker_piece_id: null,
        action_points: 0,
        action_points_max: marker_action_points,
        champion_round: 0,
        mana_discovery_done: false,
        mana_discovery_remaining: 0,
        mana_discovery_cooldown_ticks: 0,
    };
}

/** Build interleaved marker order: p1_c1, p2_c1, p1_c2, p2_c2, ... */
export function build_marker_turn_order(
    manager: entity_manager_definition,
    player_order: match_player_id_type[],
): marker_turn_entry_type[] {
    const markers = manager
        .query(["board_game_piece"])
        .filter((e) => e.components.board_game_piece!.piece_type === "champion_marker")
        .map((e) => ({
            piece_id: e.id,
            owner_player_id: e.components.board_game_piece!.owner_player_id ?? "p1",
            champion_id: e.components.board_game_piece!.champion_id ?? "",
        }));

    const by_owner = new Map<string, marker_turn_entry_type[]>();
    for (const m of markers) {
        const list = by_owner.get(m.owner_player_id) ?? [];
        list.push(m);
        by_owner.set(m.owner_player_id, list);
    }
    for (const list of by_owner.values()) {
        list.sort((a, b) => a.champion_id.localeCompare(b.champion_id));
    }

    const max_len = Math.max(0, ...player_order.map((p) => (by_owner.get(p) ?? []).length));
    const order: marker_turn_entry_type[] = [];
    for (let i = 0; i < max_len; i++) {
        for (const pid of player_order) {
            const list = by_owner.get(pid) ?? [];
            if (list[i]) order.push(list[i]);
        }
    }
    return order;
}

export function insert_summoned_champion_into_turn_order(
    manager: entity_manager_definition,
    flow: match_flow_state_type,
    champion_id: string,
): void {
    const current_id = flow.marker_turn_order[flow.marker_turn_index]?.champion_id ?? null;
    flow.marker_turn_order = build_marker_turn_order(manager, flow.player_order);
    if (current_id) {
        const idx = flow.marker_turn_order.findIndex((e) => e.champion_id === current_id);
        if (idx >= 0) flow.marker_turn_index = idx;
    }
    void champion_id;
}

export function start_marker_turn(manager: entity_manager_definition, flow: match_flow_state_type, rng?: rng_definition): void {
    while (flow.marker_turn_index < flow.marker_turn_order.length) {
        const entry = flow.marker_turn_order[flow.marker_turn_index];
        const champ = find_champion(manager, entry.champion_id);
        if (champ && champ.life_points > 0) {
            activate_marker_turn(manager, flow, entry, champ, rng);
            return;
        }
        flow.marker_turn_index += 1;
    }
    const living = flow.marker_turn_order.some((e) => {
        const champ = find_champion(manager, e.champion_id);
        return !!champ && champ.life_points > 0;
    });
    if (!living) {
        flow.active_marker_piece_id = null;
        flow.action_points = 0;
        flow.priority_player_id = null;
        return;
    }
    begin_champion_round(manager, flow);
}

function activate_marker_turn(
    manager: entity_manager_definition,
    flow: match_flow_state_type,
    entry: marker_turn_entry_type,
    champ: NonNullable<ReturnType<typeof find_champion>>,
    rng?: rng_definition,
): void {
    const combat = get_board_game_combat(manager);
    if (combat) {
        combat.turn_clock += 1;
        const { poison_damage } = tick_champion_statuses(champ, rng);
        if (poison_damage > 0) {
            const commands = get_command_queue(manager);
            if (commands) {
                enqueue_command(commands, {
                    action: "damage_champion",
                    payload: {
                        champion_id: champ.champion_id,
                        amount: poison_damage,
                    },
                });
            }
        }
    }
    flow.active_marker_piece_id = entry.piece_id;
    flow.action_points_max = effective_ap(champ);
    flow.action_points = flow.action_points_max;
    flow.behavior_think_ready_tick = undefined;
    flow.behavior_plan_champion_id = undefined;
    flow.behavior_plan_section_id = undefined;
    flow.priority_player_id = entry.owner_player_id;
    flow.turn_index = Math.max(0, flow.player_order.indexOf(entry.owner_player_id));
    const events = get_event_queue(manager);
    if (events) {
        enqueue_registered_event(events, {
            type: "marker_turn_started",
            payload: {
                champion_name: champ.name,
                champion_id: champ.champion_id,
            },
        });
    }
}

/** Start a champion round: mana drop then marker turns. */
export function begin_champion_round(manager: entity_manager_definition, flow: match_flow_state_type): void {
    flow.champion_round += 1;
    flow.marker_turn_order = build_marker_turn_order(manager, flow.player_order);
    flow.marker_turn_index = 0;
    flow.phase_id = "mana_discovery";
    flow.priority_player_id = null;
    flow.active_marker_piece_id = null;
    flow.action_points = 0;
    flow.mana_discovery_done = false;
    flow.mana_discovery_remaining = mana_drop_count();
    flow.mana_discovery_cooldown_ticks = 0;
}

/** After a marker turn: next marker is preceded by a mana drop. */
export function advance_marker_turn(manager: entity_manager_definition, flow: match_flow_state_type): void {
    flow.marker_turn_index += 1;
    if (flow.marker_turn_index >= flow.marker_turn_order.length) {
        begin_champion_round(manager, flow);
        return;
    }
    // ManaDrop before every marker turn (not only round start).
    flow.phase_id = "mana_discovery";
    flow.priority_player_id = null;
    flow.active_marker_piece_id = null;
    flow.action_points = 0;
    flow.mana_discovery_done = false;
    flow.mana_discovery_remaining = mana_drop_count();
    flow.mana_discovery_cooldown_ticks = 0;
}

export function spend_action_point(flow: match_flow_state_type): boolean {
    if (flow.action_points <= 0) return false;
    flow.action_points -= 1;
    return true;
}

export function apply_phase_change(
    manager: entity_manager_definition,
    flow: match_flow_state_type,
    target_phase_id?: phase_id_type,
    rng?: rng_definition,
): { ok: boolean; reason?: string; from: phase_id_type; to?: phase_id_type } {
    const from = flow.phase_id;
    const from_def = get_phase_def(from);
    if (!from_def) return { ok: false, reason: "unknown_current_phase", from };

    const to = target_phase_id ?? from_def.next_phase_id;
    const to_def = get_phase_def(to);
    if (!to_def) return { ok: false, reason: "unknown_target_phase", from };

    if (flow.effect_stack.length > 0) {
        return { ok: false, reason: "stack_not_empty", from };
    }

    flow.phase_id = to;

    if (to === "mana_discovery") {
        flow.mana_discovery_done = false;
        if ((flow.mana_discovery_remaining ?? 0) <= 0) {
            flow.mana_discovery_remaining = mana_drop_count();
        }
        flow.mana_discovery_cooldown_ticks = 0;
        flow.priority_player_id = null;
    }

    if (to === "main") {
        if (from === "mana_discovery" || from === "setup") {
            if (flow.marker_turn_order.length === 0) {
                // order filled by begin_champion_round
            }
            start_marker_turn(manager, flow, rng);
        } else if (to_def.uses_priority) {
            flow.priority_player_id = current_player_id(flow);
        }
    } else if (!to_def.uses_priority) {
        flow.priority_player_id = null;
    }

    return { ok: true, from, to };
}

export function push_effect(flow: match_flow_state_type, item: Omit<effect_stack_item_type, "id">): effect_stack_item_type {
    const full: effect_stack_item_type = { ...item, id: flow.next_stack_id++ };
    flow.effect_stack.push(full);
    return full;
}

export function pop_top_effect(flow: match_flow_state_type): effect_stack_item_type | null {
    return flow.effect_stack.pop() ?? null;
}

export function peek_top_effect(flow: match_flow_state_type): effect_stack_item_type | null {
    if (flow.effect_stack.length === 0) return null;
    return flow.effect_stack[flow.effect_stack.length - 1];
}
