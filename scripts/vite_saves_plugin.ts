import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

// Saved simulations on disk, through the dev server: saves/<scene>/<name>/v001.json, v002.json, ...
// Each save is a new version; nothing is overwritten. Files are plain JSON, so they can also be loaded headlessly.
//   GET  /__sn1/saves                      → { scene: { name: [1, 2, 3] } }
//   POST /__sn1/saves/<scene>/<name>       → writes the next version, returns { version, path, bytes }
//   GET  /__sn1/saves/<scene>/<name>/<n>   → that version ("latest" for the newest)

const saves_root = resolve(process.cwd(), "saves");
const safe = (part: string) => /^[a-zA-Z0-9._-]{1,40}$/.test(part);

function versions_of(dir: string): number[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .map((file) => /^v(\d+)\.json$/.exec(file)?.[1])
        .filter((n): n is string => n !== undefined)
        .map(Number)
        .sort((a, b) => a - b);
}

function list_saves(): Record<string, Record<string, number[]>> {
    const out: Record<string, Record<string, number[]>> = {};
    if (!existsSync(saves_root)) return out;
    for (const scene of readdirSync(saves_root)) {
        if (!safe(scene)) continue;
        const scene_dir = join(saves_root, scene);
        for (const name of readdirSync(scene_dir)) {
            if (!safe(name)) continue;
            const versions = versions_of(join(scene_dir, name));
            if (versions.length > 0) (out[scene] ??= {})[name] = versions;
        }
    }
    return out;
}

function code_version(): { commit: string; dirty: boolean } {
    try {
        const commit = execSync("git rev-parse --short HEAD", { cwd: process.cwd() }).toString().trim();
        const dirty = execSync("git status --porcelain", { cwd: process.cwd() }).toString().trim().length > 0;
        return { commit, dirty };
    } catch {
        return { commit: "unknown", dirty: false };
    }
}

function read_body(req: IncomingMessage): Promise<string> {
    return new Promise((done, fail) => {
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", () => done(Buffer.concat(chunks).toString("utf8")));
        req.on("error", fail);
    });
}

function send(res: ServerResponse, status: number, body: unknown): void {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(typeof body === "string" ? body : JSON.stringify(body));
}

export function sn1_saves_plugin(): Plugin {
    return {
        name: "sn1-saves",
        configureServer(server) {
            server.middlewares.use("/__sn1/saves", (req, res) => {
                void (async () => {
                    const parts = (req.url ?? "/").split("?")[0]!.split("/").filter(Boolean);
                    if (req.method === "GET" && parts.length === 0) return send(res, 200, list_saves());
                    const [scene, name, which] = parts;
                    if (!scene || !name || !safe(scene) || !safe(name)) return send(res, 400, { error: "bad scene or name" });
                    const dir = join(saves_root, scene, name);
                    if (req.method === "POST" && parts.length === 2) {
                        const state = JSON.parse(await read_body(req)) as Record<string, unknown>;
                        const version = (versions_of(dir).at(-1) ?? 0) + 1;
                        const file = `v${String(version).padStart(3, "0")}.json`;
                        const saved = { ...state, save: { name, version, saved_at: new Date().toISOString(), code: code_version() } };
                        const json = JSON.stringify(saved);
                        mkdirSync(dir, { recursive: true });
                        writeFileSync(join(dir, file), json);
                        return send(res, 200, { version, path: `saves/${scene}/${name}/${file}`, bytes: json.length });
                    }
                    if (req.method === "GET" && parts.length === 3) {
                        const versions = versions_of(dir);
                        const version = which === "latest" ? versions.at(-1) : Number(which);
                        if (version === undefined || !versions.includes(version)) return send(res, 404, { error: "no such save" });
                        return send(res, 200, readFileSync(join(dir, `v${String(version).padStart(3, "0")}.json`), "utf8"));
                    }
                    return send(res, 404, { error: "unknown route" });
                })().catch((err: unknown) => send(res, 500, { error: err instanceof Error ? err.message : String(err) }));
            });
        },
    };
}
