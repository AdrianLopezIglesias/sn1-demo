let reload_scene: (() => Promise<unknown>) | null = null;

export function bind_scene_reload(fn: () => Promise<unknown>): void {
    reload_scene = fn;
}

export function request_scene_reload(): void {
    if (!reload_scene) return;
    void reload_scene();
}
