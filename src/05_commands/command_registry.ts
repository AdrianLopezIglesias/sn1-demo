import type { command_handler_type } from "./command_handler";
import { destroy_entity_command } from "./destroy_entity_command";
import { damage_entity_command } from "./damage_entity_command";
import { spawn_projectile_command } from "./spawn_projectile_command";
import { select_unit_command } from "./select_unit_command";
import { clear_selection_command } from "./clear_selection_command";
import { entity_dropped_command } from "./entity_dropped_command";
import { spawn_unit_command } from "./spawn_unit_command";
import { issue_order_command } from "./issue_order_command";
import { display_explosion_command } from "./display_explosion_command";
import { display_thunder_command } from "./display_thunder_command";
import { display_fire_command } from "./display_fire_command";
import { set_fire_colors_command } from "./set_fire_colors_command";
import { open_view_command } from "./open_view_command";
import { close_view_command } from "./close_view_command";
import { sprite_preview_step_command } from "./sprite_preview_step_command";
import { place_board_game_piece_command } from "./place_board_game_piece_command";
import { change_phase_command } from "./change_phase_command";
import { issue_stack_effect_command } from "./issue_stack_effect_command";
import { accept_stack_command } from "./accept_stack_command";
import { decline_stack_command } from "./decline_stack_command";
import { finish_turn_command } from "./finish_turn_command";
import { advance_marker_turn_command } from "./advance_marker_turn_command";
import { start_game_command } from "./start_game_command";
import { resolve_word_grid_selection_command } from "./resolve_word_grid_selection_command";
import { use_word_grid_move_command } from "./use_word_grid_move_command";
import { try_board_game_cast_command } from "./try_board_game_cast_command";
import { pick_mana_command } from "./pick_mana_command";
import { pick_rts_mana_command } from "./pick_rts_mana_command";
import { drop_rts_mana_command } from "./drop_rts_mana_command";
import { set_unit_preferred_mana_command } from "./set_unit_preferred_mana_command";
import { set_unit_base_region_command } from "./set_unit_base_region_command";
import { set_unit_role_command } from "./set_unit_role_command";
import { set_unit_job_command } from "./set_unit_job_command";
import { use_unit_skill_command } from "./use_unit_skill_command";
import { spawn_rts2_manual_unit_command } from "./spawn_rts2_manual_unit_command";
import { set_base_offer_resources_command } from "./set_base_offer_resources_command";
import { pick_key_command } from "./pick_key_command";
import { confirm_board_game_cast_command } from "./confirm_board_game_cast_command";
import { cast_champion_ability_command } from "./cast_champion_ability_command";
import { present_ability_effect_command } from "./present_ability_effect_command";
import { damage_player_command } from "./damage_player_command";
import { damage_champion_command } from "./damage_champion_command";
import { heal_player_command } from "./heal_player_command";
import { heal_champion_command } from "./heal_champion_command";
import { apply_champion_status_command } from "./apply_champion_status_command";
import { remove_champion_status_command } from "./remove_champion_status_command";
import { transport_champion_command } from "./transport_champion_command";
import { recolor_location_mana_command } from "./recolor_location_mana_command";
import { summon_champion_command } from "./summon_champion_command";
import { grant_champion_mana_command } from "./grant_champion_mana_command";
import { strip_mana_command } from "./strip_mana_command";
import { steal_mana_command } from "./steal_mana_command";
import { grant_mana_command } from "./grant_mana_command";
import { auto_resolve_word_command } from "./auto_resolve_word_command";
import { destroy_champion_mana_command } from "./destroy_champion_mana_command";
import { transfer_champion_mana_command } from "./transfer_champion_mana_command";
import { spawn_board_game_mana_chip_command } from "./spawn_board_game_mana_chip_command";
import { start_word_resolve_cinema_command } from "./start_word_resolve_cinema_command";
import { apply_word_resolve_letters_command } from "./apply_word_resolve_letters_command";
import { present_word_reveal_command } from "./present_word_reveal_command";
import { finish_word_resolve_command } from "./finish_word_resolve_command";
import { reload_scene_command } from "./reload_scene_command";
import { explore_move_command } from "./explore_move_command";
import { explore_pick_item_command } from "./explore_pick_item_command";
import { explore_leave_item_command } from "./explore_leave_item_command";
import { explore_observe_feature_command } from "./explore_observe_feature_command";
import { show_world_view_screen_command } from "./show_world_view_screen_command";
import { select_world_view_character_command } from "./select_world_view_character_command";

export const command_registry: Record<string, command_handler_type> = {
    destroy_entity: destroy_entity_command,
    damage_entity: damage_entity_command,
    spawn_projectile: spawn_projectile_command,
    select_unit: select_unit_command,
    clear_selection: clear_selection_command,
    "entity-dropped": entity_dropped_command,
    spawn_unit_at: spawn_unit_command,
    issue_order: issue_order_command,
    display_explosion: display_explosion_command,
    display_thunder: display_thunder_command,
    display_fire: display_fire_command,
    set_fire_colors: set_fire_colors_command,
    open_view: open_view_command,
    close_view: close_view_command,
    sprite_preview_step: sprite_preview_step_command,
    place_board_game_piece: place_board_game_piece_command,
    change_phase: change_phase_command,
    issue_stack_effect: issue_stack_effect_command,
    accept_stack: accept_stack_command,
    decline_stack: decline_stack_command,
    finish_turn: finish_turn_command,
    advance_marker_turn: advance_marker_turn_command,
    start_game: start_game_command,
    resolve_word_grid_selection: resolve_word_grid_selection_command,
    use_word_grid_move: use_word_grid_move_command,
    pick_mana: pick_mana_command,
    pick_rts_mana: pick_rts_mana_command,
    drop_rts_mana: drop_rts_mana_command,
    set_unit_preferred_mana: set_unit_preferred_mana_command,
    set_unit_base_region: set_unit_base_region_command,
    set_unit_assigned_base: set_unit_base_region_command,
    set_unit_role: set_unit_role_command,
    set_unit_job: set_unit_job_command,
    use_unit_skill: use_unit_skill_command,
    spawn_rts2_manual_unit: spawn_rts2_manual_unit_command,
    set_base_offer_resources: set_base_offer_resources_command,
    pick_key: pick_key_command,
    destroy_champion_mana: destroy_champion_mana_command,
    transfer_champion_mana: transfer_champion_mana_command,
    try_board_game_cast: try_board_game_cast_command,
    confirm_board_game_cast: confirm_board_game_cast_command,
    cast_champion_ability: cast_champion_ability_command,
    present_ability_effect: present_ability_effect_command,
    damage_player: damage_player_command,
    damage_champion: damage_champion_command,
    heal_player: heal_player_command,
    heal_champion: heal_champion_command,
    apply_champion_status: apply_champion_status_command,
    remove_champion_status: remove_champion_status_command,
    transport_champion: transport_champion_command,
    recolor_location_mana: recolor_location_mana_command,
    summon_champion: summon_champion_command,
    grant_champion_mana: grant_champion_mana_command,
    strip_mana: strip_mana_command,
    steal_mana: steal_mana_command,
    grant_mana: grant_mana_command,
    auto_resolve_word: auto_resolve_word_command,
    spawn_board_game_mana_chip: spawn_board_game_mana_chip_command,
    start_word_resolve_cinema: start_word_resolve_cinema_command,
    apply_word_resolve_letters: apply_word_resolve_letters_command,
    present_word_reveal: present_word_reveal_command,
    finish_word_resolve: finish_word_resolve_command,
    reload_scene: reload_scene_command,
    explore_move: explore_move_command,
    explore_pick_item: explore_pick_item_command,
    explore_leave_item: explore_leave_item_command,
    explore_observe_feature: explore_observe_feature_command,
    show_worldview_screen: show_world_view_screen_command,
    select_worldview_character: select_world_view_character_command,
};
