# Pass 035 — Social Life Workspace

## Summary
- Implemented `/social` (`app/social/page.tsx` -> `components/social/SocialLifeView.tsx`) matching `social_life_desktop` and `social_life_phone` Stitch frames.
- Added local campus café engraving `public/art/campus-cafe.svg` (320×190) used in the Social Life header and substantially inside the Person Journal.
- Expanded `lib/api.ts` with typed Social endpoints (`getSocialPeople`, `createSocialPerson`, `updateSocialPerson`, `getSocialPersonDetail`, `getSocialPeopleByWeek`, `createSocialPlan`, `updateSocialPlan`, `logSocialInteraction`).
- Built the desktop **People × Week** board (one person per row, `Unscheduled` + 7 date columns, multiple plans per cell, `idea` / `promise` / `waiting reply` / `tentative` / `confirmed` labels, `Due follow-ups` filter, week navigation, inline `Add person`), and phone **Week / People** tabs with day agenda, searchable contacts, and scroll/week/person preservation on return from journal.
- Built `components/social/SocialPersonJournal.tsx` (editable stage & rating, pin/archive, open plans with inline move/done/cancel, quick plan add, and journal history) and `components/social/SocialInteractionPanel.tsx` (desktop panel / mobile bottom sheet supporting atomic `POST /social/interactions` with experience, private reflection, completing an open promise, and adding a new plan in one save, with draft preservation and `clientRequestId` retry stability).
- Integrated `GET /calendar` readback showing confirmed social plans appearing once on the calendar while study capacity remains unchanged, plus Privacy Mode stale-response sequence protection.

## Verification
- `npm run build && npm run lint` passed with exit code `0`.
