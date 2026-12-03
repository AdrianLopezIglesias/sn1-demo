import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { walkable_neighbor_map } from "../boardgame/section_range";
import { get_entity_center } from "../math/geometry";
import { section_id_at_world } from "./rts2_region_lookup";

type graph_cache_type = {
    manager: entity_manager_definition;
    neighbors: Map<string, string[]>;
    hops_from: Map<string, Map<string, number>>;
};

type stuff_cache_type = {
    manager: entity_manager_definition;
    chip_section: Map<number, string | null>;
    chips_by_section: Map<string, entity_type[]>;
    gens_by_section: Map<string, entity_type[]>;
    gens_by_resource: Map<string, entity_type[]>;
};

let graph: graph_cache_type | null = null;
let stuff: stuff_cache_type | null = null;
// Sources never move, so the room each one sits in is looked up once per world, not on every refresh.
let gen_sections: { manager: entity_manager_definition; by_id: Map<number, string | null> } | null = null;

function gen_section(manager: entity_manager_definition, gen: entity_type): string | null {
    if (!gen_sections || gen_sections.manager !== manager) {
        gen_sections = { manager, by_id: new Map() };
    }
    const known = gen_sections.by_id.get(gen.id);
    if (known !== undefined) return known;
    const c = get_entity_center(gen);
    const section_id = section_id_at_world(manager, c.x, c.y);
    gen_sections.by_id.set(gen.id, section_id);
    return section_id;
}

function bfs_all(neighbors: Map<string, string[]>, from_id: string): Map<string, number> {
    const dist = new Map<string, number>([[from_id, 0]]);
    const queue = [from_id];
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        const here = dist.get(id) ?? 0;
        for (const next of neighbors.get(id) ?? []) {
            if (dist.has(next)) continue;
            dist.set(next, here + 1);
            queue.push(next);
        }
    }
    return dist;
}

function build_stuff(manager: entity_manager_definition): stuff_cache_type {
    const chip_section = new Map<number, string | null>();
    const chips_by_section = new Map<string, entity_type[]>();
    const gens_by_section = new Map<string, entity_type[]>();
    const gens_by_resource = new Map<string, entity_type[]>();

    for (const chip of manager.query(["mana_chip", "location"])) {
        if (chip.components.mana_chip!.claimed_by != null) continue;
        const c = get_entity_center(chip);
        const section_id = section_id_at_world(manager, c.x, c.y);
        chip_section.set(chip.id, section_id);
        if (!section_id) continue;
        const list = chips_by_section.get(section_id);
        if (list) list.push(chip);
        else chips_by_section.set(section_id, [chip]);
    }

    for (const gen of manager.query(["rts2_mana_generator", "location"])) {
        const resource_id = gen.components.rts2_mana_generator!.resource_id;
        const same_good = gens_by_resource.get(resource_id);
        if (same_good) same_good.push(gen);
        else gens_by_resource.set(resource_id, [gen]);
        const section_id = gen_section(manager, gen);
        if (!section_id) continue;
        const list = gens_by_section.get(section_id);
        if (list) list.push(gen);
        else gens_by_section.set(section_id, [gen]);
    }

    return { manager, chip_section, chips_by_section, gens_by_section, gens_by_resource };
}

export function refresh_rts2_spatial_cache(manager: entity_manager_definition): void {
    if (!graph || graph.manager !== manager) {
        graph = {
            manager,
            neighbors: walkable_neighbor_map(manager),
            hops_from: new Map(),
        };
    }
    stuff = build_stuff(manager);
}

function ensure_graph(manager: entity_manager_definition): graph_cache_type {
    if (!graph || graph.manager !== manager) {
        graph = {
            manager,
            neighbors: walkable_neighbor_map(manager),
            hops_from: new Map(),
        };
    }
    return graph;
}

function ensure_stuff(manager: entity_manager_definition): stuff_cache_type {
    if (!stuff || stuff.manager !== manager) stuff = build_stuff(manager);
    return stuff;
}

export function rts2_hops_between(manager: entity_manager_definition, from_id: string, to_id: string): number | null {
    if (from_id === to_id) return 0;
    const g = ensure_graph(manager);
    let dist = g.hops_from.get(from_id);
    if (!dist) {
        dist = bfs_all(g.neighbors, from_id);
        g.hops_from.set(from_id, dist);
    }
    return dist.has(to_id) ? dist.get(to_id)! : null;
}

// The rooms on the shortest walk from one room to another, both ends included, or null when no walk joins them.
// allowed, when given, limits the walk to the rooms it accepts (both ends must be among them).
export function rts2_room_path(
    manager: entity_manager_definition,
    from_id: string,
    to_id: string,
    allowed: ((room_id: string) => boolean) | null = null,
): string[] | null {
    if (allowed !== null && (!allowed(from_id) || !allowed(to_id))) return null;
    if (from_id === to_id) return [from_id];
    const g = ensure_graph(manager);
    const came_from = new Map<string, string | null>([[from_id, null]]);
    const queue = [from_id];
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        if (id === to_id) break;
        for (const next of g.neighbors.get(id) ?? []) {
            if (came_from.has(next)) continue;
            if (allowed !== null && !allowed(next)) continue;
            came_from.set(next, id);
            queue.push(next);
        }
    }
    if (!came_from.has(to_id)) return null;
    const path: string[] = [];
    let at: string | null = to_id;
    while (at !== null) {
        path.push(at);
        at = came_from.get(at) ?? null;
    }
    return path.reverse();
}

export function rts2_chip_section(manager: entity_manager_definition, chip: entity_type): string | null {
    const s = ensure_stuff(manager);
    if (s.chip_section.has(chip.id)) return s.chip_section.get(chip.id)!;
    const c = get_entity_center(chip);
    const section_id = section_id_at_world(manager, c.x, c.y);
    s.chip_section.set(chip.id, section_id);
    return section_id;
}

export function rts2_chips_in_section(manager: entity_manager_definition, section_id: string): entity_type[] {
    return ensure_stuff(manager).chips_by_section.get(section_id) ?? [];
}

export function rts2_gens_in_section(manager: entity_manager_definition, section_id: string): entity_type[] {
    return ensure_stuff(manager).gens_by_section.get(section_id) ?? [];
}

// Every source of one good. Refreshed with the rest of the cache at the start of each goal pass.
export function rts2_gens_of_resource(manager: entity_manager_definition, resource_id: string): entity_type[] {
    return ensure_stuff(manager).gens_by_resource.get(resource_id) ?? [];
}
