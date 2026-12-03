import type { share_book_type } from "../01_types/components/share_state_component";
import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { team_id_type } from "../01_types/components/team_component";
import { with_team } from "../04_builders/with_team";
import { with_location } from "../04_builders/with_location";
import { with_goal } from "../04_builders/with_goal";
import { with_action } from "../04_builders/with_action";
import { with_draggable } from "../04_builders/with_draggable";
import { with_sight } from "../04_builders/with_sight";
import { with_attack } from "../04_builders/with_attack";
import { with_chunk } from "../04_builders/with_chunk";
import { with_awareness } from "../04_builders/with_awareness";
import { with_collision } from "../04_builders/with_collision";
import { with_selectionable } from "../04_builders/with_selectionable";
import { with_hp } from "../04_builders/with_hp";
import { with_personality } from "../04_builders/with_personality";
import type { personality_type } from "../01_types/components/personality_component";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { identity_id_type } from "../01_types/rts2/rts2_duty";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { with_memory } from "../04_builders/with_memory";
import { with_share_memory } from "../04_builders/with_share_memory";
import { with_speed } from "../04_builders/with_speed";
import type { rng_definition } from "../02_engine/rng";
import { with_path } from "../04_builders/with_path";
import { sim_config } from "../../sim_config";
import { with_brain } from "../04_builders/with_brain";
import { with_mana } from "../04_builders/with_mana";
import { with_mana_hunt } from "../04_builders/with_mana_hunt";
import { with_rts2_duty } from "../04_builders/with_rts2_duty";
import { with_desire_table } from "../04_builders/with_desire_table";
import { with_director_desire_strictness } from "../04_builders/with_director_desire_strictness";
import {
    highest_director_desire_strictness,
    lowest_director_desire_strictness,
} from "../01_types/components/director_desire_strictness_component";
import { with_rts2_inner } from "../04_builders/with_rts2_inner";
import { with_rts2_skills } from "../04_builders/with_rts2_skills";
import { with_has_modifiers } from "../04_builders/with_has_modifiers";
import { with_firm_wallet } from "../04_builders/with_firm_wallet";
import { firm_starting_worker_credits } from "../11_market/firm_types";
import { mana_colors_with_pref, nearest_owned_base_id } from "../03_helpers/rts2/base_reference_region";
import { default_job, inner_resolvers_for, roles_for } from "../07_data/identities/identity_catalog";
import { stamp_self_desire_rows } from "../03_helpers/rts2/rts2_desire";
import { set_week_knobs } from "../03_helpers/rts2/rts2_desire_knobs";
import type { rts2_sex_type } from "../01_types/rts2/mate";
import { with_rts2_sex } from "../04_builders/with_rts2_sex";
import { with_mate_state } from "../04_builders/with_mate_state";
import { with_rts2_lineage } from "../04_builders/with_rts2_lineage";
import { with_rts2_stats } from "../04_builders/with_rts2_stats";
import { with_rts2_sight } from "../04_builders/with_rts2_sight";
import { curiosity_start } from "../07_data/identities/sight";
import { with_share_generosity } from "../04_builders/with_share_generosity";
import { with_share_state } from "../04_builders/with_share_state";
import { with_banking } from "../04_builders/with_banking";
import { roll_founder_banking, roll_founder_distance_weight } from "../03_helpers/rts2/rts2_banking";
import { roll_founder_aptitudes, roll_founder_skills, type rts2_skill_birth_type } from "../03_helpers/rts2/rts2_skill_genes";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";
import { with_rts2_aptitudes } from "../04_builders/with_rts2_aptitudes";
import { with_rts2_mastery } from "../04_builders/with_rts2_mastery";
import type { rts2_aptitude_values_type } from "../01_types/rts2/rts2_aptitude";
import { roll_founder_generosity, roll_founder_gratitude, roll_founder_naiveness } from "../03_helpers/rts2/rts2_share";
import type { entity_type } from "../01_types/entity";
import type { worker_body_type } from "../07_data/identities/genetics";
import { innate_skills_for, rts2_crafting_identities } from "../07_data/skills/skill_catalog";
import { with_rts2_crafter } from "../04_builders/with_rts2_crafter";
import { get_rts2_upkeep, upkeeps_for } from "../07_data/upkeeps/upkeep_catalog";

// How the worker came to be: her lineage and inherited genes. Her knobs come from her week, worked out at birth.
export type spawn_unit_birth_type = {
    born_tick?: number;
    parent_id?: number | null;
    father_id?: number | null;
    sex?: rts2_sex_type;
    generation?: number;
    ancestor_ids?: readonly number[];
    generosity?: number;
    // The trust she starts with in strangers (in worth), and the extra trust she adds on what she receives.
    naiveness?: number;
    gratitude?: number;
    banking?: number;
    distance_weight?: number;
    // A child's copy of her mother's trade books.
    books?: Readonly<Record<number, share_book_type>>;
    body?: worker_body_type;
    // A child's inherited aptitudes and skills. A founder rolls her own.
    aptitudes?: rts2_aptitude_values_type;
    skills?: rts2_skill_birth_type;
    // A founder who must know these skills, first, on top of what she rolls (see roll_founder_skills).
    required_skills?: readonly rts2_skill_id_type[];
};

// Every worker, founder or child, starts with the goods her needs ask for in this many hours (two days), and no more.
export const starting_supply_hours = 48;

export function spawn_unit(
    manager: entity_manager_definition,
    rng: rng_definition,
    team_id: team_id_type,
    x: number,
    y: number,
    traits: personality_type[],
    unit_id: string = "basic",
    base_id?: number,
    preferred_mana?: board_game_mana_color_type,
    identity: identity_id_type = "civilian",
    birth: spawn_unit_birth_type = {},
): entity_type {
    const stats = sim_config.unit_types[unit_id as keyof typeof sim_config.unit_types] || sim_config.unit_types.basic;
    // A given body (a chunky or fast founder, or a child) replaces the unit type's hp, speed and carry.
    const carry = birth.body?.carry ?? sim_config.rts2.carry[identity] ?? sim_config.rts2.carry.civilian;
    const hp = birth.body?.hp ?? stats.hp;
    const speed = birth.body?.speed ?? stats.speed;
    var e = pipe(
        manager.spawn(),
        with_team(team_id, unit_id),
        with_location(x, y, 0),
        with_goal(),
        with_action(),
        with_path(),
        with_draggable(),
        with_sight(stats.sight_range),
        with_hp(hp),
        with_selectionable(),
        with_collision(stats.collision_radius),
        with_speed(speed),
        with_awareness(),
        with_chunk(),
        with_personality(traits),
        with_mana(carry),
    );
    const diet = sim_config.rts2.consume[identity];
    if (diet && e.components.mana) {
        const bag = e.components.mana;
        for (const [id, need] of Object.entries(diet)) {
            const n = need as number;
            bag[id as rts2_resource_id_type] = Math.min(bag.maximum, n * 10);
        }
    }
    if (e.components.mana) {
        const bag = e.components.mana;
        for (const upkeep_id of upkeeps_for(identity)) {
            const upkeep = get_rts2_upkeep(upkeep_id);
            if (!upkeep) continue;
            const have = bag[upkeep.resource_id] ?? 0;
            // She starts with just enough for her first two days: every charge that can come due in any 48 hours.
            const start_amount = upkeep.amount * Math.ceil(starting_supply_hours / upkeep.period_hours);
            bag[upkeep.resource_id] = Math.min(bag.maximum, Math.max(have, start_amount));
        }
    }
    if (stats.damage > 0) {
        pipe(e, with_attack(stats.damage, stats.attack_range, stats.attack_cooldown + rng.generate_int(-50, 50)));
    }
    let brain = "standard";
    if (manager.query(["rts2_dock"]).length > 0) {
        brain = "rts2";
    } else {
        if (team_id != "p1") {
            brain = "strategic";
        }
        if (team_id != "P4") {
            brain = "pragmatic";
        }
    }
    pipe(e, with_memory(), with_share_memory(450), with_brain(brain));
    // Without a given sex, even ids are female and odd ids male, so a group of spawns comes out mixed.
    const sex: rts2_sex_type = birth.sex ?? (e.id % 2 === 0 ? "female" : "male");
    const banking_value = birth.banking ?? roll_founder_banking(rng);

    const hunt_base_id = base_id ?? nearest_owned_base_id(manager, team_id, x, y);
    const color_rank = mana_colors_with_pref(rng, preferred_mana);
    const color = preferred_mana ?? color_rank[0] ?? null;
    const job = default_job(identity, {
        base_id: hunt_base_id,
        color,
        x,
        y,
    });
    const director_desire_strictness = rng.generate(lowest_director_desire_strictness, highest_director_desire_strictness);
    pipe(
        e,
        with_mana_hunt(job && "base_id" in job ? job.base_id : hunt_base_id, color_rank, sim_config.rts2.exploration_range),
        with_rts2_duty(identity, roles_for(identity), job),
        with_rts2_inner(inner_resolvers_for(identity)),
        with_rts2_lineage({
            born_tick: birth.born_tick ?? 0,
            parent_id: birth.parent_id ?? null,
            father_id: birth.father_id ?? null,
            generation: birth.generation ?? 0,
            ancestor_ids: [...(birth.ancestor_ids ?? [])],
        }),
        with_rts2_stats(),
        with_rts2_sight(),
        with_desire_table([]),
        with_has_modifiers(),
        with_director_desire_strictness(director_desire_strictness),
        with_firm_wallet(firm_starting_worker_credits),
        with_share_generosity(birth.generosity ?? roll_founder_generosity(rng)),
        with_banking(banking_value, birth.distance_weight ?? roll_founder_distance_weight(rng)),
        with_rts2_aptitudes(birth.aptitudes ?? roll_founder_aptitudes(rng)),
        with_share_state(birth.naiveness ?? roll_founder_naiveness(rng), birth.books, birth.gratitude ?? roll_founder_gratitude(rng)),
    );
    pipe(e, with_rts2_sex(sex), with_mate_state());
    // Skills: a child's come from her parents, a founder rolls a few her aptitudes can read.
    // Only crafting identities have skills and mastery.
    const crafts = rts2_crafting_identities.includes(identity);
    const skill_birth: rts2_skill_birth_type = crafts
        ? (birth.skills ?? roll_founder_skills(rng, e, innate_skills_for(identity, sex), birth.required_skills))
        : { skills: [], mastery: {} };
    pipe(e, with_rts2_skills(skill_birth.skills));
    if (crafts) {
        pipe(e, with_rts2_mastery(skill_birth.mastery));
    }
    // A worker who knows a skill carries a small crafter, so they can brew for themself.
    const own_skills = skill_birth.skills;
    const first_skill = own_skills[0];
    if (first_skill !== undefined) {
        pipe(
            e,
            with_rts2_crafter({
                slot_cap: carry,
                thread_count: 1,
                auto_skill_id: first_skill,
                provides: [],
            }),
        );
    }
    // Her knobs come from her week: what she uses, and the ingredients of what she can make for it with her recipes.
    set_week_knobs(e, identity);
    stamp_self_desire_rows(e, identity);
    // Every worker is born with some curiosity, spent to explore rooms she has never walked into.
    if (e.components.rts2_sight !== undefined && e.components.mana !== undefined) {
        e.components.mana.curiosity = curiosity_start;
    }
    return e;
}
