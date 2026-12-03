import type { sn1_console_type } from "./02_engine/debug_console";

declare global {
    interface Window {
        sn1: sn1_console_type;
    }
}

export {};
