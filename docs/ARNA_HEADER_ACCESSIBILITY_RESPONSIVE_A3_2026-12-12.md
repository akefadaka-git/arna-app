# ARNA header accessibility and responsive-density increment (A3)

**Repository:** `akefadaka-git/arna-app`  
**Implementation branch:** `feat/arna-header-accessibility-responsive-a3`  
**Immutable baseline:** `131caad170007fb198051986c736f82f85a3c7f6` (PR #201 merge commit; post-merge five-platform A4 passed)  
**Scope:** Public navigation disclosure behavior and authenticated header action density.  
**Boundary:** Frontend presentation only; no API, authentication, SSO, tenant, authorization, business, database, or production deployment changes.

## 1. Public corporate navigation

- The corporate public header's mobile navigation is a disclosure, not an ARIA application menu.
- Escape closes an open disclosure and restores focus to its connected menu-toggle button.
- A pointer interaction outside both the navigation panel and its toggle closes the disclosure without stealing focus from the pointer target.
- Activating a navigation link closes the disclosure.
- Route changes close the disclosure.
- Document-level pointer and keyboard listeners are registered only while the disclosure is open and are removed on close and unmount.
- Public navigation remains CMS-driven and bilingual. Authenticated platform hosts remain filtered from public navigation.

## 2. Authenticated header action density

- The authenticated AppHeader action region wraps its controls instead of placing them in a horizontal scrolling strip.
- The action cluster remains constrained to the header's allocated column at mobile, tablet and desktop widths.
- The change preserves the existing slot composition, labels, controls, events, navigation, brand lockup, and API contracts.
- Wrapping is responsive and may increase header height rather than hiding controls behind a scrollport.
- AppShell groups its notification, locale, tenant and account controls in a bounded responsive action cluster. The cluster itself wraps; the outer header action region retains a contained overflow fallback, and browser acceptance requires the cluster to fit without horizontal scrolling at the tested widths.

## 3. Verification

The A3 acceptance suite must verify:
- Public disclosure opens and closes with its toggle.
- Escape closes and restores focus to the toggle.
- Outside pointer interaction closes without returning focus to the toggle.
- Navigation activation and route changes close the disclosure.
- Listener cleanup occurs on unmount.
- Authenticated action controls wrap at 320, 360, 390, 768, 1024, 1280 and 1440 CSS-pixel viewports.
- All four authenticated shells retain no-horizontal-overflow behavior and pass their existing axe checks.
- Public site passes its existing bilingual, responsive and axe browser suite.
- Five production outputs, canonical `logo.png` and `favicon.png`, and all integration gates remain intact on the exact final SHA.

## 4. Acceptance boundary

A source change is not acceptance. Record exact branch head SHA, all required workflow IDs, each job result, browser test counts, and build-output verification before recommending merge. Repair failures only on a new SHA and rerun the affected exact-SHA gates.

No production deployment, migration, seeding, or production data operation is included.
