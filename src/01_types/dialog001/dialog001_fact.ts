export type dialog001_mana_color_type = "red" | "yellow" | "green" | "blue" | "purple";

export type dialog001_stance_value_type = "help" | "hate";

export type dialog001_fact_type =
    | { kind: "room"; room_id: string }
    | { kind: "edge"; a: string; b: string }
    | { kind: "fountain"; room_id: string; color: dialog001_mana_color_type }
    | { kind: "toll"; room_id: string; color: dialog001_mana_color_type; amount: number }
    | { kind: "occupant"; room_id: string; name: string }
    | { kind: "actorAt"; actor_id: string; room_id: string }
    | { kind: "needs"; actor_id: string; color: dialog001_mana_color_type }
    | { kind: "visited"; actor_id: string; room_id: string }
    | { kind: "stance"; actor_id: string; toward_id: string; value: dialog001_stance_value_type };

export type dialog001_world_type = Record<string, dialog001_fact_type>;
