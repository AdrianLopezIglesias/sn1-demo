export type observed_entity_type =
    | { kind: "champion"; champion_id: string }
    | { kind: "mana"; piece_id: number }
    | { kind: "key"; piece_id: number }
    | { kind: "portal"; section_id: string };
