## Agent skills

### Issue tracker

Issues live in GitHub Issues (CPT-Dawn/Reels-Flow), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- factory:begin: factory init writes this section; edit outside it -->
## Factory

- Gate: `bun run typecheck && bun run build:firefox && bun run lint:firefox`
- Verify: `bun run typecheck && bun run build:firefox && bun run lint:firefox && bun run test`
- Work is done when the gate passes. The verify is the full run: once, after review, before the push.
- Hooks: the factory's hooks watch every tool call. A command they refuse says why: do what it says, never work around it.
- Lab: this repo declares no stacks or devices, so it takes no devlab lease.
<!-- factory:end -->
