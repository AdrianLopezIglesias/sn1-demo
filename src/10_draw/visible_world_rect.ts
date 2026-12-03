export type world_rect_type = { left: number; top: number; right: number; bottom: number };

// The part of the world the camera shows right now, read back from the canvas transform,
// grown by margin world pixels so things half on screen still draw.
export function visible_world_rect(ctx: CanvasRenderingContext2D, margin: number): world_rect_type {
    const inverse = ctx.getTransform().inverse();
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const corners = [inverse.transformPoint({ x: 0, y: 0 }), inverse.transformPoint({ x: w, y: h })];
    return {
        left: Math.min(corners[0]!.x, corners[1]!.x) - margin,
        top: Math.min(corners[0]!.y, corners[1]!.y) - margin,
        right: Math.max(corners[0]!.x, corners[1]!.x) + margin,
        bottom: Math.max(corners[0]!.y, corners[1]!.y) + margin,
    };
}

export function in_world_rect(rect: world_rect_type, x: number, y: number): boolean {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}
