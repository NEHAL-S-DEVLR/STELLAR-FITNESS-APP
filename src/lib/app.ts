/**
 * The member app.
 *
 * Android gets a real APK. It is hosted on the repo's GitHub releases rather
 * than committed here: it is ~95 MB, which would bloat the repository and
 * every deploy for a file that changes a few times a year. `releases/latest`
 * means publishing a new release updates this link with no code change.
 */
export const APK_URL =
  "https://github.com/NEHAL-S-DEVLR/STELLAR-FITNESS-APP/releases/latest/download/StellarFitness.apk";

export const APK_VERSION = "1.0.0";
export const APK_SIZE = "95 MB";
export const APK_BUILT = "August 2026";

/** There is no iOS build, so iPhone users install the site to the Home Screen. */
export const APP_FEATURES = [
  "Your workout plan for the day, written by your trainer",
  "Check in at the gym and see your attendance",
  "Your membership, what you have paid and when it renews",
  "Nutrition plans and progress photos in one place",
  "Book a personal-training session",
] as const;
