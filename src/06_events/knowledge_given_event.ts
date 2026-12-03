import type { event_handler_type } from "./event_handler";
import type { knowledge_type } from "../01_types/worldview/knowledge";
import { people_in_room } from "../03_helpers/worldview/people_in_room";
import { notice_actor } from "../03_helpers/worldview/notice_actor";

export const knowledge_given_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const from_id = payload.from_id;
        const to_id = payload.to_id;
        const about_id = payload.about_id;
        const room_id = payload.room_id;
        const section_id = payload.section_id;
        if (typeof from_id !== "string" || typeof to_id !== "string") return;
        if (typeof about_id !== "string" || typeof room_id !== "string") return;
        if (typeof section_id !== "string") return;
        const at_fact = {
            subject: { kind: "actor" as const, id: about_id },
            verb: "at" as const,
            object: { kind: "room" as const, id: room_id },
        };
        const source = {
            type: "communicated" as const,
            certainty: 1,
            tick,
            informant: { kind: "actor" as const, id: from_id },
        };
        const share: knowledge_type = {
            subject: { kind: "actor", id: from_id },
            verb: "share",
            target: { kind: "actor", id: to_id },
            object: at_fact,
            source,
        };
        const told: knowledge_type = { ...at_fact, source };
        for (const person of people_in_room(manager, section_id)) {
            person.bag.knowledges.push(share);
            person.bag.knowledges.push(told);
            notice_actor(person.bag, from_id);
            notice_actor(person.bag, to_id);
            notice_actor(person.bag, about_id);
        }
    },
};
