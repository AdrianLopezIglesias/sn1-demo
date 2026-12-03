import type { explore_vital_color_type } from "../01_types/explore/explore_vital_color";

export type explore_challenge_template_type = {
    template_id: string;
    name: string;
    toll_color: explore_vital_color_type;
    toll_amount: number;
    toll_unknown?: boolean;
    body: string;
};

export const explore_challenge_templates: Record<string, explore_challenge_template_type> = {
    heat: {
        template_id: "heat",
        name: "Heat",
        toll_color: "red",
        toll_amount: 1,
        body: "The air bites. Entering spends 1 Red. The room stays. You can leave after you pay.",
    },
    rot: {
        template_id: "rot",
        name: "Rot",
        toll_color: "green",
        toll_amount: 1,
        body: "Damp growth fills the floor. Entering spends 1 Green. Come back only if you can pay again.",
    },
    glare: {
        template_id: "glare",
        name: "Glare",
        toll_color: "yellow",
        toll_amount: 1,
        body: "A hard light sits in the room. Entering spends 1 Yellow. It does not clear.",
    },
    chill: {
        template_id: "chill",
        name: "Chill",
        toll_color: "blue",
        toll_amount: 1,
        body: "Cold holds the walls. Entering spends 1 Blue. Walk out after the toll.",
    },
    blight: {
        template_id: "blight",
        name: "Blight",
        toll_color: "purple",
        toll_amount: 1,
        body: "A wrong color stains the air. Entering spends 1 Purple. The stain stays.",
    },
};

export const explore_challenge_template_ids: readonly string[] = ["heat", "rot", "glare", "chill", "blight"];

export function get_explore_challenge_template(template_id: string): explore_challenge_template_type | undefined {
    return explore_challenge_templates[template_id];
}

const challenge_template_id_by_color: Record<explore_vital_color_type, string> = {
    red: "heat",
    green: "rot",
    yellow: "glare",
    blue: "chill",
    purple: "blight",
};

export function explore_challenge_template_id_for_color(color: explore_vital_color_type): string {
    return challenge_template_id_by_color[color];
}
