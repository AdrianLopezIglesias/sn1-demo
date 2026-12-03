import type {
    dialog001_fact_type,
    dialog001_mana_color_type,
    dialog001_stance_value_type,
    dialog001_world_type,
} from "../../01_types/dialog001/dialog001_fact";
import { dialog001_fact_key } from "./dialog001_world";

export function dialog001_room_ids(world: dialog001_world_type): string[] {
    const ids: string[] = [];
    for (const fact of Object.values(world)) {
        if (fact.kind === "room") ids.push(fact.room_id);
    }
    return ids.sort();
}

export function dialog001_neighbors(world: dialog001_world_type, room_id: string): string[] {
    const out: string[] = [];
    for (const fact of Object.values(world)) {
        if (fact.kind !== "edge") continue;
        if (fact.a === room_id) out.push(fact.b);
        else if (fact.b === room_id) out.push(fact.a);
    }
    return out.sort();
}

export function dialog001_actor_at(world: dialog001_world_type, actor_id: string): string | undefined {
    const fact = world[dialog001_fact_key({ kind: "actorAt", actor_id, room_id: "" })];
    return fact?.kind === "actorAt" ? fact.room_id : undefined;
}

export function dialog001_needs(world: dialog001_world_type, actor_id: string): dialog001_mana_color_type | undefined {
    const fact = world[dialog001_fact_key({ kind: "needs", actor_id, color: "red" })];
    return fact?.kind === "needs" ? fact.color : undefined;
}

export function dialog001_has_visited(world: dialog001_world_type, actor_id: string, room_id: string): boolean {
    return world[dialog001_fact_key({ kind: "visited", actor_id, room_id })]?.kind === "visited";
}

export function dialog001_stance(
    world: dialog001_world_type,
    actor_id: string,
    toward_id: string,
): dialog001_stance_value_type | undefined {
    const fact = world[dialog001_fact_key({ kind: "stance", actor_id, toward_id, value: "help" })];
    return fact?.kind === "stance" ? fact.value : undefined;
}

export function dialog001_fountain_room(world: dialog001_world_type, color: dialog001_mana_color_type): string | undefined {
    for (const fact of Object.values(world)) {
        if (fact.kind === "fountain" && fact.color === color) return fact.room_id;
    }
    return undefined;
}

export function dialog001_toll(world: dialog001_world_type, room_id: string): Extract<dialog001_fact_type, { kind: "toll" }> | undefined {
    const fact = world[dialog001_fact_key({ kind: "toll", room_id, color: "red", amount: 0 })];
    return fact?.kind === "toll" ? fact : undefined;
}

export function dialog001_occupant(world: dialog001_world_type, room_id: string): string | undefined {
    const fact = world[dialog001_fact_key({ kind: "occupant", room_id, name: "" })];
    return fact?.kind === "occupant" ? fact.name : undefined;
}

export function dialog001_shortest_path(world: dialog001_world_type, from_id: string, to_id: string): string[] | undefined {
    if (!world[dialog001_fact_key({ kind: "room", room_id: from_id })]) return undefined;
    if (!world[dialog001_fact_key({ kind: "room", room_id: to_id })]) return undefined;
    if (from_id === to_id) return [from_id];
    const prev = new Map<string, string | null>();
    prev.set(from_id, null);
    const q = [from_id];
    while (q.length > 0) {
        const cur = q.shift()!;
        for (const n of dialog001_neighbors(world, cur)) {
            if (prev.has(n)) continue;
            prev.set(n, cur);
            if (n === to_id) {
                const path = [to_id];
                let walk: string | null = to_id;
                while (walk && walk !== from_id) {
                    walk = prev.get(walk) ?? null;
                    if (walk) path.push(walk);
                }
                path.reverse();
                return path;
            }
            q.push(n);
        }
    }
    return undefined;
}

export function dialog001_first_toll_on_path(
    world: dialog001_world_type,
    rooms: string[],
): Extract<dialog001_fact_type, { kind: "toll" }> | undefined {
    for (const room_id of rooms) {
        const toll = dialog001_toll(world, room_id);
        if (toll) return toll;
    }
    return undefined;
}
