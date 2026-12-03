import { asset_catalog } from "./asset_catalog";
import { get_sprite_frame_count, sprite_catalog } from "./sprite_catalog";
import type { representation_drawable_type } from "../01_types/components/representation_component";

export type sprite_preview_entry_type =
    | {
          kind: "sprite";
          asset_id: string;
          label: string;
      }
    | {
          kind: "spriteSheet";
          sheet_id: string;
          frame_index: number;
          label: string;
      };

const preview_size = 96;

/** Build the full browsable library: static assets + every sheet frame. */
export function build_sprite_preview_library(): sprite_preview_entry_type[] {
    const entries: sprite_preview_entry_type[] = [];

    for (const asset_id of Object.keys(asset_catalog).sort()) {
        entries.push({
            kind: "sprite",
            asset_id,
            label: `asset:${asset_id}`,
        });
    }

    for (const sheet_id of Object.keys(sprite_catalog).sort()) {
        const sheet = sprite_catalog[sheet_id];
        const count = get_sprite_frame_count(sheet);
        for (let i = 0; i < count; i++) {
            const frame_label = sheet.frames?.[i]?.id !== undefined ? String(sheet.frames[i].id) : String(i);
            entries.push({
                kind: "spriteSheet",
                sheet_id,
                frame_index: i,
                label: `sheet:${sheet_id}#${frame_label}`,
            });
        }
    }

    return entries;
}

export function preview_entry_to_drawable(entry: sprite_preview_entry_type, size: number = preview_size): representation_drawable_type {
    if (entry.kind === "sprite") {
        return {
            kind: "sprite",
            asset_id: entry.asset_id,
            width: size,
            height: size,
            anchor: "center",
        };
    }
    return {
        kind: "spriteSheet",
        sheet_id: entry.sheet_id,
        frame_index: entry.frame_index,
        width: size,
        height: size,
        anchor: "center",
    };
}

export function wrap_preview_index(index: number, length: number): number {
    if (length <= 0) return 0;
    return ((index % length) + length) % length;
}
