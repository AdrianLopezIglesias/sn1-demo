// The hero: the one body the player walks in first person. She is never part of the workers' society.
export type first_person_component_type = {
    /** True while the player looks through her eyes; false while watching from the sky. */
    active: boolean;
    /** Where she faces, in radians: 0 looks east, and it turns clockwise on the map (y grows downward). */
    yaw: number;
};
