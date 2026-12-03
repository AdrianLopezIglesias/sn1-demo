import type { goal_component_type } from "../../01_types/components/goal_component";

export const rts2_goal_label: Record<goal_component_type["type"], string> = {
    idle: "idle",
    go: "going",
    attack: "attacking",
    flee: "fleeing",
    roam: "roaming",
    capture: "capturing",
    protect: "protecting",
    follow: "following",
    pickMana: "picking",
    dropMana: "dropping",
    hold: "holding",
    meet: "meeting",
};

export function goal_display_name(type: string | undefined): string {
    if (!type) return "—";
    return rts2_goal_label[type as goal_component_type["type"]] ?? type;
}
