export type FaqItem = {
  question: string;
  answer: string;
};

// Emptied 2026-12-24. Every answer here was invented, and a FAQ is a promise:
// it claimed month-to-month memberships with no joining fee (the club in fact
// sells 1, 3, 6 and 12-month packages), a 15% student and *military* discount,
// free towels, freezing for up to 3 months a year, cancellation on 30 days'
// notice, 24/7 access, and plan names — Basic, Unlimited, Coached — that do
// not exist. Someone could have turned up expecting any of it.
//
// The eight questions were the right ones. They need the club's real answers:
//   1. Is there a minimum term, and is there a joining fee?
//   2. Can someone try a session before joining?
//   3. What should they bring on a first visit? Are towels provided?
//   4. Are classes included in membership, and in which plans?
//   5. Can a membership be frozen or cancelled, and on what terms?
//   6. Is personal training included in any plan, or always extra?
//   7. Is there a student or any other discount?
//   8. What are the real opening hours, including Sunday?
export const FAQ_ITEMS: FaqItem[] = [];
