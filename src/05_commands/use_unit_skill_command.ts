import type { command_handler_type } from "./command_handler";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";
import { pay_skill } from "../07_data/skills/skill_catalog";

export const use_unit_skill_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const unit_id = payload.unit_id;
        const skill_id = payload.skill_id as rts2_skill_id_type;
        if (typeof unit_id !== "number") return;
        if (typeof skill_id !== "string") return;
        const unit = manager.get(unit_id);
        if (!unit) return;
        const skills = unit.components.rts2_skills?.skills;
        if (!skills?.includes(skill_id)) return;
        const bag = unit.components.mana;
        if (!bag) return;
        pay_skill(bag, skill_id);
    },
};
