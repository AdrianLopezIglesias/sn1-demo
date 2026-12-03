import type { rng_definition } from "../../02_engine/rng";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";
import { explore_vital_colors } from "../../01_types/explore/explore_vital_color";
import { get_explore_item_definition } from "../../07_data/explore_item_catalog";
import { explore_challenge_template_id_for_color } from "../../07_data/explore_challenge_catalog";
import { random_point_in_rects } from "./chamber_geometry";
import { roll_explore_tool, type rolled_explore_tool_type } from "./roll_explore_tool";
import type { chamber_dungeon_type, generated_chamber_type } from "./generate_chamber_dungeon";
import {
    build_explore_map_graph,
    hop_between,
    path_from_start,
    shuffle_items,
    type explore_map_graph_type,
    type explore_map_node_type,
} from "./explore_map_graph";
import { paint_explore_map_climate } from "./paint_explore_map_climate";

export type explore_map_item_type = {
    section_id: string;
    item_id: string;
    name: string;
    size: number;
    fill_color: string;
    x: number;
    y: number;
    vital_mods?: Partial<Record<explore_vital_color_type, number>>;
    carry_weight?: number;
};

export type explore_map_challenge_type = {
    section_id: string;
    template_id: string;
    tolls: { color: explore_vital_color_type; amount: number }[];
};

export type explore_map_fountain_type = {
    section_id: string;
    restore_colors: explore_vital_color_type[];
};

export type place_explore_map_features_opts_type = {
    rng: rng_definition;
    dungeon: chamber_dungeon_type;
    item_count: number;
    diamond_count: number;
    challenge_count: number;
    fountain_count: number;
    vital_base: number;
};

export type placed_explore_map_features_type = {
    items: explore_map_item_type[];
    challenges: explore_map_challenge_type[];
    fountains: explore_map_fountain_type[];
};

const plan_tries = 12;
const tool_rolls = 6;

export function place_explore_map_features(opts: place_explore_map_features_opts_type): placed_explore_map_features_type {
    const graph = build_explore_map_graph(opts.dungeon);
    const climate = paint_explore_map_climate(graph, opts.rng);
    const fountains = place_fountains(opts.dungeon, opts.fountain_count, graph, climate, opts.rng);
    const fountain_set = new Set(fountains.map((row) => row.section_id));
    const chambers = new Map(opts.dungeon.chambers.map((chamber) => [chamber.section_id, chamber]));
    let last = build_attempt(opts, graph, climate, fountains, fountain_set, chambers);
    if (path_budget_ok(last, graph, opts.vital_base, climate)) return last;
    for (let n = 1; n < plan_tries; n++) {
        const next = build_attempt(opts, graph, climate, fountains, fountain_set, chambers);
        if (path_budget_ok(next, graph, opts.vital_base, climate)) return next;
        last = next;
    }
    return last;
}

function build_attempt(
    opts: place_explore_map_features_opts_type,
    graph: explore_map_graph_type,
    climate: Map<string, explore_vital_color_type>,
    fountains: explore_map_fountain_type[],
    fountain_set: Set<string>,
    chambers: Map<string, generated_chamber_type>,
): placed_explore_map_features_type {
    const challenges = place_challenges(opts.rng, graph, climate, fountain_set, opts.challenge_count);
    const diamonds = place_diamonds(opts.rng, graph, chambers, challenges, opts.diamond_count);
    const tools = place_tools(opts.rng, graph, chambers, challenges, opts.item_count);
    return {
        items: [...tools, ...diamonds],
        challenges,
        fountains,
    };
}

function place_fountains(
    dungeon: chamber_dungeon_type,
    fountain_count: number,
    graph: explore_map_graph_type,
    climate: Map<string, explore_vital_color_type>,
    rng: rng_definition,
): explore_map_fountain_type[] {
    const fountains: explore_map_fountain_type[] = [
        {
            section_id: dungeon.start_room_id,
            restore_colors: [...explore_vital_colors],
        },
    ];
    const extra = Math.max(0, fountain_count - 1);
    if (extra === 0) return fountains;
    const used = new Set([dungeon.start_room_id]);
    const extras = shuffle_items(
        rng,
        [...graph.nodes.values()].filter((node) => !used.has(node.section_id)),
    );
    for (let n = 0; n < extra && n < extras.length; n++) {
        const node = extras[n]!;
        const color = climate.get(node.section_id) ?? explore_vital_colors[0]!;
        fountains.push({
            section_id: node.section_id,
            restore_colors: [color],
        });
        used.add(node.section_id);
    }
    return fountains;
}

function roll_toll_amount(rng: rng_definition, hop: number): number {
    if (hop <= 1) return rng.generate_int(0, 4) === 0 ? 2 : 1;
    const r = rng.generate_int(0, 99);
    if (hop >= 3 && r < 2) return 4;
    if (r < 14) return 3;
    if (r < 52) return 2;
    return 1;
}

function roll_color_count(rng: rng_definition): number {
    const r = rng.generate_int(0, 9);
    if (r < 5) return 1;
    if (r < 8) return 2;
    return 3;
}

function place_challenges(
    rng: rng_definition,
    graph: explore_map_graph_type,
    climate: Map<string, explore_vital_color_type>,
    fountain_set: Set<string>,
    _challenge_count: number,
): explore_map_challenge_type[] {
    const challenges: explore_map_challenge_type[] = [];
    for (const node of graph.nodes.values()) {
        if (node.section_id === graph.start_section_id) continue;
        if (fountain_set.has(node.section_id)) continue;
        challenges.push(make_hybrid_challenge(rng, node, climate));
    }
    return challenges;
}

function make_hybrid_challenge(
    rng: rng_definition,
    node: explore_map_node_type,
    climate: Map<string, explore_vital_color_type>,
): explore_map_challenge_type {
    const primary = climate.get(node.section_id) ?? explore_vital_colors[rng.generate_int(0, explore_vital_colors.length - 1)]!;
    const extras = shuffle_items(
        rng,
        explore_vital_colors.filter((color) => color !== primary),
    );
    const count = roll_color_count(rng);
    const colors = [primary, ...extras].slice(0, count);
    const tolls = colors.map((color) => ({
        color,
        amount: roll_toll_amount(rng, node.hop),
    }));
    return {
        section_id: node.section_id,
        template_id: explore_challenge_template_id_for_color(primary),
        tolls,
    };
}

function deepest_vault(graph: explore_map_graph_type): explore_map_node_type | undefined {
    let best: explore_map_node_type | undefined;
    for (const node of graph.nodes.values()) {
        if (node.ring !== "deep") continue;
        if (!best || node.hop > best.hop) best = node;
    }
    if (best) return best;
    for (const node of graph.nodes.values()) {
        if (node.section_id === graph.start_section_id) continue;
        if (!best || node.hop > best.hop) best = node;
    }
    return best;
}

function place_diamonds(
    rng: rng_definition,
    graph: explore_map_graph_type,
    chambers: Map<string, generated_chamber_type>,
    challenges: explore_map_challenge_type[],
    diamond_count: number,
): explore_map_item_type[] {
    const diamond_def = get_explore_item_definition("diamond");
    if (!diamond_def || diamond_count <= 0) return [];
    const two_toll = new Set(challenges.filter((row) => row.tolls.some((part) => part.amount >= 2)).map((row) => row.section_id));
    const deep = [...graph.nodes.values()].filter((node) => node.ring === "deep" && node.section_id !== graph.start_section_id);
    const fallback = [...graph.nodes.values()].filter((node) => node.section_id !== graph.start_section_id).sort((a, b) => b.hop - a.hop);
    const vaults = deep.length > 0 ? deep : fallback.slice(0, Math.max(1, fallback.length));
    const hard = vaults.filter((node) => path_from_start(graph, node.section_id).some((id) => two_toll.has(id)));
    const pool = unique_nodes([...hard, ...vaults, ...fallback]);
    const picked = pick_spread_rooms(rng, graph, pool, diamond_count, 2);
    if (hard.length > 0 && !picked.some((id) => hard.some((node) => node.section_id === id))) {
        const vault = hard[rng.generate_int(0, hard.length - 1)]!.section_id;
        if (picked.length === 0) picked.push(vault);
        else picked[picked.length - 1] = vault;
    }
    const items: explore_map_item_type[] = [];
    for (const section_id of picked) {
        const chamber = chambers.get(section_id);
        if (!chamber) continue;
        const p = random_point_in_rects(chamber.rects, rng, 12);
        items.push({
            section_id,
            item_id: diamond_def.item_id,
            name: diamond_def.name,
            size: diamond_def.size,
            fill_color: diamond_def.fill_color,
            x: p.x,
            y: p.y,
        });
    }
    return items;
}

function unique_nodes(nodes: explore_map_node_type[]): explore_map_node_type[] {
    const seen = new Set<string>();
    const out: explore_map_node_type[] = [];
    for (const node of nodes) {
        if (seen.has(node.section_id)) continue;
        seen.add(node.section_id);
        out.push(node);
    }
    return out;
}

function pick_spread_rooms(
    rng: rng_definition,
    graph: explore_map_graph_type,
    pool: explore_map_node_type[],
    count: number,
    min_sep: number,
): string[] {
    for (let sep = min_sep; sep >= 0; sep--) {
        const picked: string[] = [];
        const leftover = [...pool];
        while (picked.length < count && leftover.length > 0) {
            const allowed = leftover.filter((node) => picked.every((id) => hop_between(graph, node.section_id, id) >= sep));
            const source = allowed.length > 0 ? allowed : leftover;
            const choice = pick_weighted(rng, source, (node) => node.hop * node.hop);
            if (!choice) break;
            picked.push(choice.section_id);
            const idx = leftover.findIndex((node) => node.section_id === choice.section_id);
            if (idx >= 0) leftover.splice(idx, 1);
        }
        if (picked.length >= count || sep === 0) return picked;
    }
    return [];
}

function pick_weighted<T>(rng: rng_definition, items: readonly T[], weight_of: (item: T) => number): T | undefined {
    if (items.length === 0) return undefined;
    let total = 0;
    for (const item of items) total += Math.max(0, weight_of(item));
    if (total <= 0) return items[rng.generate_int(0, items.length - 1)];
    let roll = rng.generate(0, total);
    for (const item of items) {
        roll -= Math.max(0, weight_of(item));
        if (roll <= 0) return item;
    }
    return items[items.length - 1];
}

function place_tools(
    rng: rng_definition,
    graph: explore_map_graph_type,
    chambers: Map<string, generated_chamber_type>,
    challenges: explore_map_challenge_type[],
    item_count: number,
): explore_map_item_type[] {
    if (item_count <= 0) return [];
    const key_n = Math.ceil(item_count / 2);
    const rest_n = item_count - key_n;
    const used = new Set<string>([graph.start_section_id]);
    const items: explore_map_item_type[] = [];
    const approaches = approach_rooms(graph, challenges);
    let tool_index = 0;
    for (let n = 0; n < key_n; n++) {
        const open = approaches.filter((id) => !used.has(id));
        const fallback = [...graph.nodes.values()]
            .filter((node) => node.ring !== "start" && !used.has(node.section_id))
            .map((node) => node.section_id);
        const rooms = open.length > 0 ? open : fallback;
        const placed = pick_scored_tool(rng, graph, chambers, challenges, rooms, tool_index, true);
        tool_index += 1;
        if (!placed) continue;
        used.add(placed.section_id);
        items.push(placed);
    }
    const dead_ends = [...graph.nodes.values()]
        .filter((node) => node.degree === 1 && node.section_id !== graph.start_section_id && !used.has(node.section_id))
        .map((node) => node.section_id);
    for (let n = 0; n < rest_n; n++) {
        const trap_rooms = dead_ends.filter((id) => !used.has(id));
        const wild = [...graph.nodes.values()]
            .filter((node) => node.ring !== "start" && !used.has(node.section_id))
            .map((node) => node.section_id);
        const rooms = trap_rooms.length > 0 ? trap_rooms : wild;
        const as_key = trap_rooms.length === 0;
        const placed = pick_scored_tool(rng, graph, chambers, challenges, rooms, tool_index, as_key);
        tool_index += 1;
        if (!placed) continue;
        used.add(placed.section_id);
        items.push(placed);
    }
    return items;
}

function approach_rooms(graph: explore_map_graph_type, challenges: explore_map_challenge_type[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const row of challenges) {
        const toll = graph.nodes.get(row.section_id);
        if (!toll) continue;
        for (const nid of toll.neighbor_section_ids) {
            const node = graph.nodes.get(nid);
            if (!node || node.ring === "start") continue;
            if (node.hop >= toll.hop) continue;
            if (seen.has(nid)) continue;
            seen.add(nid);
            out.push(nid);
        }
    }
    return out;
}

function pick_scored_tool(
    rng: rng_definition,
    graph: explore_map_graph_type,
    chambers: Map<string, generated_chamber_type>,
    challenges: explore_map_challenge_type[],
    rooms: string[],
    index: number,
    prefer_key: boolean,
): explore_map_item_type | undefined {
    if (rooms.length === 0) return undefined;
    let best: { score: number; room_id: string; tool: rolled_explore_tool_type } | undefined;
    for (let n = 0; n < tool_rolls; n++) {
        const tool = roll_explore_tool(rng, index + n * 17);
        for (const room_id of rooms) {
            const score = key_score(tool, nearby_toll_pressure(graph, room_id, challenges));
            if (!best || (prefer_key ? score > best.score : score < best.score)) {
                best = { score, room_id, tool };
            }
        }
    }
    if (!best) return undefined;
    const chamber = chambers.get(best.room_id);
    if (!chamber) return undefined;
    const p = random_point_in_rects(chamber.rects, rng, 12);
    return {
        section_id: best.room_id,
        item_id: best.tool.item_id,
        name: best.tool.name,
        size: best.tool.size,
        fill_color: "#8b5a2b",
        x: p.x,
        y: p.y,
        vital_mods: best.tool.vital_mods,
        carry_weight: best.tool.carry_weight,
    };
}

function nearby_toll_pressure(
    graph: explore_map_graph_type,
    section_id: string,
    challenges: explore_map_challenge_type[],
): Record<explore_vital_color_type, number> {
    const pressure = empty_color_map();
    const node = graph.nodes.get(section_id);
    const ids = [section_id, ...(node?.neighbor_section_ids ?? [])];
    for (const id of ids) {
        const row = challenges.find((item) => item.section_id === id);
        if (!row) continue;
        for (const part of row.tolls) {
            pressure[part.color] += part.amount;
        }
    }
    return pressure;
}

function key_score(tool: rolled_explore_tool_type, pressure: Record<explore_vital_color_type, number>): number {
    let score = 0;
    for (const color of explore_vital_colors) {
        score += (tool.vital_mods[color] ?? 0) * (pressure[color] ?? 0);
    }
    return score;
}

function path_budget_ok(
    plan: placed_explore_map_features_type,
    graph: explore_map_graph_type,
    vital_base: number,
    climate: Map<string, explore_vital_color_type>,
): boolean {
    const diamonds = plan.items.filter((item) => item.item_id === "diamond");
    if (diamonds.length === 0) return true;
    const challenge_by_room = new Map(plan.challenges.map((row) => [row.section_id, row]));
    const tools_by_room = new Map<string, explore_map_item_type[]>();
    for (const item of plan.items) {
        if (item.item_id === "diamond") continue;
        const list = tools_by_room.get(item.section_id) ?? [];
        list.push(item);
        tools_by_room.set(item.section_id, list);
    }
    let empty_n = 0;
    for (const diamond of diamonds) {
        const path = path_from_start(graph, diamond.section_id);
        if (path.length === 0) return false;
        const cost = path_color_cost(path, challenge_by_room, graph.start_section_id);
        if (is_empty_payable(cost, vital_base)) empty_n += 1;
        else if (!path_has_useful_key(path, cost, tools_by_room, vital_base)) {
            return false;
        }
    }
    if (empty_n < diamonds.length) return true;
    return !wing_can_be_hard(graph, climate, vital_base);
}

function path_color_cost(
    path: string[],
    challenge_by_room: Map<string, explore_map_challenge_type>,
    start_section_id: string,
): Record<explore_vital_color_type, number> {
    const cost = empty_color_map();
    for (const id of path) {
        if (id === start_section_id) continue;
        const row = challenge_by_room.get(id);
        if (!row) continue;
        for (const part of row.tolls) {
            cost[part.color] += part.amount;
        }
    }
    return cost;
}

function is_empty_payable(cost: Record<explore_vital_color_type, number>, vital_base: number): boolean {
    return explore_vital_colors.every((color) => cost[color] <= vital_base);
}

function path_has_useful_key(
    path: string[],
    cost: Record<explore_vital_color_type, number>,
    tools_by_room: Map<string, explore_map_item_type[]>,
    vital_base: number,
): boolean {
    const overflow = explore_vital_colors.filter((color) => cost[color] > vital_base);
    if (overflow.length === 0) return true;
    for (let i = 1; i < path.length - 1; i++) {
        const tools = tools_by_room.get(path[i]!) ?? [];
        for (const tool of tools) {
            const mods = tool.vital_mods ?? {};
            if (overflow.every((color) => cost[color] <= vital_base + Math.max(0, mods[color] ?? 0))) {
                return true;
            }
        }
    }
    return false;
}

function wing_can_be_hard(graph: explore_map_graph_type, climate: Map<string, explore_vital_color_type>, vital_base: number): boolean {
    for (const node of graph.nodes.values()) {
        if (node.ring !== "deep" && node.hop !== graph.max_hop) continue;
        const tally = empty_color_map();
        for (const id of path_from_start(graph, node.section_id)) {
            if (id === graph.start_section_id) continue;
            const room = graph.nodes.get(id);
            if (!room) continue;
            const color = climate.get(id);
            if (!color) continue;
            tally[color] += 1;
        }
        if (explore_vital_colors.some((color) => tally[color] > vital_base)) {
            return true;
        }
    }
    return false;
}

function empty_color_map(): Record<explore_vital_color_type, number> {
    return { red: 0, green: 0, yellow: 0, blue: 0, purple: 0 };
}
