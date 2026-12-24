export type Competitor = {
  slug: string;
  name: string;
  photo: string;
  photoSmall: string;
  /** Stage number worn on the day, where it is legible in the photograph. */
  number?: string;
  /** Only set where we actually know it — never guessed. */
  coach?: string;
};

/**
 * Members of the gym who competed in December 2026.
 *
 * The photographs are the crops already made for the club's own Christmas
 * poster, so the framing is the one the club chose to publish.
 *
 * Deliberately no placings, categories or event names here. The four were
 * shot against at least two different backdrops, so they were not all at one
 * show, and nothing on file records how any of them placed. Fill these in
 * from the club rather than inferring them — see `coach`, which is set only
 * for Vikram because the club's own poster for his show names Jathin.
 */
export const COMPETITORS: Competitor[] = [
  {
    slug: "vikram",
    name: "Vikram",
    photo: "/competitions/vikram.webp",
    photoSmall: "/competitions/vikram-360.webp",
    number: "228",
    coach: "Jathin",
  },
  {
    slug: "shankar",
    name: "Shankar",
    photo: "/competitions/shankar.webp",
    photoSmall: "/competitions/shankar-360.webp",
    number: "229",
  },
  {
    slug: "krishna",
    name: "Krishna",
    photo: "/competitions/krishna.webp",
    photoSmall: "/competitions/krishna-360.webp",
    number: "224",
  },
  {
    slug: "dhanush",
    name: "Dhanush",
    photo: "/competitions/dhanush.webp",
    photoSmall: "/competitions/dhanush-360.webp",
    number: "227",
  },
];

export const COMPETITION_PERIOD = "December 2026";
