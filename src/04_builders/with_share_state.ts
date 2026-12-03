import type { entity_type } from "../01_types/entity";
import type { share_book_type } from "../01_types/components/share_state_component";
import { share_starting_trust } from "../07_data/identities/share";

export const with_share_state =
    (starting_trust: number = share_starting_trust, books: Readonly<Record<number, share_book_type>> = {}, gratitude: number = 0) =>
    (e: entity_type): entity_type => {
        e.components.share_state = {
            mode: "normal",
            wishes: [],
            offers: [],
            deal: null,
            given: 0,
            received: 0,
            starting_trust,
            books: Object.fromEntries(Object.entries(books).map(([id, book]) => [id, { ...book }])),
            gratitude,
            heard: {},
            ledger: [],
        };
        return e;
    };
