import type { entity_type } from "../01_types/entity";

export const with_firm_shop =
    () =>
    (e: entity_type): entity_type => {
        e.components.firm_shop = {
            buy_offers: [],
            paid_prices: [],
            output_asks: [],
            last_produce_cost: [],
        };
        return e;
    };
