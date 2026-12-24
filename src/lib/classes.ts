export type GymClass = {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  benefits: string[];
  duration: string;
  level: "All Levels" | "Beginner" | "Intermediate" | "Advanced";
  schedule: { day: string; time: string }[];
  instructorSlug: string;
};

// Eleven invented classes with invented instructors and invented timetables
// stood here, on a live site, for anyone to plan a visit around.
//
// The club does run classes — there is a 5am yoga batch in the database — but
// nobody has given us the real timetable. It belongs in the admin alongside
// plans and offers rather than in this file; until it exists, the classes
// page says the timetable is being confirmed.
export const CLASSES: GymClass[] = [];

export function getClassBySlug(slug: string) {
  return CLASSES.find((c) => c.slug === slug);
}
