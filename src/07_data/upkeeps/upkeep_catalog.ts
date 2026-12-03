import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import { rts2_modifier_types } from "../../01_types/rts2/rts2_modifier";
import { type rts2_upkeep_definition_type, type rts2_upkeep_id_type, rts2_upkeep_ids } from "../../01_types/rts2/rts2_upkeep";
import { upkeep_base_period_hours as base, upkeep_period_multiplier, rts2_week_hours } from "./upkeep_periods";
import { upkeep_live_multiplier } from "../../03_helpers/rts2/rts2_tempo";

// The base periods and the multiplier live in upkeep_periods.ts.
export { upkeep_period_multiplier, rts2_week_hours };

// A need's period after the multiplier and the Settings tab's need speed, rounded up to a whole hour.
// Periods and descriptions are getters, so a change of need speed takes hold on the next tick.
function period(base_hours: number): number {
    return Math.max(1, Math.ceil(base_hours * upkeep_live_multiplier()));
}

// "every 4 hours", "every 2 days", "every 4 weeks": how the period reads in a need's description.
function every(base_hours: number): string {
    const hours = period(base_hours);
    if (hours % rts2_week_hours === 0) {
        const weeks = hours / rts2_week_hours;
        return weeks === 1 ? "every week" : `every ${weeks} weeks`;
    }
    if (hours % 24 === 0) {
        const days = hours / 24;
        return days === 1 ? "every day" : `every ${days} days`;
    }
    return hours === 1 ? "every hour" : `every ${hours} hours`;
}

const sun: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.sun,
    label: "sun",
    get description() {
        return `${every(base.sun)} eat 1 sun or lose 7.5% hp`;
    },
    get period_hours() {
        return period(base.sun);
    },
    resource_id: "sun",
    amount: 1,
    fail_hp: 3,
    fail_max_frac: 0.075,
};

const caffdep: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.caffdep,
    label: "caffdep",
    get description() {
        return `${every(base.caffdep)} drink 1 coffee beverage or lose 5 hp`;
    },
    get period_hours() {
        return period(base.caffdep);
    },
    resource_id: "coffee_beverage",
    amount: 1,
    fail_hp: 4,
    on_pay_modifier: rts2_modifier_types.energyzed1,
};

const sassy: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.sassy,
    label: "sassy",
    get description() {
        return `${every(base.sassy)} consume 1 sassy or lose 4 hp`;
    },
    get period_hours() {
        return period(base.sassy);
    },
    resource_id: "sassy",
    amount: 1,
    fail_hp: 3,
};

// Tier 1 need: picked straight from a fruit deposit.
const hunger: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.hunger,
    label: "hunger",
    get description() {
        return `${every(base.hunger)} eat 1 fruit or lose 3 hp`;
    },
    get period_hours() {
        return period(base.hunger);
    },
    resource_id: "fruit",
    amount: 1,
    fail_hp: 2,
};

// Tier 2 need: pressed from fruit and water.
const thirst: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.thirst,
    label: "thirst",
    get description() {
        return `${every(base.thirst)} drink 1 juice or lose 4 hp`;
    },
    get period_hours() {
        return period(base.thirst);
    },
    resource_id: "juice",
    amount: 1,
    fail_hp: 3,
};

// Tier 3 need: baked from a dough and a juice.
const treat: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.treat,
    label: "treat",
    get description() {
        return `${every(base.treat)} eat 1 cake or lose 5 hp`;
    },
    get period_hours() {
        return period(base.treat);
    },
    resource_id: "cake",
    amount: 1,
    fail_hp: 4,
};

// Weekly needs: each is paid with one tier 4 good, once every 7 days.
const comfort: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.comfort,
    label: "comfort",
    get description() {
        return `${every(base.comfort)} use 1 quilt or lose 8 hp`;
    },
    get period_hours() {
        return period(base.comfort);
    },
    resource_id: "quilt",
    amount: 1,
    fail_hp: 8,
};

const light: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.light,
    label: "light",
    get description() {
        return `${every(base.light)} use 1 lantern or lose 8 hp`;
    },
    get period_hours() {
        return period(base.light);
    },
    resource_id: "lantern",
    amount: 1,
    fail_hp: 8,
};

const beauty: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.beauty,
    label: "beauty",
    get description() {
        return `${every(base.beauty)} use 1 vase or lose 8 hp`;
    },
    get period_hours() {
        return period(base.beauty);
    },
    resource_id: "vase",
    amount: 1,
    fail_hp: 8,
};

const feast: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.feast,
    label: "feast",
    get description() {
        return `${every(base.feast)} use 1 banquet or lose 8 hp`;
    },
    get period_hours() {
        return period(base.feast);
    },
    resource_id: "banquet",
    amount: 1,
    fail_hp: 8,
};

const spirit: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.spirit,
    label: "spirit",
    get description() {
        return `${every(base.spirit)} use 1 charm or lose 10 hp`;
    },
    get period_hours() {
        return period(base.spirit);
    },
    resource_id: "charm",
    amount: 1,
    fail_hp: 10,
};

const rest: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.rest,
    label: "rest",
    get description() {
        return `${every(base.rest)} use 1 bed or lose 8 hp`;
    },
    get period_hours() {
        return period(base.rest);
    },
    resource_id: "bed",
    amount: 1,
    fail_hp: 8,
};

// Every 4 hours (at the default need speed): a quick snack of berries.
const snack: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.snack,
    label: "snack",
    get description() {
        return `${every(base.snack)} eat 1 berry or lose 2 hp`;
    },
    get period_hours() {
        return period(base.snack);
    },
    resource_id: "berry",
    amount: 1,
    fail_hp: 2,
};

// Every 12 hours: a cup of tea to calm down.
const calm: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.calm,
    label: "calm",
    get description() {
        return `${every(base.calm)} drink 1 tea or lose 3 hp`;
    },
    get period_hours() {
        return period(base.calm);
    },
    resource_id: "tea",
    amount: 1,
    fail_hp: 3,
};

// Every day: a soap to wash with.
const clean: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.clean,
    label: "clean",
    get description() {
        return `${every(base.clean)} use 1 soap or lose 4 hp`;
    },
    get period_hours() {
        return period(base.clean);
    },
    resource_id: "soap",
    amount: 1,
    fail_hp: 4,
};

// Every 3 days: a picnic.
const joy: rts2_upkeep_definition_type = {
    id: rts2_upkeep_ids.joy,
    label: "joy",
    get description() {
        return `${every(base.joy)} enjoy 1 picnic or lose 6 hp`;
    },
    get period_hours() {
        return period(base.joy);
    },
    resource_id: "picnic",
    amount: 1,
    fail_hp: 6,
};

export const rts2_upkeep_list: readonly rts2_upkeep_definition_type[] = [
    sun,
    caffdep,
    sassy,
    hunger,
    thirst,
    treat,
    comfort,
    light,
    beauty,
    feast,
    spirit,
    rest,
    snack,
    calm,
    clean,
    joy,
];

export const rts2_identity_upkeeps: Record<identity_id_type, readonly rts2_upkeep_id_type[]> = {
    civilian: [
        rts2_upkeep_ids.sun,
        rts2_upkeep_ids.caffdep,
        rts2_upkeep_ids.sassy,
        rts2_upkeep_ids.hunger,
        rts2_upkeep_ids.thirst,
        rts2_upkeep_ids.treat,
        rts2_upkeep_ids.comfort,
        rts2_upkeep_ids.light,
        rts2_upkeep_ids.beauty,
        rts2_upkeep_ids.feast,
        rts2_upkeep_ids.spirit,
        rts2_upkeep_ids.rest,
        rts2_upkeep_ids.snack,
        rts2_upkeep_ids.calm,
        rts2_upkeep_ids.clean,
        rts2_upkeep_ids.joy,
    ],
    soldier: [],
    tank: [],
};

// Tier 4: a hurt worker takes one remedy and gets back up to heal_hp.
// She only takes it when she is missing at least heal_hp, so no remedy is wasted.
export const rts2_remedy = {
    resource_id: "remedy",
    heal_hp: 10,
} as const;

export function upkeeps_for(identity: identity_id_type): rts2_upkeep_id_type[] {
    return [...rts2_identity_upkeeps[identity]];
}

export function get_rts2_upkeep(upkeep_id: string): rts2_upkeep_definition_type | undefined {
    return rts2_upkeep_list.find((def) => def.id === upkeep_id);
}

export function all_rts2_upkeeps(): rts2_upkeep_definition_type[] {
    return [...rts2_upkeep_list];
}
