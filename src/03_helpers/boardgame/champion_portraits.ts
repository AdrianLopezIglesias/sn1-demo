const portrait_by_name: Record<string, string> = {
    rune: "champ_rune",
    ivy: "champ_ivy",
    nyx: "champ_nyx",
    ash: "champ_ash",
    fen: "champ_fen",
    sol: "champ_sol",
    wall: "champ_wall",
    onn: "champ_onn",
    voidspark: "champ_voidspark",
    voidwisp: "champ_voidspark",
    ean: "champ_ean",
};

const portrait_by_id: Record<string, string> = {
    p1_c1: "champ_rune",
    p1_c2: "champ_ivy",
    p1_c3: "champ_nyx",
    p2_c1: "champ_ash",
    p2_c2: "champ_fen",
    p2_c3: "champ_sol",
};

export function champion_portrait_asset_id(champion_id?: string, name?: string): string | undefined {
    if (name) {
        const by_name = portrait_by_name[name.toUpperCase()];
        if (by_name) return by_name;
    }
    if (champion_id && portrait_by_id[champion_id]) return portrait_by_id[champion_id];
    return undefined;
}
