import type { identity_id_type } from "../../01_types/rts2/rts2_duty";

export type rts2_tech_id_type = "extraHands" | "levy" | "forge" | "cellars";

export type rts2_house_caps_type = {
    civilian: number;
    soldier: number;
    tank: number;
    stockpile: number;
};

export type rts2_tech_type = {
    id: rts2_tech_id_type;
    label: string;
    units?: Partial<Record<identity_id_type, number>>;
    stockpile?: number;
};

export const rts2_base_caps: rts2_house_caps_type = {
    civilian: 2,
    soldier: 0,
    tank: 0,
    stockpile: 200,
};

export const rts2_techs: readonly rts2_tech_type[] = [
    { id: "extraHands", label: "Extra hands", units: { civilian: 2 } },
    { id: "levy", label: "Levy", units: { soldier: 2 } },
    { id: "forge", label: "Forge", units: { tank: 1 } },
    { id: "cellars", label: "Cellars", stockpile: 80 },
];

export function house_caps_for(researched: readonly string[] = []): rts2_house_caps_type {
    const caps: rts2_house_caps_type = { ...rts2_base_caps };
    for (const id of researched) {
        const tech = rts2_techs.find((t) => t.id === id);
        if (!tech) continue;
        if (tech.stockpile) caps.stockpile += tech.stockpile;
        if (tech.units) {
            caps.civilian += tech.units.civilian ?? 0;
            caps.soldier += tech.units.soldier ?? 0;
            caps.tank += tech.units.tank ?? 0;
        }
    }
    return caps;
}

export function house_unit_cap(caps: rts2_house_caps_type): number {
    return caps.civilian + caps.soldier + caps.tank;
}
