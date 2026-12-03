import type { event_handler_type } from "./event_handler";
import type { knowledge_type } from "../01_types/worldview/knowledge";
import type { world_view_type } from "../01_types/worldview/world_view";
import { people_in_room } from "../03_helpers/worldview/people_in_room";
import { notice_actor } from "../03_helpers/worldview/notice_actor";

function seen_source(tick: number): knowledge_type["source"] {
    return { type: "seen", certainty: 1, tick };
}

function remember_actor_at(bag: world_view_type, actor_id: string, room_id: string, tick: number): void {
    bag.knowledges.push({
        subject: { kind: "actor", id: actor_id },
        verb: "at",
        object: { kind: "room", id: room_id },
        source: seen_source(tick),
    });
}

function remember_element_at(bag: world_view_type, element_id: string, room_id: string, tick: number): void {
    bag.knowledges.push({
        subject: { kind: "element", id: element_id },
        verb: "at",
        object: { kind: "room", id: room_id },
        source: seen_source(tick),
    });
}

function elements_in_room(manager: Parameters<event_handler_type["handle"]>[0], section_id: string): string[] {
    const ids: string[] = [];
    for (const e of manager.query(["board_game_piece"])) {
        if (e.components.world_view) continue;
        if (e.components.board_game_piece!.section_id !== section_id) continue;
        ids.push(e.components.explore_item?.item_id ?? String(e.id));
    }
    return ids;
}

export const character_entered_room_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const actor_id = payload.actor_id;
        const section_id = payload.section_id;
        const entity_id = payload.entity_id;
        if (typeof actor_id !== "string" || typeof section_id !== "string") return;
        if (typeof entity_id !== "number") return;
        const bag = manager.get(entity_id)?.components.world_view;
        if (!bag) return;

        remember_actor_at(bag, actor_id, section_id, tick);
        for (const element_id of elements_in_room(manager, section_id)) {
            remember_element_at(bag, element_id, section_id, tick);
        }
        for (const other of people_in_room(manager, section_id)) {
            if (other.entity_id === entity_id) continue;
            remember_actor_at(bag, other.actor_id, section_id, tick);
            notice_actor(bag, other.actor_id);
            remember_actor_at(other.bag, actor_id, section_id, tick);
            notice_actor(other.bag, actor_id);
        }
    },
};
