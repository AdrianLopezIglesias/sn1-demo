import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { with_location } from "../../04_builders/with_location";
import { with_representation } from "../../04_builders/with_representation";
import { with_view_membership } from "../../04_builders/with_view_membership";
import { with_explore_feature } from "../../04_builders/with_explore_feature";
import { with_board_game_piece } from "../../04_builders/with_board_game_piece";
import type { explore_feature_kind_type } from "../../01_types/components/explore_feature_component";
import { explore_feature_radius } from "./explore_feature";
import { vital_color_hex } from "./explore_vitals";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";

export function spawn_explore_feature_marker(
    manager: entity_manager_definition,
    kind: explore_feature_kind_type,
    section_id: string,
    x: number,
    y: number,
    view_id: number,
    color?: explore_vital_color_type,
    amount?: number,
    unknown_amount?: boolean,
): void {
    const fill = vital_color_hex(color ?? (kind === "fountain" ? "blue" : "red"));
    const label = kind === "fountain" ? "1" : unknown_amount ? "X" : String(Math.max(0, Math.round(amount ?? 1)));
    pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_explore_feature(kind, section_id, explore_feature_radius),
        with_board_game_piece(section_id, "scenery", explore_feature_radius, {
            can_pick: false,
        }),
        with_view_membership(view_id),
        with_representation(
            {
                kind: "boardGameDisc",
                size: explore_feature_radius,
                shape: kind === "fountain" ? "circle" : "triangle",
                fill_color: fill,
                border_color: "#1a1410",
                font_color: "#111111",
                label,
            },
            { x, y, space: "world" },
        ),
    );
}

export function spawn_explore_toll_markers(
    manager: entity_manager_definition,
    section_id: string,
    x: number,
    y: number,
    view_id: number,
    parts: readonly { color: explore_vital_color_type; amount: number }[],
): void {
    const n = Math.max(1, parts.length);
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i]!;
        const angle = n === 1 ? 0 : (i / n) * Math.PI * 2 - Math.PI / 2;
        const reach = n === 1 ? 0 : 22;
        spawn_explore_feature_marker(
            manager,
            "toll",
            section_id,
            x + Math.cos(angle) * reach,
            y + Math.sin(angle) * reach,
            view_id,
            part.color,
            part.amount,
        );
    }
}

export function spawn_explore_fountain_markers(
    manager: entity_manager_definition,
    section_id: string,
    x: number,
    y: number,
    view_id: number,
    colors: readonly explore_vital_color_type[],
): void {
    const n = Math.max(1, colors.length);
    for (let i = 0; i < colors.length; i++) {
        const angle = n === 1 ? 0 : (i / n) * Math.PI * 2 - Math.PI / 2;
        const reach = n === 1 ? 0 : 22;
        spawn_explore_feature_marker(
            manager,
            "fountain",
            section_id,
            x + Math.cos(angle) * reach,
            y + Math.sin(angle) * reach,
            view_id,
            colors[i],
            1,
        );
    }
}
