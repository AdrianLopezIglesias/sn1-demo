import type { dialog001_act_type } from "../../01_types/dialog001/dialog001_act";
import type { dialog001_fact_type } from "../../01_types/dialog001/dialog001_fact";
import type { dialog001_line_type } from "../../01_types/dialog001/dialog001_line";
import type { dialog001_session_component_type } from "../../01_types/components/dialog001_session_component";
import { dialog001_act_text, dialog001_lie_inner_text, dialog001_path_inner_text } from "./dialog001_format";
import {
    dialog001_actor_at,
    dialog001_first_toll_on_path,
    dialog001_fountain_room,
    dialog001_has_visited,
    dialog001_needs,
    dialog001_occupant,
    dialog001_shortest_path,
    dialog001_stance,
    dialog001_toll,
} from "./dialog001_query";
import { dialog001_mind_key, put_dialog001_fact } from "./dialog001_world";

function other_actor(session: dialog001_session_component_type, speaker_id: string): string {
    return session.actor_ids.find((id) => id !== speaker_id) ?? speaker_id;
}

function self_world(session: dialog001_session_component_type, actor_id: string) {
    return session.worlds[dialog001_mind_key(actor_id)] ?? {};
}

function hear_facts(session: dialog001_session_component_type, speaker_id: string, hearer_id: string, facts: dialog001_fact_type[]): void {
    const hearer = session.worlds[dialog001_mind_key(hearer_id)];
    const speaker_about_hearer = session.worlds[dialog001_mind_key(speaker_id, hearer_id)];
    const hearer_about_speaker = session.worlds[dialog001_mind_key(hearer_id, speaker_id)];
    for (const fact of facts) {
        if (hearer) put_dialog001_fact(hearer, fact);
        if (speaker_about_hearer) put_dialog001_fact(speaker_about_hearer, fact);
        if (hearer_about_speaker) put_dialog001_fact(hearer_about_speaker, fact);
    }
}

function facts_for_act(act: dialog001_act_type, speaker_id: string): dialog001_fact_type[] {
    switch (act.kind) {
        case "declareNeed":
            return [{ kind: "needs", actor_id: speaker_id, color: act.color }];
        case "informFountain":
            return [
                { kind: "room", room_id: act.room_id },
                { kind: "fountain", room_id: act.room_id, color: act.color },
            ];
        case "askIfNear":
            return [{ kind: "room", room_id: act.room_id }];
        case "informPath": {
            const facts: dialog001_fact_type[] = act.rooms.map((room_id) => ({
                kind: "room" as const,
                room_id,
            }));
            for (let i = 0; i < act.rooms.length - 1; i++) {
                facts.push({ kind: "edge", a: act.rooms[i], b: act.rooms[i + 1] });
            }
            return facts;
        }
        case "askDanger":
            return [];
        case "informToll":
            return [
                { kind: "room", room_id: act.room_id },
                { kind: "occupant", room_id: act.room_id, name: act.occupant },
                {
                    kind: "toll",
                    room_id: act.room_id,
                    color: act.color,
                    amount: act.amount,
                },
            ];
    }
}

function pick_act(
    session: dialog001_session_component_type,
    speaker_id: string,
    hearer_id: string,
): { act: dialog001_act_type; inner?: string } | null {
    const self = self_world(session, speaker_id);
    const last = session.last_act;

    if (!last) {
        const need = dialog001_needs(self, speaker_id);
        if (need) return { act: { kind: "declareNeed", color: need } };
        return null;
    }

    if (last.kind === "declareNeed") {
        const room_id = dialog001_fountain_room(self, last.color);
        if (!room_id) return null;
        return {
            act: { kind: "informFountain", room_id, color: last.color },
        };
    }

    if (last.kind === "informFountain") {
        if (!dialog001_has_visited(self, speaker_id, last.room_id)) {
            return { act: { kind: "askIfNear", room_id: last.room_id } };
        }
        return null;
    }

    if (last.kind === "askIfNear") {
        const here_id = dialog001_actor_at(self, speaker_id);
        if (!here_id) return null;
        const rooms = dialog001_shortest_path(self, here_id, last.room_id);
        if (!rooms) return null;
        const inner = dialog001_path_inner_text(rooms, here_id, self);
        return { act: { kind: "informPath", rooms }, inner };
    }

    if (last.kind === "informPath") {
        return { act: { kind: "askDanger", rooms: last.rooms } };
    }

    if (last.kind === "askDanger") {
        const toll = dialog001_first_toll_on_path(self, last.rooms);
        if (!toll) return null;
        const occupant = dialog001_occupant(self, toll.room_id) ?? "Someone";
        const stance = dialog001_stance(self, speaker_id, hearer_id);
        let amount = toll.amount;
        let inner: string | undefined;
        if (stance === "hate" && amount > 1) {
            amount = 1;
            const truth = dialog001_toll(self, toll.room_id);
            if (truth && truth.amount !== amount) {
                inner = dialog001_lie_inner_text(occupant, truth.amount, amount, truth.color, hearer_id);
            }
        }
        return {
            act: {
                kind: "informToll",
                room_id: toll.room_id,
                color: toll.color,
                amount,
                occupant,
            },
            inner,
        };
    }

    return null;
}

export function step_dialog001_talk(session: dialog001_session_component_type): dialog001_line_type[] {
    if (session.done) return [];
    const speaker_id = session.next_speaker_id;
    const hearer_id = other_actor(session, speaker_id);
    const picked = pick_act(session, speaker_id, hearer_id);
    if (!picked) {
        session.done = true;
        return [];
    }
    const here_id = dialog001_actor_at(self_world(session, speaker_id), speaker_id);
    const spoken: dialog001_line_type = {
        speaker_id,
        text: dialog001_act_text(speaker_id, hearer_id, picked.act, here_id),
        is_inner: false,
    };
    const lines: dialog001_line_type[] = [];
    if (picked.inner) {
        lines.push({ speaker_id, text: picked.inner, is_inner: true });
    }
    lines.push(spoken);
    hear_facts(session, speaker_id, hearer_id, facts_for_act(picked.act, speaker_id));
    session.last_act = picked.act;
    session.next_speaker_id = hearer_id;
    if (picked.act.kind === "informToll") session.done = true;
    return lines;
}
