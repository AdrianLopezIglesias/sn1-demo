import type { knowledge_type, knowledge_entity_type } from "./knowledge";

export type world_view_type = {
    knowledges: knowledge_type[];
    groups: string[];
    actors: {
        actor: knowledge_entity_type<"actor">;
        trust: number;
        world_view: world_view_type;
    }[];
};
