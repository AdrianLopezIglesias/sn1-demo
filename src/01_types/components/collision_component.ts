export type collision_circle_type = {
    shape: "circle";
    radius: number;
    is_static?: boolean;
};

export type collision_rect_type = {
    shape: "rectangle";
    width: number;
    height: number;
    is_static?: boolean;
};

export type collision_component_type = collision_circle_type | collision_rect_type;
