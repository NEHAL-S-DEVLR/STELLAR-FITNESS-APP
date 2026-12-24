export type VideoGuide = {
  id: string;
  title: string;
  category: "Tutorial" | "Machine Guide" | "Warmup" | "Stretching" | "Nutrition";
  duration: string;
  description: string;
};

// These were placeholder guides built around a coach who does not work here.
// The club has real footage (see the edited reels in its own folder); when a
// video is actually hosted somewhere, it can be listed here with a link.
export const VIDEO_GUIDES: VideoGuide[] = [];
