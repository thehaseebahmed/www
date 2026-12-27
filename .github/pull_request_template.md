<!--
PR title: use Conventional Commits (e.g. `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `chore: ...`).
-->

## Summary

<!-- What does this change and why? One or two sentences a reviewer can read first. -->

## Changes

<!-- Notable changes grouped by area (Postcard, Copy, Projects, Motion, Styles, CI, ...). -->

-

## Proof of work

<!--
Required for UI or visual changes. Upload screenshots or recordings directly to this PR
(drag-and-drop in GitHub) — do NOT commit proof-of-work media to the repository.
Delete rows that don't apply.
-->

|         | Light | Dark |
| ------- | ----- | ---- |
| Desktop |       |      |
| Mobile  |       |      |

## How to test

<!-- Steps a reviewer can follow. -->

1. `npm ci && npm run build`
2. `npm run preview` (or `npm run dev`) and verify the changed sections

## Checklist

<!-- Delete items that don't apply. -->

- [ ] PR title follows Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, etc.)
- [ ] `npm run build` passes with no errors
- [ ] Checked on desktop and mobile viewports in both light and dark mode
- [ ] Proof of work (screenshots/recordings) uploaded to the PR description — not committed to the repo
- [ ] No secrets, API keys, or unintended personal data in code or screenshots
- [ ] `README.md` updated if setup, links, or behaviour changed

## Notes for reviewers

<!-- Trade-offs, known limits, follow-ups, which PR this one is stacked on, anything needing a closer look. -->
