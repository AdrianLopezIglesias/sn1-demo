import type { dialog001_fact_type, dialog001_world_type } from "../../01_types/dialog001/dialog001_fact";

export function dialog001_mind_key(self?: string, about?: string): string {
    if (!self) return "GOD_SIM";
    if (!about) return `${self}_SIM`;
    return `${self}_${about}_SIM`;
}

export const dialog001_mind_keys = ["GOD_SIM", "CHAR1_SIM", "CHAR2_SIM", "CHAR1_CHAR2_SIM", "CHAR2_CHAR1_SIM"] as const;

export function dialog001_fact_key(fact: dialog001_fact_type): string {
    switch (fact.kind) {
        case "room":
            return `room:${fact.room_id}`;
        case "edge": {
            const a = fact.a < fact.b ? fact.a : fact.b;
            const b = fact.a < fact.b ? fact.b : fact.a;
            return `edge:${a}|${b}`;
        }
        case "fountain":
            return `fountain:${fact.room_id}`;
        case "toll":
            return `toll:${fact.room_id}`;
        case "occupant":
            return `occupant:${fact.room_id}`;
        case "actorAt":
            return `actorAt:${fact.actor_id}`;
        case "needs":
            return `needs:${fact.actor_id}`;
        case "visited":
            return `visited:${fact.actor_id}:${fact.room_id}`;
        case "stance":
            return `stance:${fact.actor_id}:${fact.toward_id}`;
    }
}

export function empty_dialog001_world(): dialog001_world_type {
    return {};
}

export function clone_dialog001_world(world: dialog001_world_type): dialog001_world_type {
    return { ...world };
}

export function put_dialog001_fact(world: dialog001_world_type, fact: dialog001_fact_type): void {
    world[dialog001_fact_key(fact)] = fact;
}

export function put_dialog001_facts(world: dialog001_world_type, facts: readonly dialog001_fact_type[]): dialog001_world_type {
    for (const fact of facts) put_dialog001_fact(world, fact);
    return world;
}

export function get_dialog001_fact(world: dialog001_world_type, key: string): dialog001_fact_type | undefined {
    return world[key];
}

export function delete_dialog001_fact(world: dialog001_world_type, key: string): void {
    delete world[key];
}

export type dialog001_delta_row_type = {
    key: string;
    a?: dialog001_fact_type;
    b?: dialog001_fact_type;
};

export function dialog001_world_delta(a: dialog001_world_type, b: dialog001_world_type): dialog001_delta_row_type[] {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    const rows: dialog001_delta_row_type[] = [];
    for (const key of [...keys].sort()) {
        const fa = a[key];
        const fb = b[key];
        if (fa === fb) continue;
        if (fa && fb && dialog001_fact_key(fa) === key) {
            if (JSON.stringify(fa) === JSON.stringify(fb)) continue;
        }
        if (!fa || !fb || JSON.stringify(fa) !== JSON.stringify(fb)) {
            rows.push({ key, a: fa, b: fb });
        }
    }
    return rows;
}
