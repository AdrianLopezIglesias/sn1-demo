import { is } from "../../../03_helpers/sn1/is";
import { is_missing } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import { desire_rows_from_seeds, replace_desire_source } from "../../../03_helpers/rts2/rts2_desire";
import { unit_identity } from "../../../03_helpers/rts2/rts2_duty";
import { team_home_base, team_units } from "../../../09_systems/director/director_helpers";
import type { director_instruction_type } from "../../../09_systems/director/director_instruction";
import { home_desire_seeds } from "../home_desire_seeds";

export const broadcast_desires_instruction: director_instruction_type = {
    id: "broadcast_desires",
    target: "civilian",
    execute(manager, team_id) {
        const home = team_home_base(manager, team_id);
        if (is_missing(home)) {
            return;
        }
        const director_rows = desire_rows_from_seeds(home.id, "director", home_desire_seeds);
        const units = team_units(manager, team_id);
        for (const unit of units) {
            const identity = unit_identity(unit);
            const unit_is_civilian = is(identity, "equal_to", "civilian");
            if (not(unit_is_civilian)) {
                continue;
            }
            replace_desire_source(unit, "director", director_rows);
        }
    },
};
