export type personality_type = "aggressive" | "cowardly" | "explorer" | "healer" | "leader";

export type personality_component_type = {
    traits: Set<personality_type>;
};
