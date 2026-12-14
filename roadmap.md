# Speed and reliability
- [x] Restore missing chat and academic services with protected access.
- [x] Replace conversation query cascades with one bounded request.
- [x] Add server summaries and paginated submission lists without truncating exports.
- [x] Protect offline sync across tabs and account changes.
- [x] Guard concurrent authentication hydration and verify real journeys.

# Visual transformation
- [x] Refine semantic tokens, typography, controls and shared page headers.
- [x] Upgrade role navigation and mobile bottom dock without changing permissions.
- [x] Rework public arrival and demo selection with relevant imagery.
- [x] Refresh authentication shell and dashboard metrics.
- [x] Verify desktop/mobile journeys, tests and current diagnostics.

Verification: 13 tests passed; current preview build OK; public pages, demo navigation, dark mode and authenticated school dashboard checked at phone and desktop sizes with no startup exceptions or horizontal overflow.

# Ministry desktop visual upgrade
- [x] Complete the ministry dashboard and national statistics styling using the supplied references.
- [x] Repair the provinces icon/Map naming collision that prevents compilation.
- [x] Verify signed-in desktop pages, chart rendering, links, and light/dark appearances.

Verification: 21 tests passed; changed ministry files lint clean; preview build OK. Signed-in dashboard, analytics, provinces, section expansion and export navigation checked at desktop sizes, including 868px, with no overflow or startup errors. Approval donut and type chart render with live data; the 14-day trend correctly shows an empty state (no recent submissions).

# Profile onboarding repair
- [x] Let new users search and select active schools without weakening school access rules.
- [x] Allow registration to continue with an administrator school-addition request when a school is missing.
- [x] Save completion reliably and route completed or active users away from repeated setup.
- [x] Simplify the form, preserve drafts, and verify student, teacher, editing, offline, and returning-user flows.

Verification: 34 tests pass, typecheck clean; school lookup and save actions callable only by signed-in users; all active accounts marked complete. Signed-in browser walkthrough not run.
