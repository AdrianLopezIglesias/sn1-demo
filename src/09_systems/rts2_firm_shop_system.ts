import type { system_type } from "../02_engine/tick_engine";
import { firm_market_is_running } from "../03_helpers/rts2/rts2_economy";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { firm_actor_kind, firm_good } from "../11_market/firm_types";
import { plan_shop_buy_offers, produce_firm_output, tick_firm_anxiety } from "../11_market/firm";
import { load_live_firm_world, save_live_firm_world } from "../11_market/live_firm_bridge";

export const rts2_firm_shop_system: system_type = {
    update(manager) {
        const firm_is_off = is(firm_market_is_running(), "equal_to", false);
        if (firm_is_off) {
            return;
        }
        const world = load_live_firm_world(manager);
        let actor_index = 0;
        while (is(actor_index, "lower_than", world.actors.length)) {
            const actor = world.actors[actor_index];
            const is_shop = is(actor.kind, "equal_to", firm_actor_kind.shop);
            if (not(is_shop)) {
                actor_index = actor_index + 1;
                continue;
            }
            plan_shop_buy_offers(world, actor.id, firm_good.coffee_beverage);
            tick_firm_anxiety(world, actor.id);
            produce_firm_output(world, actor.id, firm_good.coffee_beverage);
            actor_index = actor_index + 1;
        }
        save_live_firm_world(manager, world);
    },
};
