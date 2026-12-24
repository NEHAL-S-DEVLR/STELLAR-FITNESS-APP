export type Transformation = {
  name: string;
  duration: string;
  weightChange: string;
  program: string;
  trainerSlug: string;
  story: string;
};

// Invented, every one: made-up members with made-up weight losses, credited
// to coaches who do not work here. Before-and-after claims are the kind a
// gym gets held to, so they need the member's own words and their consent
// to publish, not copy.
export const TRANSFORMATIONS: Transformation[] = [];
