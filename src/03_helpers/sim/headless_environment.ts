import { is_missing } from "../sn1/is";

type headless_global_type = {
    window: typeof globalThis & {
        addEventListener: (name: string, handler: unknown, options?: unknown) => void;
        removeEventListener: (name: string, handler: unknown, options?: unknown) => void;
    };
    document: {
        title: string;
    };
};

function ignore_event(_name: string, _handler: unknown, _options?: unknown) {}

export function make_headless_canvas(): HTMLCanvasElement {
    const canvas = {
        width: 800,
        height: 600,
        addEventListener: ignore_event,
        removeEventListener: ignore_event,
        getContext() {
            return null;
        },
        getBoundingClientRect() {
            return {
                left: 0,
                top: 0,
                width: 800,
                height: 600,
                right: 800,
                bottom: 600,
                x: 0,
                y: 0,
                toJSON() {
                    return {};
                },
            };
        },
    };
    return canvas as unknown as HTMLCanvasElement;
}

export function install_headless_environment(): HTMLCanvasElement {
    const global_object = globalThis as unknown as headless_global_type;
    const window_is_missing = is_missing(global_object.window);
    if (window_is_missing) {
        global_object.window = globalThis as unknown as headless_global_type["window"];
    }
    const add_listener_is_missing = is_missing(global_object.window.addEventListener);
    if (add_listener_is_missing) {
        global_object.window.addEventListener = ignore_event;
    }
    const remove_listener_is_missing = is_missing(global_object.window.removeEventListener);
    if (remove_listener_is_missing) {
        global_object.window.removeEventListener = ignore_event;
    }
    const document_is_missing = is_missing(global_object.document);
    if (document_is_missing) {
        global_object.document = {
            title: "",
        };
    }
    return make_headless_canvas();
}
