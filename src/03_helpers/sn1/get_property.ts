// Each dotted path is split once and remembered: the same few hundred paths are read every tick.
const split_paths = new Map<string, readonly string[]>();

function path_parts(path: string): readonly string[] {
    const known = split_paths.get(path);
    if (known !== undefined) {
        return known;
    }
    const parts = path.split(".");
    split_paths.set(path, parts);
    return parts;
}

export function get_property(obj: unknown, path: string, fallback?: unknown): unknown {
    const fallback_value = fallback;
    // Hot path: a single key needs no split (most calls in tick systems).
    if (path.indexOf(".") === -1) {
        if (obj === undefined || obj === null || typeof obj !== "object") {
            return fallback_value;
        }
        const leaf = (obj as Record<string, unknown>)[path];
        if (leaf === undefined || leaf === null) {
            return fallback_value;
        }
        return leaf;
    }
    const parts = path_parts(path);
    let current: unknown = obj;
    for (const part of parts) {
        const current_is_missing = current === undefined || current === null;
        if (current_is_missing) {
            return fallback_value;
        }
        const current_is_not_object = typeof current !== "object";
        if (current_is_not_object) {
            return fallback_value;
        }
        const record = current as Record<string, unknown>;
        current = record[part];
    }
    const leaf_is_missing = current === undefined || current === null;
    if (leaf_is_missing) {
        return fallback_value;
    }
    return current;
}
