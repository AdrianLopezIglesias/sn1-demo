import type { rts2_season_spell_type } from "../rts2/rts2_season";

// One per world. Holds the current or next spell of every season in the catalog.
export type rts2_seasons_component_type = {
    spells: rts2_season_spell_type[];
};
