import type { event_handler_type } from "./event_handler";
import type { knowledge_type } from "../01_types/worldview/knowledge";
import { people_in_room } from "../03_helpers/worldview/people_in_room";
import { notice_actor } from "../03_helpers/worldview/notice_actor";

export const knowledge_requested_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const from_id = payload.from_id;
        const to_id = payload.to_id;
        const about_id = payload.about_id;
        const section_id = payload.section_id;
        if (typeof from_id !== "string" || typeof to_id !== "string") return;
        if (typeof about_id !== "string" || typeof section_id !== "string") {
            return;
        }
        const fact: knowledge_type = {
            subject: { kind: "actor", id: from_id },
            verb: "request",
            target: { kind: "actor", id: to_id },
            object: {
                subject: { kind: "actor", id: about_id },
                verb: "at",
                object: { kind: "room", id: "?" },
            },
            source: {
                type: "communicated",
                certainty: 1,
                tick,
                informant: { kind: "actor", id: from_id },
            },
        };
        for (const person of people_in_room(manager, section_id)) {
            person.bag.knowledges.push(fact);
            notice_actor(person.bag, from_id);
            notice_actor(person.bag, to_id);
            notice_actor(person.bag, about_id);
        }
    },
};
