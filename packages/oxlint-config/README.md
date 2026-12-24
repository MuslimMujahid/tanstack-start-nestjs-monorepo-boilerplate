# `@repo/oxlint-config`

Shared oxlint configuration.

- `base.json` — JavaScript, TypeScript, and blank-line spacing rules for every workspace.
- `react.json` — `base.json` plus React, React Hooks, and Turborepo environment-variable rules.

Extend one from an app's `.oxlintrc.json`:

```json
{ "extends": ["./node_modules/@repo/oxlint-config/react.json"] }
```

oxlint does not inherit `env`, `settings`, or `ignorePatterns` through `extends`, so each app sets its own.
