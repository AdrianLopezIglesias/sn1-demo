export type knowledge_entity_type<Kind extends "actor" | "room" | "element"> = {
    kind: Kind;
    id: string;
};

export type knowledge_proposition_type =
    | {
          subject: knowledge_entity_type<"actor">;
          verb: "at";
          object: knowledge_entity_type<"room">;
      }
    | {
          subject: knowledge_entity_type<"element">;
          verb: "at";
          object: knowledge_entity_type<"room" | "actor">;
      }
    | {
          subject: knowledge_entity_type<"room">;
          verb: "exit";
          object: knowledge_entity_type<"room">[];
      }
    | {
          subject: knowledge_entity_type<"actor">;
          verb: "pick";
          object: knowledge_entity_type<"element">;
      }
    | {
          subject: knowledge_entity_type<"actor">;
          verb: "share";
          target: knowledge_entity_type<"actor">;
          object: knowledge_proposition_type;
      }
    | {
          subject: knowledge_entity_type<"actor">;
          verb: "request";
          target: knowledge_entity_type<"actor">;
          object: knowledge_proposition_type;
      };

export type knowledge_type = knowledge_proposition_type & {
    source: {
        type: "seen" | "communicated" | "presumed" | "imagined" | "invented";
        certainty: number;
        tick: number;
        informant?: knowledge_entity_type<"actor">;
    };
};

export type world_fact_type = knowledge_proposition_type;
