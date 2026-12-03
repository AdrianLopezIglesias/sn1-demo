import type { entity_type } from "../../01_types/entity";
import { build_sprite_preview_library, preview_entry_to_drawable, wrap_preview_index } from "../../12_assets/sprite_preview_library";

let cached_library: ReturnType<typeof build_sprite_preview_library> | null = null;

export function get_sprite_preview_library() {
    if (!cached_library) cached_library = build_sprite_preview_library();
    return cached_library;
}

/** Rebuild library (e.g. after hot-adding assets). */
export function invalidate_sprite_preview_library(): void {
    cached_library = null;
}

export function apply_sprite_preview_to_entity(entity: entity_type): string {
    const preview = entity.components.sprite_preview;
    const rep = entity.components.representation;
    if (!preview || !rep) return "Missing sprite_preview or representation";

    const library = get_sprite_preview_library();
    if (library.length === 0) return "Sprite library is empty";

    preview.index = wrap_preview_index(preview.index, library.length);
    const entry = library[preview.index];
    rep.drawable = preview_entry_to_drawable(entry, preview.size);
    return entry.label;
}

export function step_sprite_preview(entity: entity_type, delta: number): string {
    const preview = entity.components.sprite_preview;
    if (!preview) return "Missing sprite_preview";
    const library = get_sprite_preview_library();
    preview.index = wrap_preview_index(preview.index + delta, library.length);
    return apply_sprite_preview_to_entity(entity);
}
