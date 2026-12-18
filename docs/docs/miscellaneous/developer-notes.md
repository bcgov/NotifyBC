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
Changes to version directories on `gh-pages` automatically sync the manifest.
To sync it on demand, run **Sync GH Pages documentation versions** from GitHub
Actions.

## Publish Version Checklist

1. update _version_ in _package.json_
2. run `npm i`
3. globally find and replace older version number referenced in _docs/docs_ folder wherever appropriate
4. update _version_ in _helm/Chart.yaml_ to match _version_ in _package.json_
5. update _appVersion_ in _helm/Chart.yaml_ (major/minor only)
6. update [What's new](../getting-started/what's-new.md) (major/minor only)
7. remove development branch from GHA workflow triggers
8. upgrade Helm chart mongodb version to FCV only and only do so when upgrading _NotifyBC_ major version
9. create a new Github release
10. delete non-latest minor versions of previous major version from _gh-pages_ git branch _version_ folder after pushing a new major version.

## Build Bitnami Container Images

The container workflow builds and publishes missing image tags from pinned
revisions of the [Bitnami container sources](https://github.com/bitnami/containers):

- [notify-bc-mongodb](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-mongodb) - mongodb
- [notify-bc-redis](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-redis) - redis
- [notify-bc-redis-sentinel](https://github.com/bcgov/NotifyBC/pkgs/container/notify-bc-redis-sentinel) - redis-sentinel

The tags are specified in `helm/values.yaml`. The dependency charts currently
default to `latest`, so removing these overrides would not select the versions
in their chart metadata. When updating a tag, also update the corresponding
`sourceRef` in the workflow to a Bitnami commit whose Dockerfile builds that
exact version. The build checks the Dockerfile version before publishing.
Registry lookup failures fail the job rather than being treated as missing
tags. The workflow runs only in `bcgov/NotifyBC` outside pull requests, and
deployment waits for these images.

To find a `sourceRef`:

1. Find the history of the image's Dockerfile in the Bitnami repository. For
   example, use the [Redis 8.4 Dockerfile commit history](https://api.github.com/repos/bitnami/containers/commits?path=bitnami%2Fredis%2F8.4%2Fdebian-12%2FDockerfile&per_page=100).
   Replace `redis` and `8.4` with the image name and the tag's major and minor
   versions. The history also includes files removed from the current branch.
2. Find a release commit for the exact tag and copy its full `sha` value.
   For example, Redis `8.4.0` uses
   [`681779b47cac15a23d19bf922ef2490c3b547e0a`](https://github.com/bitnami/containers/commit/681779b47cac15a23d19bf922ef2490c3b547e0a).
   Check additional pages of history if necessary.
3. Inspect `bitnami/<image>/<major.minor>/debian-12/Dockerfile` at that
   commit and confirm its `ENV APP_VERSION` matches the tag exactly. Copy the
   SHA into that image's `sourceRef` in the workflow. Check Redis and Redis
   Sentinel separately, even if they use the same version.

The upstream Dockerfiles download prebuilt Bitnami components during the
build; those downloads and the base image must remain available.
