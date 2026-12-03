import type { rng_definition } from "../../02_engine/rng";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";
import { explore_vital_colors } from "../../01_types/explore/explore_vital_color";
import type { explore_map_graph_type } from "./explore_map_graph";
import { path_from_start, shuffle_items } from "./explore_map_graph";

export function paint_explore_map_climate(graph: explore_map_graph_type, rng: rng_definition): Map<string, explore_vital_color_type> {
    const climate = new Map<string, explore_vital_color_type>();
    const palette = shuffle_items(rng, explore_vital_colors);
    const porch = [...graph.nodes.values()].filter((node) => node.ring === "porch");
    porch.forEach((node, i) => {
        climate.set(node.section_id, palette[i % palette.length]!);
    });
    const rest = [...graph.nodes.values()].filter((node) => node.ring !== "start" && node.ring !== "porch").sort((a, b) => a.hop - b.hop);
    for (const node of rest) {
        const painted: explore_vital_color_type[] = [];
        for (const nid of node.neighbor_section_ids) {
            const color = climate.get(nid);
            if (color) painted.push(color);
        }
        if (painted.length === 0) {
            climate.set(node.section_id, palette[rng.generate_int(0, palette.length - 1)]!);
            continue;
        }
        if (rng.generate_int(0, 3) === 0) {
            climate.set(node.section_id, painted[rng.generate_int(0, painted.length - 1)]!);
            continue;
        }
        climate.set(node.section_id, majority_color(painted));
    }
    brand_vault_wing(graph, climate);
    return climate;
}

function majority_color(colors: explore_vital_color_type[]): explore_vital_color_type {
    const tally = new Map<explore_vital_color_type, number>();
    for (const color of colors) {
        tally.set(color, (tally.get(color) ?? 0) + 1);
    }
    let best = colors[0]!;
    let best_n = 0;
    for (const [color, n] of tally) {
        if (n > best_n) {
            best = color;
            best_n = n;
        }
    }
    return best;
}

function brand_vault_wing(graph: explore_map_graph_type, climate: Map<string, explore_vital_color_type>): void {
    let vault: { hop: number; id: string } | null = null;
    for (const node of graph.nodes.values()) {
        if (node.ring !== "deep") continue;
        if (!vault || node.hop > vault.hop) {
            vault = { hop: node.hop, id: node.section_id };
        }
    }
    if (!vault) {
        for (const node of graph.nodes.values()) {
            if (node.section_id === graph.start_section_id) continue;
            if (!vault || node.hop > vault.hop) {
                vault = { hop: node.hop, id: node.section_id };
            }
        }
    }
    if (!vault) return;
    const color = climate.get(vault.id) ?? explore_vital_colors[0]!;
    for (const id of path_from_start(graph, vault.id)) {
        if (id === graph.start_section_id) continue;
        climate.set(id, color);
    }
}
