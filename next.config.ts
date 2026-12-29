import type { NextConfig } from "next";

// The management backend (/backend) runs as its own Express process. In dev
// these rewrites proxy its pages/API through this app's own port so the
// whole thing is reachable from a single origin (localhost:3000) instead of
// the visitor having to know about a second port. In production this same
// job is done by platform-level rewrites (e.g. vercel.json), since
// `output: "export"` below means this file's rewrites don't run in the
// exported static build.
const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN || "http://localhost:4000";
const BACKEND_PAGES = [
  "login.html", "admin.html", "admin.js", "admin-nav.js",
  "admissions.html", "admissions.js", "api.js",
  "checkin.html",
  "enquiries.html", "enquiries.js",
  "expenses.html", "expenses.js",
  "gallery-admin.html", "gallery-admin.js",
  "gym-pass.html", "member-verify.html",
  "manual.html",
  "plans.html", "plans.js",
  "posters.html", "posters.js",
  "profile.html", "profile.js",
  "receipts.html", "receipts.js",
  "registration-form.html",
  "reports.html", "reports.js", "styles.css",
  "trainer-portal.html", "trainer-portal.js",
  "trainers.html", "trainers.js",
  "workout-plan.html", "workout-plan.js",
  "reels.html", "reels.js",
];

const nextConfig: NextConfig = {
  output: "export",
  // `output: "export"` produces a static build, so Next's on-demand image
  // optimizer never runs. `unoptimized` lets us still use <Image> for its
  // lazy-loading and reserved layout box (no CLS); the actual resizing and
  // WebP encoding is done ahead of time — see public/interiors and
  // public/gallery/thumb.
  images: {
    unoptimized: true,
    // Posters the club uploads live in Vercel Blob on the deployed site. With
    // `unoptimized` above, Next renders their src directly and never checks
    // this list — it is here so turning optimisation back on later does not
    // silently break every poster.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async rewrites() {
    return [
      ...BACKEND_PAGES.map((page) => ({
        source: `/${page}`,
        destination: `${BACKEND_ORIGIN}/${page}`,
      })),
      { source: "/uploads/:path*", destination: `${BACKEND_ORIGIN}/uploads/:path*` },
      { source: "/api/:path*", destination: `${BACKEND_ORIGIN}/api/:path*` },
    ];
  },
};

export default nextConfig;
