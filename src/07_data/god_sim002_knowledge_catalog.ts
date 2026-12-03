import type { god_sim002_knowledge_definition_type } from "../01_types/godsim002/god_sim002_knowledge_definition";

export const god_sim002_knowledge_catalog: Record<string, god_sim002_knowledge_definition_type> = {
    "0001": {
        knowledge_id: "0001",
        name: "Stupid New",
        fill_color: "#e6c21a",
        requires: [],
    },
    "0002": {
        knowledge_id: "0002",
        name: "News 0002",
        fill_color: "#e0a020",
        requires: [],
    },
    "0003": {
        knowledge_id: "0003",
        name: "News 0003",
        fill_color: "#d08040",
        requires: [],
    },
    "0004": {
        knowledge_id: "0004",
        name: "News 0004",
        fill_color: "#c06050",
        requires: [],
    },
    "0005": {
        knowledge_id: "0005",
        name: "News 0005",
        fill_color: "#b04070",
        requires: [],
    },
    "0006": {
        knowledge_id: "0006",
        name: "News 0006",
        fill_color: "#8040a0",
        requires: [],
    },
    "0007": {
        knowledge_id: "0007",
        name: "News 0007",
        fill_color: "#3d7eff",
        requires: [],
    },
    "0008": {
        knowledge_id: "0008",
        name: "News 0008",
        fill_color: "#2a9a8a",
        requires: [],
    },
    "0009": {
        knowledge_id: "0009",
        name: "News 0009",
        fill_color: "#8b5a2b",
        requires: [],
    },
    "0010": {
        knowledge_id: "0010",
        name: "News 0010",
        fill_color: "#c8b8a0",
        requires: ["0001", "0008"],
    },
    "0015": {
        knowledge_id: "0015",
        name: "News 0015",
        fill_color: "#7ec8e8",
        requires: [],
    },
    "0045": {
        knowledge_id: "0045",
        name: "News 0045",
        fill_color: "#e07070",
        requires: [],
    },
    "0101": {
        knowledge_id: "0101",
        name: "News 0101",
        fill_color: "#ffe566",
        requires: ["0010", "0015", "0045"],
    },
};

export const god_sim002_axiomatic_ids: readonly string[] = Object.values(god_sim002_knowledge_catalog)
    .filter((row) => row.requires.length === 0)
    .map((row) => row.knowledge_id);

export function get_god_sim002_knowledge(knowledge_id: string): god_sim002_knowledge_definition_type | undefined {
    return god_sim002_knowledge_catalog[knowledge_id];
}

export function god_sim002_can_receive_knowledge(held: readonly string[], knowledge_id: string): boolean {
    const def = get_god_sim002_knowledge(knowledge_id);
    if (!def) return false;
    return def.requires.every((id) => held.includes(id));
}
