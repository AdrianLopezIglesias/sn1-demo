import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";
import type { explore_challenge_component_type, explore_toll_part_type } from "../../01_types/components/explore_challenge_component";
import type { explore_fountain_component_type } from "../../01_types/components/explore_fountain_component";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";
import { explore_vital_colors } from "../../01_types/explore/explore_vital_color";
import { get_explore_challenge_template } from "../../07_data/explore_challenge_catalog";
import { fill_vitals_from_fountain } from "./explore_vitals";

export function find_challenge_entity(manager: entity_manager_definition, section_id: string): entity_type | undefined {
    for (const e of manager.query(["board_game_section", "explore_challenge"])) {
        if (e.components.board_game_section!.section_id === section_id) return e;
    }
    return undefined;
}

export function find_challenge(manager: entity_manager_definition, section_id: string): explore_challenge_component_type | undefined {
    return find_challenge_entity(manager, section_id)?.components.explore_challenge;
}

export function find_fountain_entity(manager: entity_manager_definition, section_id: string): entity_type | undefined {
    for (const e of manager.query(["board_game_section", "explore_fountain"])) {
        if (e.components.board_game_section!.section_id === section_id) return e;
    }
    return undefined;
}

export function find_fountain(manager: entity_manager_definition, section_id: string): explore_fountain_component_type | undefined {
    return find_fountain_entity(manager, section_id)?.components.explore_fountain;
}

export function room_has_fountain(manager: entity_manager_definition, section_id: string): boolean {
    return !!find_fountain(manager, section_id);
}

export function fountain_restores_all(fountain: explore_fountain_component_type): boolean {
    return explore_vital_colors.every((color) => fountain.restore_colors.includes(color));
}

export function fountain_restore_text(fountain: explore_fountain_component_type): string {
    if (fountain_restores_all(fountain)) return "fills all bars";
    const tags = fountain.restore_colors.map((color) => color[0]!.toUpperCase());
    return `fills ${tags.join(" ")}`;
}

export function apply_fountain_in_room(
    manager: entity_manager_definition,
    section_id: string,
): explore_fountain_component_type | undefined {
    const fountain = find_fountain(manager, section_id);
    if (!fountain) return undefined;
    fill_vitals_from_fountain(manager, fountain.restore_colors);
    return fountain;
}

export function fountain_card_body(fountain: explore_fountain_component_type): string {
    if (fountain_restores_all(fountain)) {
        return "The main fountain. Every vital bar fills to its current max. Change your bag first, then drink, then plan the next path.";
    }
    const tag = fountain.restore_colors[0]?.[0]?.toUpperCase() ?? "?";
    return `This fountain restores ${tag} to current max. Other bars stay as they are.`;
}

export type resolved_explore_toll_type = {
    template_id: string;
    name: string;
    toll_color: explore_vital_color_type;
    toll_amount: number;
    tolls: explore_toll_part_type[];
    toll_unknown?: boolean;
    body: string;
};

export function challenge_toll_parts(challenge: {
    template_id: string;
    toll_amount?: number;
    tolls?: explore_toll_part_type[];
}): explore_toll_part_type[] {
    if (challenge.tolls && challenge.tolls.length > 0) return challenge.tolls;
    const t = get_explore_challenge_template(challenge.template_id);
    if (!t) return [];
    return [
        {
            color: t.toll_color,
            amount: challenge.toll_amount ?? t.toll_amount,
        },
    ];
}

export function resolve_challenge_toll(challenge: {
    template_id: string;
    toll_amount?: number;
    tolls?: explore_toll_part_type[];
}): resolved_explore_toll_type | undefined {
    const parts = challenge_toll_parts(challenge);
    const t = get_explore_challenge_template(challenge.template_id);
    const primary = parts[0];
    if (!primary) return undefined;
    const spend = parts.map((part) => `${part.amount} ${part.color[0]!.toUpperCase()}`).join(", ");
    return {
        template_id: t?.template_id ?? challenge.template_id,
        name: t?.name ?? challenge.template_id,
        toll_color: primary.color,
        toll_amount: primary.amount,
        tolls: parts,
        toll_unknown: t?.toll_unknown,
        body: `Entering spends ${spend}. The room stays. You can leave after you pay.`,
    };
}

export function challenge_toll_text(challenge: { template_id: string; toll_amount?: number; tolls?: explore_toll_part_type[] }): string {
    const parts = challenge_toll_parts(challenge);
    if (parts.length === 0) return challenge.template_id;
    return parts.map((part) => `-${part.amount}${part.color[0]!.toUpperCase()}`).join(" ");
}
