// A canvas that lives on the processor, like the main game canvas (see main.ts).
// Chrome puts a plain canvas on the graphics card. Copying such a canvas into the main canvas, which lives on
// the processor, makes Chrome read it back from the card on every drawImage, every frame.
// Keeping every helper canvas on the processor too means drawing never touches the card at all.
export function make_processor_canvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    return { canvas, ctx };
}
