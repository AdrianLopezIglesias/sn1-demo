import type { entity_type } from "../01_types/entity";
import type { explore_vital_color_type } from "../01_types/explore/explore_vital_color";

export const with_explore_fountain =
    (restore_colors: readonly explore_vital_color_type[]) =>
    (e: entity_type): entity_type => {
        e.components.explore_fountain = {
            kind: "fountain",
            restore_colors: [...restore_colors],
        };
        return e;
    };
