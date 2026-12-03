import type { entity_type } from "../../01_types/entity";
import type { rts2_socket_kind_type } from "../../01_types/rts2/rts2_socket";

export const rts2_socket_label: Record<rts2_socket_kind_type, string> = {
    base: "base",
    vault: "vault",
    spawner: "spawner",
    choke: "choke",
};

export const rts2_socket_recipes: Record<rts2_socket_kind_type, readonly string[]> = {
    base: ["civilian"],
    vault: [],
    spawner: ["soldier"],
    choke: ["tank"],
};

export function socket_recipes(kind: rts2_socket_kind_type | undefined): readonly string[] {
    if (!kind) return rts2_socket_recipes.base;
    return rts2_socket_recipes[kind];
}

export function socket_allows_recipe(kind: rts2_socket_kind_type | undefined, recipe_id: string): boolean {
    return socket_recipes(kind).includes(recipe_id);
}

export function socket_can_produce(kind: rts2_socket_kind_type | undefined): boolean {
    return socket_recipes(kind).length > 0;
}

export function socket_can_receive(_kind: rts2_socket_kind_type | undefined): boolean {
    return true;
}

export function socket_is_choke(kind: rts2_socket_kind_type | undefined): boolean {
    return kind === "choke";
}

export function unit_socket_kind(unit: entity_type): rts2_socket_kind_type | undefined {
    return unit.components.rts2_socket?.kind;
}
