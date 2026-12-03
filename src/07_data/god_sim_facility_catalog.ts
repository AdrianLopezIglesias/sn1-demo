import type { god_sim_facility_definition_type } from "../01_types/godsim/god_sim_facility_definition";
import type { god_sim_facility_id_type } from "../01_types/godsim/god_sim_facility_id";
import { god_sim_facility_ids } from "../01_types/godsim/god_sim_facility_id";

export const god_sim_facility_catalog: Record<god_sim_facility_id_type, god_sim_facility_definition_type> = {
    town_hall: {
        facility_id: "town_hall",
        name: "Town Hall",
        fill_color: "#d4b46a",
        role: "work",
        start_count: 1,
        makes_work: true,
    },
    field: {
        facility_id: "field",
        name: "Field",
        fill_color: "#c8b030",
        role: "harvest",
        start_count: 2,
        makes_work: false,
    },
    well: {
        facility_id: "well",
        name: "Well",
        fill_color: "#4a8adf",
        role: "harvest",
        start_count: 1,
        makes_work: false,
    },
    grove: {
        facility_id: "grove",
        name: "Grove",
        fill_color: "#5a8a3a",
        role: "harvest",
        start_count: 1,
        makes_work: false,
    },
    pit: {
        facility_id: "pit",
        name: "Pit",
        fill_color: "#7a7068",
        role: "harvest",
        start_count: 1,
        makes_work: false,
    },
    mill: {
        facility_id: "mill",
        name: "Mill",
        fill_color: "#c8b8a0",
        role: "craft",
        start_count: 1,
        makes_work: false,
    },
    yard: {
        facility_id: "yard",
        name: "Yard",
        fill_color: "#a07848",
        role: "craft",
        start_count: 0,
        makes_work: false,
    },
    hearth: {
        facility_id: "hearth",
        name: "Hearth",
        fill_color: "#c05030",
        role: "craft",
        start_count: 1,
        makes_work: false,
    },
    kitchen: {
        facility_id: "kitchen",
        name: "Kitchen",
        fill_color: "#3c9a58",
        role: "craft",
        start_count: 1,
        makes_work: false,
    },
    house: {
        facility_id: "house",
        name: "House",
        fill_color: "#b89878",
        role: "work",
        start_count: 0,
        makes_work: true,
    },
};

export function get_god_sim_facility(facility_id: string): god_sim_facility_definition_type | undefined {
    if (!(god_sim_facility_ids as readonly string[]).includes(facility_id)) {
        return undefined;
    }
    return god_sim_facility_catalog[facility_id as god_sim_facility_id_type];
}

export function god_sim_start_facilities(): god_sim_facility_id_type[] {
    const out: god_sim_facility_id_type[] = [];
    for (const id of god_sim_facility_ids) {
        const def = god_sim_facility_catalog[id];
        for (let n = 0; n < def.start_count; n++) out.push(id);
    }
    return out;
}
