---
permalink: /docs/developer-notes/
---

# Developer Notes

## Setup development environment

Install Visual Studio Code and [recommended extensions](https://github.com/bcgov/NotifyBC/blob/main/.vscode/extensions.json).

Multiple run configs have been created to facilitate debugging server, client, test and docs.

::: warning Client certificate authentication doesn't work in client debugger
Because Vue cli webpack dev server cannot proxy passthrough HTTPS connections, client certificate authentication doesn't work in client debugger. If testing client certificate authentication in web console is needed, run `npm run build` to generate prod client distribution and launch server debugger on https://localhost:3000
:::

## Automated Testing

_NotifyBC_ uses [Jest](https://jestjs.io/) test framework bundled in NestJS. To launch test, run `npm run test:e2e`. A _Test_ launch config is provided to debug in VS Code.

Github Actions runs tests as part of the build. All test scripts should be able to run unattended, headless, quickly and depend only on local resources.

To run automated testing on Windows, Docker Desktop needs to be running.

### Writing Test Specs

Thanks to [supertest](https://github.com/visionmedia/supertest) and [MongoDB In-Memory Server](https://github.com/nodkz/mongodb-memory-server), test specs can be written to cover nearly end-to-end request processing workflow (only _sendMail_ and _sendSMS_ need to be mocked). This allows test specs to anchor onto business requirements rather than program units such as functions or files, resulting in regression tests that are more resilient to code refactoring.
Whenever possible, a test spec should be written to

- start at a processing phase as early as possible. For example, to test a REST end point, start with the HTTP user request.
- assert outcome of a processing phase as late and down below as possible - the HTTP response body/code, the database record created, for example.
- avoid asserting middleware function input/output to facilitate code refactoring.
- mock email/sms sending function (implemented by default). Inspect the input of the function, or at least assert the function has been called.

## Install Docs Website

The docs require Node.js 22.22.0 or later. To work on the docs locally, run

```sh
cd docs && npm install && npm run dev
```

Open the local URL printed by the dev server. Run `npm run build` in the
`docs` directory to build the static site. Set `ALGOLIA_APP_ID` and
`ALGOLIA_API_KEY` to enable DocSearch locally.
The version selector loads a shared `versions.json` manifest generated from
the deployed `gh-pages` version directories by the publishing workflow.
The local dev server reads the current deployed directories from GitHub using
Git; selecting a released version opens the published documentation.

## Publish Version Checklist

1. update _version_ in _package.json_
2. run `npm i`
3. globally find and replace older version number referenced in _docs/docs_ folder wherever appropriate
4. update _version_ in _helm/Chart.yaml_ to match _version_ in _package.json_
5. update _appVersion_ in _helm/Chart.yaml_ (major/minor only)
6. update [What's new](../getting-started/what's-new.md) (major/minor only)
7. create a new Github release

## Build Bitnami Container Images

Following images are built from respective subfolder of [source code](https://github.com/bitnami/containers/tree/main/bitnami)

- [notify-bc-mongodb](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-mongodb) - mongodb
- [notify-bc-redis](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-redis) - redis
- [notify-bc-redis-sentinel](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-redis-sentinel) - redis-sentinel

Linux with latest version of Docker maybe necessary for successful build.
