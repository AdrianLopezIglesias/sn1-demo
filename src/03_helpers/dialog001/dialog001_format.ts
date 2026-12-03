import type { dialog001_fact_type, dialog001_mana_color_type } from "../../01_types/dialog001/dialog001_fact";
import type { dialog001_world_type } from "../../01_types/dialog001/dialog001_fact";
import type { dialog001_act_type } from "../../01_types/dialog001/dialog001_act";
import { dialog001_world_delta, type dialog001_delta_row_type } from "./dialog001_world";
import { dialog001_occupant, dialog001_room_ids } from "./dialog001_query";

export function dialog001_room_label(room_id: string): string {
    return `Room${room_id}`;
}

export function dialog001_mana_label(color: dialog001_mana_color_type): string {
    return `${color.charAt(0).toUpperCase()}${color.slice(1)}Mana`;
}

export function dialog001_path_text(rooms: string[], here_id: string): string {
    const rest = rooms.filter((id) => id !== here_id);
    if (rest.length === 0) return "We are already there.";
    if (rest.length === 1) {
        return `The path I'd do is go from here to ${dialog001_room_label(rest[0])}.`;
    }
    const last = rest[rest.length - 1];
    const mid = rest.slice(0, -1);
    const mid_text = mid.map((id, i) => (i === 0 ? dialog001_room_label(id) : `then ${dialog001_room_label(id)}`)).join(", ");
    return `The path I'd do is go from here to ${mid_text} and last ${dialog001_room_label(last)}.`;
}

export function dialog001_act_text(speaker_id: string, hearer_id: string, act: dialog001_act_type, here_id?: string): string {
    void speaker_id;
    void hearer_id;
    switch (act.kind) {
        case "declareNeed":
            return `I need ${dialog001_mana_label(act.color)}`;
        case "informFountain":
            return `I've seen a ${dialog001_mana_label(act.color)}Fountain on ${dialog001_room_label(act.room_id)}`;
        case "askIfNear":
            return `I've never been to ${dialog001_room_label(act.room_id)}. Is it near?`;
        case "informPath":
            return dialog001_path_text(act.rooms, here_id ?? act.rooms[0] ?? "");
        case "askDanger":
            return "Is it dangerous?";
        case "informToll":
            return `${dialog001_room_label(act.room_id)} has a ${act.occupant}, but will toll you only with ${act.amount} ${dialog001_mana_label(act.color)}.`;
    }
}

export function dialog001_fact_line(fact: dialog001_fact_type): string {
    switch (fact.kind) {
        case "room":
            return dialog001_room_label(fact.room_id);
        case "edge":
            return `${dialog001_room_label(fact.a)} -- ${dialog001_room_label(fact.b)}`;
        case "fountain":
            return `${dialog001_room_label(fact.room_id)} fountain ${dialog001_mana_label(fact.color)}`;
        case "toll":
            return `${dialog001_room_label(fact.room_id)} toll ${fact.amount} ${dialog001_mana_label(fact.color)}`;
        case "occupant":
            return `${dialog001_room_label(fact.room_id)} occupant ${fact.name}`;
        case "actorAt":
            return `${fact.actor_id} at ${dialog001_room_label(fact.room_id)}`;
        case "needs":
            return `${fact.actor_id} needs ${dialog001_mana_label(fact.color)}`;
        case "visited":
            return `${fact.actor_id} visited ${dialog001_room_label(fact.room_id)}`;
        case "stance":
            return `${fact.actor_id} ${fact.value} ${fact.toward_id}`;
    }
}

export function dialog001_world_lines(world: dialog001_world_type): string[] {
    const rooms = dialog001_room_ids(world);
    const other: string[] = [];
    for (const fact of Object.values(world)) {
        if (fact.kind === "room") continue;
        other.push(dialog001_fact_line(fact));
    }
    other.sort();
    return [...rooms.map(dialog001_room_label), ...other];
}

export function dialog001_delta_line(row: dialog001_delta_row_type): string {
    const a = row.a ? dialog001_fact_line(row.a) : "unknown";
    const b = row.b ? dialog001_fact_line(row.b) : "unknown";
    return `${row.key}  ${a}  |  ${b}`;
}

export function dialog001_delta_lines(a: dialog001_world_type, b: dialog001_world_type): string[] {
    return dialog001_world_delta(a, b).map(dialog001_delta_line);
}

export function dialog001_conflict_lines(a: dialog001_world_type, b: dialog001_world_type): string[] {
    return dialog001_world_delta(a, b)
        .filter((row) => row.a && row.b)
        .map(dialog001_delta_line);
}

export function dialog001_path_inner_text(rooms: string[], here_id: string, world: dialog001_world_type): string | undefined {
    const rest = rooms.filter((id) => id !== here_id);
    if (rest.length === 0) return undefined;
    const hops = rest.map(dialog001_room_label).join(", then ");
    for (const room_id of rest) {
        const occ = dialog001_occupant(world, room_id);
        if (occ) {
            return `(The path I would take is ${hops}. ${dialog001_room_label(room_id)} has the ${occ}.)`;
        }
    }
    return `(The path I would take is ${hops}.)`;
}

export function dialog001_lie_inner_text(
    occupant: string,
    true_amount: number,
    spoken_amount: number,
    color: dialog001_mana_color_type,
    hearer_id: string,
): string {
    return `(I know the ${occupant} takes ${true_amount} ${dialog001_mana_label(color)}. I will tell ${hearer_id} it takes ${spoken_amount}.)`;
}
