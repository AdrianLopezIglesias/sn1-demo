import type { world_view_type } from "../../01_types/worldview/world_view";

export function notice_actor(bag: world_view_type, actor_id: string): void {
    if (bag.actors.some((row) => row.actor.id === actor_id)) return;
    bag.actors.push({
        actor: { kind: "actor", id: actor_id },
        trust: 1,
        world_view: { knowledges: [], groups: [], actors: [] },
    });
}
