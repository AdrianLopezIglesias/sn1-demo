import type { scene_id_type } from "./scene_definition";
import { create_default_scene_state, is_scene_state_file, type scene_state_file_type } from "./scene_state";

function local_storage_key(scene_id: string, state_id: string): string {
    return `sn1.scene.${scene_id}.${state_id}`;
}

export function sanitize_state_id(raw: string): string {
    return raw
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-zA-Z0-9._-]/g, "")
        .slice(0, 40);
}

// ---------- saves on disk (through the dev server, see scripts/vite_saves_plugin.ts) ----------

const saves_url = "/__sn1/saves";
// What the dev server holds: scene → save name → versions. Refreshed at start and after each save.
let disk_saves: Record<string, Record<string, number[]>> = {};
// One line for the Settings tab: what the last save did.
let save_status = "";

export function scene_save_status(): string {
    return save_status;
}

export async function refresh_disk_saves(): Promise<void> {
    try {
        const res = await fetch(saves_url);
        if (res.ok) disk_saves = (await res.json()) as typeof disk_saves;
    } catch {
        // no dev server (a built page): only browser saves
    }
}

// Writes a new version of this save to disk. Nothing is overwritten: each save is v001, v002, ...
export async function upload_scene_state(state: scene_state_file_type, state_id: string): Promise<string> {
    save_status = `saving ${state_id}…`;
    try {
        const res = await fetch(`${saves_url}/${state.scene_id}/${state_id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) });
        const body = (await res.json()) as { version?: number; path?: string; bytes?: number; error?: string };
        if (!res.ok || body.version === undefined) throw new Error(body.error ?? `HTTP ${res.status}`);
        save_status = `saved ${state_id} v${body.version} (${((body.bytes ?? 0) / 1e6).toFixed(1)} MB)`;
        console.info(`[sn1] Saved ${body.path}`);
        await refresh_disk_saves();
        return save_status;
    } catch (err) {
        save_status = `save failed: ${err instanceof Error ? err.message : String(err)}`;
        console.error(`[sn1] ${save_status}`);
        return save_status;
    }
}

void refresh_disk_saves();

export function list_scene_state_ids(scene_id: string): string[] {
    const prefix = `sn1.scene.${scene_id}.`;
    const ids: string[] = Object.keys(disk_saves[scene_id] ?? {});
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(prefix)) continue;
        const id = key.slice(prefix.length);
        if (id && !ids.includes(id)) ids.push(id);
    }
    return ids.sort();
}

function public_state_url(scene_id: string, state_id: string): string {
    return `${import.meta.env.BASE_URL}scenes/states/${scene_id}.${state_id}.json`;
}

/**
 * Load scene state from:
 * 0) saves/<scene>/<name>/ on disk, its newest version (through the dev server)
 * 1) localStorage (older runtime saves)
 * 2) public/scenes/states/{scene}.{state}.json (shipped defaults)
 * 3) in-memory empty default
 */
export async function load_scene_state(scene_id: scene_id_type, state_id: string, fallback_seed?: number): Promise<scene_state_file_type> {
    // The newest version saved on disk comes first.
    try {
        const res = await fetch(`${saves_url}/${scene_id}/${state_id}/latest`);
        if (res.ok) {
            const parsed = (await res.json()) as unknown;
            if (is_scene_state_file(parsed) && parsed.scene_id === scene_id) {
                return parsed;
            }
        }
    } catch {
        // no dev server: fall back to browser saves
    }

    const ls_key = local_storage_key(scene_id, state_id);
    try {
        const raw = localStorage.getItem(ls_key);
        if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            if (is_scene_state_file(parsed) && parsed.scene_id === scene_id) {
                return parsed;
            }
        }
    } catch {
        // ignore corrupt local saves
    }

    try {
        const res = await fetch(public_state_url(scene_id, state_id));
        if (res.ok) {
            const parsed = (await res.json()) as unknown;
            if (is_scene_state_file(parsed) && parsed.scene_id === scene_id) {
                return parsed;
            }
        }
    } catch {
        // ignore missing public files
    }

    return create_default_scene_state(scene_id, fallback_seed);
}

/**
 * Save to localStorage (browser). Also returns the JSON string for download/copy.
 */
export function save_scene_state(
    state: scene_state_file_type,
    state_id: string,
): { ok: true; key: string; json: string } | { ok: false; error: string } {
    if (!is_scene_state_file(state)) {
        return { ok: false, error: "Invalid scene state shape" };
    }
    const key = local_storage_key(state.scene_id, state_id);
    const json = JSON.stringify(state);
    try {
        localStorage.setItem(key, json);
        return { ok: true, key, json };
    } catch (err) {
        return {
            ok: false,
            error: err instanceof Error ? err.message : "localStorage write failed",
        };
    }
}

/** Capture a minimal live snapshot (seed + free data bag). Expand later. */
export function capture_scene_state(scene_id: scene_id_type, seed: number, data: Record<string, unknown> = {}): scene_state_file_type {
    return {
        version: 1,
        scene_id,
        seed,
        data: { ...data, captured_at: new Date().toISOString() },
    };
}
