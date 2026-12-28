# ARNA UI integration status — 2026-12-20

## Integration branch
- Repository: ake fadaka-git/arna-app
- Branch: integration/arna-ui-release-2026-12-20
- Base: main
- Merged PR #274 (AppShell E.C. header / Admin shell foundation), source SHA 6900b8a8dd9c465562d3ef960a6ded1deb2e2eda, integration merge SHA 97735d9dd3bbb5d0ea30970814b03c18bf606e77.
- Merged PR #273 (canonical role/application-entry matrix and Organization Management UI), source SHA df99b6878e5cdced976a93a13fb60ed18f5f64f6, integration merge SHA bd7c5ba62255fd3b7752b808fc54a59d19d2afd2.

## Remaining App candidates — not merged
- PR #275 Admin identity/access UI: exact source SHA 1f80365c2d9422b00a919b9fd7c54c7128c35925; original App CI passed, but PR is not mergeable after retargeting to the integration branch. Resolve overlapping package/route integration and rerun exact-SHA checks.
- PR #276 Communications Hub UI: exact source SHA e2217bcd8f3e29e7dad02aa131640bf54b1c7bab; original App CI and Communications browser acceptance passed, but PR is not mergeable after retargeting to the integration branch. Resolve AppShell/workspace-route overlap.
- PR #279 Legal Admin UI: exact source SHA 50e995c901e4d629f393f918f800f78f0659e4b1; original UI workflows passed, but PR is not mergeable after retargeting to the integration branch. Public/legal API integration is separately incomplete.
- PR #266 Welcome/Launcher: source SHA a240133e599b5489c33a07b3de6a193f7956ce85; multiple frontend and integration workflows failed. Do not merge.
- PR #280 Form 03 UI: source SHA 93265207093ce9f6d8c5765448a79a586120a6e9; exact-SHA workflows were queued/pending at inspection. Do not merge until complete.
- PR #281 Public Legal Center: source SHA 70f6e6a5b1287f62f196cb6428500257b69e9d04; UI verification passed, but it is stacked on #279 and public Legal Content API capabilities are missing. Do not merge independently.

## Release boundary
This is an integration branch, not a production release. No merge to main, deployment, Plesk change, migration, seed or live-data operation is performed by this status record. Build artifacts from different feature branches are retained separately and must not be represented as one tested App/API pair.
