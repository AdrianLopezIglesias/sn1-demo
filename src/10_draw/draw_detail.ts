// How much detail the map gets, picked from the camera zoom (1 is normal; the wheel goes from 0.25 to 3).
// Zoomed out past this, the map draws its simple version: rooms, workers, generators and their bars stay,
// and the small inventory boxes under them are left out, since they shrink to a few pixels and cost most of the drawing.
export const simplified_below_zoom = 0.5;

// The zoom is read back from the canvas transform the camera set up for this frame.
export function draws_simplified(ctx: CanvasRenderingContext2D): boolean {
    return ctx.getTransform().a < simplified_below_zoom;
}
