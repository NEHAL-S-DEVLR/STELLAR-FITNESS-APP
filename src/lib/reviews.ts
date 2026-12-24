export type Review = {
  name: string;
  rating: number;
  date: string;
  text: string;
};

// The club has no reviews on file. What stood here was seven invented ones,
// under invented members' names, praising coaches who do not work here. They
// were live on the site.
//
// Real ones can go in with the same shape — from Google, or written down with
// the member's permission. Until then the reviews page says there are none
// yet, which is true and costs the club nothing.
export const REVIEWS: Review[] = [];
