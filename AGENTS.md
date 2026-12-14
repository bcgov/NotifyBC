# Project structure

The application has three components, each with its own package manifest:

- Server: `package.json` at the repository root; built with NestJS.
- Client: `client/package.json`; built with Vuetify on Vue.js.
- Documentation: `docs/package.json`; built with VuePress.

# Coding guidelines

- When fixing an issue, add a regression test to prevent it from recurring whenever feasible.
- All app code changes should
  - pass eslint and prettier checks.
  - pass existing regression test s.
- Helm chart and Dockerfile must ensure NotifyBC runs under OpenShift restricted-v2 SCC.
