import type { entity_type } from "../01_types/entity";

export const with_firm_wallet =
    (credits: number) =>
    (e: entity_type): entity_type => {
        e.components.firm_wallet = {
            credits,
        };
        return e;
    };
