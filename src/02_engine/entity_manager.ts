import { type component_map_type } from "../01_types/component_map";
import { type entity_type } from "../01_types/entity";
import type { rng_definition } from "./rng";

type query_cache_type = {
    required_components: (keyof component_map_type)[];
    entities: entity_type[];
    entity_indices: Map<number, number>;
};

export class entity_manager_definition {
    private entities = new Map<number, entity_type>();
    private next_id = 0;
    rng: rng_definition | null = null;

    public spatial_grid = new Map<string, Set<number>>(); // chunk cache
    private query_caches = new Map<string, query_cache_type>();

    spawn(): entity_type {
        const id = this.next_id++;
        return this.attach({ id, components: {} });
    }

    restore(id: number, components: Partial<component_map_type>): entity_type {
        if (this.entities.has(id)) this.destroy(id);
        if (id >= this.next_id) this.next_id = id + 1;
        const entity = this.attach({ id, components: {} });
        const bag = entity.components as Record<string, unknown>;
        for (const key of Object.keys(components) as (keyof component_map_type)[]) {
            const value = components[key];
            if (value !== undefined) bag[key] = value;
        }
        return entity;
    }

    get_next_id(): number {
        return this.next_id;
    }

    set_next_id(next_id: number): void {
        this.next_id = Math.max(0, next_id);
    }

    private attach(entity: entity_type): entity_type {
        const proxy = new Proxy(entity.components, {
            set: (target, prop, value) => {
                const key = prop as keyof component_map_type;
                const had_key = target[key] !== undefined;
                const will_have_key = value !== undefined;

                target[key] = value;

                if (had_key !== will_have_key) {
                    this.update_entity_in_caches(entity);
                }
                return true;
            },
            deleteProperty: (target, prop) => {
                const key = prop as keyof component_map_type;
                const had_key = target[key] !== undefined;

                delete target[key];

                if (had_key) {
                    this.update_entity_in_caches(entity);
                }
                return true;
            },
        });

        entity.components = proxy;
        this.entities.set(entity.id, entity);
        return entity;
    }

    get(id: number): entity_type | undefined {
        return this.entities.get(id);
    }

    /** Drop all entities and caches (scene unload). */
    clear(): void {
        this.entities.clear();
        this.query_caches.clear();
        this.spatial_grid.clear();
        this.next_id = 0;
    }

    size(): number {
        return this.entities.size;
    }

    destroy(id: number): void {
        const entity = this.entities.get(id);
        if (!entity) return;

        this.entities.delete(id);

        for (const chunk of this.spatial_grid.values()) {
            chunk.delete(id);
        }

        // Remove from all active caches
        for (const cache of this.query_caches.values()) {
            this.remove_from_cache(cache, entity);
        }
    }

    query(required_components: (keyof component_map_type)[]): entity_type[] {
        // Create a deterministic cache key (e.g. "hp,location")
        const query_key = required_components.slice().sort().join(",");

        let cache = this.query_caches.get(query_key);

        if (!cache) {
            // Initialize new cache for this specific component combination
            cache = {
                required_components: required_components.slice(),
                entities: [],
                entity_indices: new Map(),
            };

            // Populate the initial cache
            for (const entity of this.entities.values()) {
                if (this.entity_matches(entity, required_components)) {
                    this.add_to_cache(cache, entity);
                }
            }

            this.query_caches.set(query_key, cache);
        }

        // Return a shallow copy to prevent swap-and-pop mutation bugs during system iteration
        return cache.entities.slice();
    }

    private entity_matches(entity: entity_type, required_components: (keyof component_map_type)[]): boolean {
        for (let i = 0; i < required_components.length; i++) {
            if (entity.components[required_components[i]] === undefined) {
                return false;
            }
        }
        return true;
    }

    private update_entity_in_caches(entity: entity_type) {
        for (const cache of this.query_caches.values()) {
            const matches = this.entity_matches(entity, cache.required_components);
            const is_in_cache = cache.entity_indices.has(entity.id);

            if (matches && !is_in_cache) {
                this.add_to_cache(cache, entity);
            } else if (!matches && is_in_cache) {
                this.remove_from_cache(cache, entity);
            }
        }
    }

    private add_to_cache(cache: query_cache_type, entity: entity_type) {
        cache.entity_indices.set(entity.id, cache.entities.length);
        cache.entities.push(entity);
    }

    private remove_from_cache(cache: query_cache_type, entity: entity_type) {
        const index = cache.entity_indices.get(entity.id);
        if (index !== undefined) {
            // O(1) array removal by swapping with the last element
            const last_entity = cache.entities[cache.entities.length - 1];
            cache.entities[index] = last_entity;
            cache.entity_indices.set(last_entity.id, index);

            cache.entities.pop();
            cache.entity_indices.delete(entity.id);
        }
    }
}
