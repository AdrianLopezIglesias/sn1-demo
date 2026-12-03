import { sim_config } from "../../../sim_config";
import { is } from "../sn1/is";

export enum rts2_economy_mode {
    director = "director",
    basic_market = "basic_market",
    firm_market = "firm_market",
}

export function firm_system_is_enabled(): boolean {
    return is(sim_config.rts2.firm_system_enabled, "equal_to", true);
}

export function rts2_economy_mode_of(): rts2_economy_mode {
    const firm_is_on = firm_system_is_enabled();
    if (firm_is_on) {
        return rts2_economy_mode.firm_market;
    }
    const basic_market_is_on = is(sim_config.rts2.market_system_enabled, "equal_to", true);
    if (basic_market_is_on) {
        return rts2_economy_mode.basic_market;
    }
    return rts2_economy_mode.director;
}

export function firm_market_is_running(): boolean {
    return is(rts2_economy_mode_of(), "equal_to", rts2_economy_mode.firm_market);
}

export function transformer_uses_basic_market(): boolean {
    const mode = rts2_economy_mode_of();
    const is_basic_market = is(mode, "equal_to", rts2_economy_mode.basic_market);
    if (is_basic_market) {
        return true;
    }
    const is_firm_market = is(mode, "equal_to", rts2_economy_mode.firm_market);
    if (is_firm_market) {
        return true;
    }
    return false;
}
