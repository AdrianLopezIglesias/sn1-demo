import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_view_membership } from "../04_builders/with_view_membership";
import { with_board_game_box_section } from "../04_builders/with_board_game_section";
import { with_board_game_piece } from "../04_builders/with_board_game_piece";
import { with_board_game_champion } from "../04_builders/with_board_game_champion";
import { champion_template_by_id } from "../07_data/boardgame001_champions";
import { empty_board_game_mana } from "../03_helpers/boardgame/mana_colors";
import { champion_card_gap, champion_card_h, champion_card_w } from "../03_helpers/boardgame/champion_card_layout";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";
import { champion_entities, find_champion, find_champion_marker } from "../03_helpers/boardgame/get_board_game_combat";
import { find_view_by_name } from "../03_helpers/view/view_helpers";
import { get_match_flow, insert_summoned_champion_into_turn_order } from "../03_helpers/boardgame/match_flow";
import { get_board_view } from "../03_helpers/boardgame/board_camera";

const marker_radius = 18;
const p1_color = "#1a8cff";
const p2_color = "#ff3355";
const slot_pool = ["C1", "C2", "C3", "S1", "S2", "S3", "S4"];

function next_slot(manager: entity_manager_definition, player_id: string): string | null {
    const used = new Set(
        champion_entities(manager)
            .map((e) => e.components.board_game_champion!)
            .filter((c) => c.player_id === player_id)
            .map((c) => c.slot),
    );
    return slot_pool.find((slot) => !used.has(slot)) ?? null;
}

function next_card_center(manager: entity_manager_definition, player_id: string): { x: number; y: number } | null {
    const homes = champion_entities(manager)
        .filter((e) => e.components.board_game_champion!.player_id === player_id)
        .map((e) => e.components.board_game_section)
        .filter((s): s is NonNullable<typeof s> => !!s && s.kind === "box");
    if (homes.length === 0) return null;
    homes.sort((a, b) => a.center.y - b.center.y);
    const last = homes[homes.length - 1];
    return {
        x: last.center.x,
        y: last.center.y + champion_card_h + champion_card_gap,
    };
}

export function spawn_summoned_champion(
    manager: entity_manager_definition,
    caster_champion_id: string,
    template_id: string,
): string | null {
    const caster_marker = find_champion_marker(manager, caster_champion_id);
    const caster_piece = caster_marker?.components.board_game_piece;
    const caster_loc = caster_marker?.components.location;
    if (!caster_piece || !caster_loc) return null;

    const player_id = caster_piece.owner_player_id;
    if (!player_id) return null;
    const caster_champ = find_champion(manager, caster_champion_id);
    const template = champion_template_by_id(template_id);
    if (!template) return null;

    const slot = next_slot(manager, player_id);
    const card = next_card_center(manager, player_id);
    const main = find_view_by_name(manager, "main");
    if (!slot || !card || !main) return null;

    const champion_id = `${player_id}_${slot}`;
    const home_section_id = `champ_${player_id}_${slot}`;
    const life = template.life_points ?? 12;
    const base_ap = template.base_ap ?? 1;
    const owner_color = player_id === "p1" ? p1_color : p2_color;

    pipe(
        manager.spawn(),
        with_location(card.x, card.y, 0),
        with_board_game_box_section(home_section_id, "champion_home", card.x, card.y, champion_card_w, champion_card_h),
        with_board_game_champion({
            champion_id,
            player_id,
            slot,
            name: template.name,
            life_points: life,
            life_points_max: life,
            base_ap,
            mana: empty_board_game_mana(),
            keys: [],
            move_ids: [...template.move_ids],
            statuses: [],
            behavior: caster_champ?.behavior ?? null,
        }),
        with_view_membership(main.id),
    );

    const mx = caster_loc.x.value + 16;
    const my = caster_loc.y.value - 16;
    pipe(
        manager.spawn(),
        with_location(mx, my, 0),
        with_board_game_piece(caster_piece.section_id, "champion_marker", marker_radius, {
            can_pick: true,
            champion_id,
            home_section_id,
            owner_player_id: player_id,
        }),
        with_view_membership(main.id),
        with_representation(
            {
                kind: "boardGameDisc",
                size: marker_radius,
                content_scale: 2.5,
                shape: "circle",
                fill_color: "#1c1814",
                border_color: owner_color,
                font_color: "#ffffff",
                label: slot,
                icon_asset_id: champion_portrait_asset_id(champion_id, template.name),
            },
            { x: mx, y: my, space: get_board_view(manager) ? "world" : "screen" },
        ),
    );

    const flow = get_match_flow(manager);
    if (flow) insert_summoned_champion_into_turn_order(manager, flow, champion_id);
    return champion_id;
}
