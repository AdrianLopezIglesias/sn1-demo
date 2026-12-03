import type { dialog001_mana_color_type } from "./dialog001_fact";

export type dialog001_act_type =
    | { kind: "declareNeed"; color: dialog001_mana_color_type }
    | { kind: "informFountain"; room_id: string; color: dialog001_mana_color_type }
    | { kind: "askIfNear"; room_id: string }
    | { kind: "informPath"; rooms: string[] }
    | { kind: "askDanger"; rooms: string[] }
    | {
          kind: "informToll";
          room_id: string;
          color: dialog001_mana_color_type;
          amount: number;
          occupant: string;
      };
