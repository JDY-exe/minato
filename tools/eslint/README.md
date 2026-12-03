# ESLint tooling

This private npm workspace isolates TypeScript ESLint's supported TypeScript 6
runtime from the site's TypeScript 7 compiler. Install dependencies with `npm install`
from the repository root. The root `eslint.config.js` imports this configuration.

Run `npm run premerge` from the root immediately before a merge. It formats the
repository, lints it, then verifies formatting. Resolve any failures before merging.
Do not run these commands after routine edits or attach them to build, development,
file watchers, format-on-save, or commit hooks.
