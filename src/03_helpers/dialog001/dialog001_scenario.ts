import type { dialog001_session_component_type } from "../../01_types/components/dialog001_session_component";
import type { dialog001_fact_type, dialog001_world_type } from "../../01_types/dialog001/dialog001_fact";
import {
    clone_dialog001_world,
    delete_dialog001_fact,
    dialog001_fact_key,
    dialog001_mind_key,
    empty_dialog001_world,
    put_dialog001_facts,
} from "./dialog001_world";

function world_from(facts: dialog001_fact_type[]): dialog001_world_type {
    return put_dialog001_facts(empty_dialog001_world(), facts);
}

export function create_dialog001_red_mana_session(): dialog001_session_component_type {
    const god_facts: dialog001_fact_type[] = [
        { kind: "room", room_id: "11" },
        { kind: "room", room_id: "12" },
        { kind: "room", room_id: "15" },
        { kind: "room", room_id: "17" },
        { kind: "edge", a: "11", b: "12" },
        { kind: "edge", a: "12", b: "15" },
        { kind: "edge", a: "15", b: "17" },
        { kind: "fountain", room_id: "17", color: "red" },
        { kind: "occupant", room_id: "15", name: "EvilGoblin" },
        { kind: "toll", room_id: "15", color: "yellow", amount: 5 },
        { kind: "actorAt", actor_id: "char1", room_id: "11" },
        { kind: "actorAt", actor_id: "char2", room_id: "11" },
        { kind: "needs", actor_id: "char2", color: "red" },
        { kind: "visited", actor_id: "char1", room_id: "11" },
        { kind: "visited", actor_id: "char1", room_id: "12" },
        { kind: "visited", actor_id: "char1", room_id: "15" },
        { kind: "visited", actor_id: "char1", room_id: "17" },
        { kind: "visited", actor_id: "char2", room_id: "11" },
        { kind: "stance", actor_id: "char1", toward_id: "char2", value: "hate" },
    ];
    const god = world_from(god_facts);
    const char1 = clone_dialog001_world(god);
    delete_dialog001_fact(char1, dialog001_fact_key({ kind: "needs", actor_id: "char2", color: "red" }));
    const char2 = world_from([
        { kind: "room", room_id: "11" },
        { kind: "actorAt", actor_id: "char1", room_id: "11" },
        { kind: "actorAt", actor_id: "char2", room_id: "11" },
        { kind: "needs", actor_id: "char2", color: "red" },
        { kind: "visited", actor_id: "char2", room_id: "11" },
    ]);
    const char1_char2 = world_from([
        { kind: "room", room_id: "11" },
        { kind: "actorAt", actor_id: "char1", room_id: "11" },
        { kind: "actorAt", actor_id: "char2", room_id: "11" },
        { kind: "visited", actor_id: "char2", room_id: "11" },
    ]);
    const char2_char1 = world_from([
        { kind: "room", room_id: "11" },
        { kind: "actorAt", actor_id: "char1", room_id: "11" },
        { kind: "actorAt", actor_id: "char2", room_id: "11" },
    ]);
    return {
        worlds: {
            [dialog001_mind_key()]: god,
            [dialog001_mind_key("char1")]: char1,
            [dialog001_mind_key("char2")]: char2,
            [dialog001_mind_key("char1", "char2")]: char1_char2,
            [dialog001_mind_key("char2", "char1")]: char2_char1,
        },
        actor_ids: ["char1", "char2"],
        actor_names: { char1: "Character1", char2: "Character2" },
        last_act: null,
        next_speaker_id: "char2",
        lines: [],
        queued_lines: [],
        done: false,
        wait_ticks: 0,
        selected_mind_key: dialog001_mind_key("char1", "char2"),
    };
}
