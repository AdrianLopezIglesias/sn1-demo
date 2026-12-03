export type representation_drawable_type =
    | {
          kind: "rect";
          width: number;
          height: number;
          color: string;
          stroke_color?: string;
      }
    | {
          kind: "circle";
          radius: number;
          color: string;
          stroke_color?: string;
      }
    | {
          /**
           * Generic boardgame token (full canvas).
           * shape + border / fill / font colors; optional 1-2 char label or PNG.
           */
          kind: "boardGameDisc";
          /**
           * Overall token size (half-extent: circle radius / diamond half-diagonal).
           * Prefer this over radius.
           */
          size?: number;
          /** @deprecated use size */
          radius?: number;
          /**
           * Scales center label font and inner icon relative to size (default 1).
           */
          content_scale?: number;
          shape?: "circle" | "square" | "diamond" | "triangle";
          /** Inner fill. */
          fill_color?: string;
          /** Outline stroke. */
          border_color?: string;
          /** Label text color. */
          font_color?: string;
          /** Center text (max 2 chars). Ignored if icon_asset_id loads. */
          label?: string;
          /** Optional PNG from asset registry. */
          icon_asset_id?: string;
          /** Soft white outer glow (active marker). */
          highlight?: boolean;
          /** @deprecated use fill_color */
          color?: string;
      }
    | {
          kind: "resource_chip";
          width: number;
          height: number;
          icon_asset_id?: string;
          label?: string;
          fill_color?: string;
          border_color?: string;
          font_color?: string;
      }
    | {
          kind: "triangle";
          size: number;
          color: string;
          pointing?: "up" | "down" | "left" | "right";
      }
    | {
          /** Full static PNG from the asset registry. */
          kind: "sprite";
          asset_id: string;
          width: number;
          height: number;
          /** Default "center". */
          anchor?: "center" | "topLeft";
      }
    | {
          /** One frame from a sprite sheet in sprite_catalog. */
          kind: "spriteSheet";
          sheet_id: string;
          frame_index: number;
          width: number;
          height: number;
          /** Default "center". */
          anchor?: "center" | "topLeft";
      };

/** Draw pose + visual. Sim truth stays on location; systems write x/y here for paint. */
export type representation_component_type = {
    x: number;
    y: number;
    drawable: representation_drawable_type;
    alpha: number;
    /**
     * world — drawn under camera (same space as units / canvas FX).
     * screen — drawn in canvas pixels via Views (UI, blank lab, modals).
     */
    space: "world" | "screen";
};
