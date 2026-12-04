export type asset_status_type = "idle" | "loading" | "ready" | "error";

export type asset_image_source_type = HTMLImageElement | HTMLCanvasElement;

export type registered_asset_type = {
    id: string;
    url: string;
    status: asset_status_type;
    image: asset_image_source_type | null;
    error?: string;
};

const assets = new Map<string, registered_asset_type>();

export function get_asset(id: string): registered_asset_type | undefined {
    return assets.get(id);
}

export function get_asset_image(id: string): asset_image_source_type | null {
    const entry = assets.get(id);
    if (!entry || entry.status !== "ready") return null;
    return entry.image;
}

export function is_asset_ready(id: string): boolean {
    return assets.get(id)?.status === "ready";
}

export function register_asset(id: string, url: string): registered_asset_type {
    const existing = assets.get(id);
    if (existing) return existing;

    const entry: registered_asset_type = {
        id,
        url,
        status: "idle",
        image: null,
    };
    assets.set(id, entry);
    return entry;
}

/** Register an already-decoded image/canvas (procedural sheets, atlases). */
export function register_ready_image(id: string, image: asset_image_source_type): registered_asset_type {
    const entry: registered_asset_type = {
        id,
        url: `ready://${id}`,
        status: "ready",
        image,
    };
    assets.set(id, entry);
    return entry;
}

export function register_asset_catalog(catalog: Record<string, string>): void {
    for (const [id, url] of Object.entries(catalog)) {
        register_asset(id, url);
    }
}

function load_one(entry: registered_asset_type): Promise<void> {
    if (entry.status === "ready") return Promise.resolve();
    if (entry.status === "loading" && entry.image && entry.image instanceof HTMLImageElement) {
        return new Promise((resolve, reject) => {
            const img = entry.image as HTMLImageElement;
            if (img.complete && img.naturalWidth > 0) {
                entry.status = "ready";
                resolve();
                return;
            }
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => reject(new Error(`Failed loading asset "${entry.id}"`)), { once: true });
        });
    }

    entry.status = "loading";
    const image = new Image();
    entry.image = image;

    return new Promise((resolve, reject) => {
        image.onload = () => {
            entry.status = "ready";
            resolve();
        };
        image.onerror = () => {
            entry.status = "error";
            entry.error = `Failed loading asset "${entry.id}" from ${entry.url}`;
            reject(new Error(entry.error));
        };
        image.src = entry.url.startsWith("/art/") ? import.meta.env.BASE_URL + entry.url.slice(1) : entry.url;
    });
}

/** Load one registered asset by id (must be registered first). */
export function load_asset(id: string): Promise<void> {
    const entry = assets.get(id);
    if (!entry) {
        return Promise.reject(new Error(`Unknown asset id "${id}"`));
    }
    return load_one(entry);
}

/** Register catalog entries and load all of them. on_progress hears how many have finished (loaded or failed) out of the total. */
export async function load_asset_catalog(catalog: Record<string, string>, on_progress?: (done: number, total: number) => void): Promise<void> {
    register_asset_catalog(catalog);
    const ids = Object.keys(catalog);
    let done = 0;
    const count = () => on_progress?.(++done, ids.length);
    await Promise.all(ids.map((id) => load_asset(id).finally(count)));
}
