import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rts2_unit_row_type } from "../../01_types/rts2/rts2_unit_row";
import { rts2_bag_held } from "./rts2_policy";
import { sim_config } from "../../../sim_config";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { rts2_base_rows } from "./rts2_base_rows";
import { unit_assigned_base_id, unit_identity, unit_job } from "./rts2_duty";
import { unit_preferred_mana } from "./rts2_region_lookup";
import { rts2_job_label } from "../../07_data/identities/identity_catalog";
import { goal_display_name } from "../../07_data/identities/goal_catalog";
import { unit_is_dead } from "../hp/unit_is_dead";
import { is } from "../sn1/is";
import { director_desire_strictness, director_desire_strictness_digits } from "./rts2_director_desire_strictness";
import { local_player_team_id } from "./rts2_house";
import { share_generosity } from "./rts2_share";

export function rts2_unit_rows(manager: entity_manager_definition, team_id?: string): rts2_unit_row_type[] {
    const tid = team_id ?? local_player_team_id(manager);
    const units = manager.query(["team", "location"]);
    const bases = rts2_base_rows(manager, tid);
    const rows: rts2_unit_row_type[] = [];
    for (const unit of units) {
        const team = unit.components.team!;
        if (team.id !== tid) continue;
        if (unit.components.controllable) continue;
        const identity = unit_identity(unit) ?? "civilian";
        const job = unit_job(unit);
        const assigned_base_id = unit_assigned_base_id(unit);
        const assigned = assigned_base_id == null ? undefined : bases.find((b) => b.base_id === assigned_base_id);
        const follow_unit_id = job?.kind === "follow_unit" ? job.unit_id : null;
        const bag = unit.components.mana;
        const hp = unit.components.hp;
        const dead = unit_is_dead(unit);
        const how_strict_the_worker_takes_director_desires = director_desire_strictness(unit);
        const diet = sim_config.rts2.consume[identity];
        const consume_label = diet
            ? Object.entries(diet)
                  .filter(([, n]) => (n as number) > 0)
                  .map(([c, n]) => `${n} ${c}`)
                  .join(", ")
            : "—";
        rows.push({
            unit_id: unit.id,
            type: team.unit_id ?? "unit",
            goal: dead ? "dead" : goal_display_name(unit.components.goal?.type),
            mana_colors: bag ? board_game_mana_colors.filter((c) => bag[c] > 0) : [],
            carry_held: rts2_bag_held(bag),
            carry_max: bag?.maximum ?? 0,
            hp_current: hp?.current ?? 0,
            hp_max: hp?.max ?? 0,
            consume_label,
            preferred_mana: unit_preferred_mana(unit),
            identity,
            job_kind: job?.kind ?? null,
            job_label: job ? rts2_job_label[job.kind] : "—",
            assigned_base_id,
            assigned_base_name: assigned?.name ?? "—",
            follow_unit_id,
            follow_name: follow_unit_id == null ? "—" : `#${follow_unit_id}`,
            skill_ids: unit.components.rts2_skills?.skills ?? [],
            modifiers: unit.components.has_modifiers?.modifiers ?? [],
            director_desire_strictness_digits: director_desire_strictness_digits(how_strict_the_worker_takes_director_desires),
            desire_knobs: unit.components.desire_knobs?.knobs ?? [],
            generosity: share_generosity(unit),
            born_tick: unit.components.rts2_lineage?.born_tick ?? 0,
            dead,
        });
    }
    rows.sort((left, right) => {
        const left_is_older = is(left.born_tick, "lower_than", right.born_tick);
        if (left_is_older) {
            return -1;
        }
        const right_is_older = is(right.born_tick, "lower_than", left.born_tick);
        if (right_is_older) {
            return 1;
        }
        const left_strictness = Number(left.director_desire_strictness_digits);
        const right_strictness = Number(right.director_desire_strictness_digits);
        const left_is_stricter = is(left_strictness, "larger_than", right_strictness);
        if (left_is_stricter) {
            return -1;
        }
        const right_is_stricter = is(right_strictness, "larger_than", left_strictness);
        if (right_is_stricter) {
            return 1;
        }
        const left_has_lower_id = is(left.unit_id, "lower_than", right.unit_id);
        if (left_has_lower_id) {
            return -1;
        }
        return 1;
    });
    return rows;
}
