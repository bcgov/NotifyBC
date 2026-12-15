---
permalink: /docs/upgrade/
next: /docs/conduct/
---

# Upgrade Guide

Major version can only be upgraded incrementally from immediate previous major version, i.e. from _N_ to _N+1_.

## v6 to v7

v7 introduces the following runtime and deployment changes.

1. Node.js 18 and 19 are no longer supported. Source installations require Node.js `^20.19.0 || ^22.12.0 || >=24.0.0`. Upgrade Node.js before installing dependencies. The server is upgraded to NestJS 12 and Mongoose 9, with TypeScript 6 for builds. Rebuild any custom server extensions against these dependencies. Existing CommonJS and JSON configuration files remain supported.
2. Bitnami MongoDB Helm chart is updated from 18.1.20 to 19.3.3, with MongoDB from 8.2.3 to 8.3.11. Before upgrading, back up MongoDB and retain the existing root password, application passwords and replica-set key in your Helm values.

   Follow [Upgrade 8.2 Replica Set to 8.3](https://www.mongodb.com/docs/manual/release-notes/8.3-upgrade-replica-set/). Verify all members run 8.2, the replica set is healthy, and the following command reports feature compatibility version (FCV) `8.2`:

   ```js
   db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 });
   ```

   Upgrade secondaries first, then step down and upgrade the primary; a plain `helm upgrade` does not guarantee this primary-aware order. Once all members run 8.3.11 and have passed verification and a burn-in period, run the single FCV update on the primary:

   ```js
   db.adminCommand({ setFeatureCompatibilityVersion: '8.3', confirm: true });
   ```

   No intermediate MongoDB image or second FCV update is needed when starting at 8.2 with FCV 8.2. If upgrading from an earlier v6 deployment with an older MongoDB binary version or FCV, complete the prerequisite upgrades first. Test the migration in staging before production; a Helm rollback alone does not undo database format changes.

3. Bitnami Redis Helm chart is updated from 24.1.0 to 28.3.20, with Redis/Sentinel from 8.4.0 to 8.10.3. Retain the existing Redis password in your Helm values. Drain pending notification jobs or plan a maintenance window; NotifyBC disables Redis persistence by default. When persistence is enabled, back it up and follow the [Bitnami Redis upgrade guidance](https://github.com/bitnami/charts/tree/main/bitnami/redis#upgrading), upgrading replicas before the master where required by RDB compatibility. Custom Sentinel ACL users must also account for chart 26's consolidated ACL Secret and cleartext password format.

   BullMQ is upgraded from 5 to 6. Before deploying v6 workers or producers, migrate any legacy repeatable jobs in persisted Redis data and custom extensions to Job Schedulers while still running BullMQ 5; see the [BullMQ migration guide](https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6). Flow jobs without explicit IDs now receive UUIDs, so update any custom integrations that assume numeric IDs.
4. Both dependency charts now use Bitnami's OCI registry. The packaged dependency archives are included; use Helm 3.8 or newer if rebuilding them with `helm dependency build helm`. The database images remain source-built GHCR images, not the `latest` Secure Images used by the chart defaults. The publishing workflow pins the corresponding Bitnami source commits and publishes missing image tags before deployment. Ensure these images have been published before installing the chart outside that workflow.
5. For OpenShift, continue passing `-f helm/platform-specific/openshift.yaml`. It forces restricted-v2 security-context adaptation so OpenShift can assign namespace-specific user and group IDs, while MongoDB now retains the chart's non-root, dropped-capability, seccomp and no-privilege-escalation defaults. FIPS mode is explicitly disabled because the source-built Debian images do not include Bitnami Secure Images FIPS modules.
6. The NotifyBC container now uses a multi-stage build and a slim runtime image containing compiled output and production dependencies. If you extend the image, do not depend on application source files, client build dependencies or build tools being present in the runtime image. The entry point is `node dist/main.js`.

If you build the documentation locally, Node.js 22.22.0 or later is required. See [Developer Notes](../developer-notes/#install-docs-website).

After the above changes are addressed, to upgrade _NotifyBC_ to v7,

- if _NotifyBC_ is deployed from source code, run

  ```sh
  git pull
  git checkout tags/v7.x.x
  npm i && npm run build
  ```

  Replace
  - _v7.x.x_ with a v7 release, preferably latest, found in GitHub such as _v7.0.0_.

- if _NotifyBC_ is deployed to Kubernetes using Helm,
  1. back up MongoDB and complete the database upgrade prerequisites above
  2. run

     ```sh
     git pull
     git checkout tags/v7.x.x
     helm upgrade <release-name> -f helm/platform-specific/<platform>.yaml -f helm/values.local.yaml helm
     ```

     Replace
     - _v7.x.x_ with a v7 release, preferably latest, found in GitHub such as _v7.0.0_.
     - \<release-name\> with installed helm release name
     - \<platform\> with _openshift_ or _aks_ depending on your platform

     Coordinate the MongoDB rollout with the primary-aware upgrade procedure above, and set FCV only after all members have been upgraded and verified.

## v5 to v6

v6 introduced following backward incompatible changes

1. Redis is required. Redis connection is moved from `sms.throttle.clientOptions` and `email.throttle.clientOptions` to `queue.connection`. Update file _src/config.local.[json|js|ts]_ from, for example,

   ```ts
   module.exports = {
     // ...
     sms: {
       throttle: {
         // ...
         datastore: 'ioredis',
         clientOptions: {
           host: '127.0.0.1',
           port: 6379,
         },
       },
     },
     // ...
     email: {
       throttle: {
         // ...
         datastore: 'ioredis',
         clientOptions: {
           host: '127.0.0.1',
           port: 6379,
         },
       },
     },
   };
   ```

   to

   ```ts
   module.exports = {
     // ...
     sms: {
       throttle: {
         // ...
       },
     },
     // ...
     email: {
       throttle: {
         // ...
       },
     },
     queue: {
       connection: {
         host: '127.0.0.1',
         port: 6379,
       },
     },
   };
   ```

   If you deployed NotifyBC using Helm and haven't customized Redis connection in file _src/config.local.[json|js|ts]_, this change is taken care of.

2. config `minTime` in `email.throttle` and `sms.Throttle` is replaced with `max` and `duration`. Effectively _minTime=duration/max_. By default `max` is 4 and `duration` is 1000, equivalent to default `minTime` of 250.

3. Terms for [node roles](../config/nodeRoles.md) have changed. If you defined environment variable _NOTIFYBC_NODE_ROLE_ with value other than _slave_, remove the environment variable; otherwise change it to _secondary_. If you deployed NotifyBC using Helm, this change is taken care of.

4. config `notification.broadcastSubRequestBatchSize` is deprecated. If you defined it in _src/config.local.js_, remove it.
5. Bitnami MongoDB Helm chart is updated from version 14.3.2 to 16.3.3, with corresponding MongoDB from 7.0.4 to 8.0.4. If you deployed _NotifyBC_ using Helm, or if you are running MongoDB 7 and planning to upgrade to MongoDB 8, follow [Upgrade 7.0 to 8.0](https://www.mongodb.com/docs/manual/release-notes/8.0-upgrade/). In particular, ensure `setFeatureCompatibilityVersion` is set to `7.0`
   ```
   db.adminCommand( { getParameter: 1, featureCompatibilityVersion: 1 } )
   db.adminCommand( { setFeatureCompatibilityVersion: "7.0" } )
   ```
6. Default SMTP service is changed from localhost to Ethereal. Make sure to setup [SMTP](../config/email.md#smtp) in production if haven't done so.

After above changes are addressed, to upgrade _NotifyBC_ to v6,

- if _NotifyBC_ is deployed from source code, run

  ```sh
  git pull
  git checkout tags/v6.x.x
  npm i && npm run build
  ```

  Replace
  - _v6.x.x_ with a v6 release, preferably latest, found in GitHub such as _v6.4.1_.

- if _NotifyBC_ is deployed to Kubernetes using Helm,
  1. backup MongoDB database
  2. run
     ```sh
     git pull
     git checkout tags/v6.x.x
     helm upgrade <release-name> -f helm/platform-specific/<platform>.yaml -f helm/values.local.yaml helm
     ```
     Replace
     - _v6.x.x_ with a v6 release, preferably latest, found in GitHub such as _v6.4.1_.
     - \<release-name\> with installed helm release name
     - \<platform\> with _openshift_ or _aks_ depending on your platform

## v4 to v5

v5 introduced following backward incompatible changes

1. Replica set is required for MongoDB. If you deployed NotifyBC using Helm, replica set is already enabled by default.
2. If you use default in-memory database, data in _server/database/data.json_ will not be migrated automatically. Manually migrate if necessary.
3. Update file _src/datasources/db.datasource.local.[json|js|ts]_
   1. rename _url_ property to _uri_
   2. for other properties, instead of following [LoopBack MongoDB data source](https://loopback.io/doc/en/lb4/MongoDB-connector.html#creating-a-mongodb-data-source), follow [Mongoose connection options](https://mongoosejs.com/docs/connections.html#options). In particular, _host_, _port_ and _database_ properties are no longer supported. Use _uri_ instead.

   For example, change

   ```json
   {
     "name": "db",
     "connector": "mongodb",
     "url": "mongodb://127.0.0.1:27017/notifyBC"
   }
   ```

   to

   ```json
   {
     "uri": "mongodb://127.0.0.1:27017/notifyBC"
   }
   ```

   If you deployed NotifyBC using Helm, this is taken care of.

4. API querying operators have changed. Replace following [Loopback operators](https://loopback.io/doc/en/lb4/Where-filter.html#operators) with corresponding [MongoDB operators](https://www.mongodb.com/docs/manual/reference/operator/query/) at your client-side API call.

   | Loopback operators      | MongoDB operators                               |
   | ----------------------- | ----------------------------------------------- |
   | eq                      | $eq                                             |
   | and                     | $and                                            |
   | or                      | $or                                             |
   | gt, gte                 | $gt, $gte                                       |
   | lt, lte                 | $lt, $lte                                       |
   | between                 | (no equivalent, replace with $gt, $and and $lt) |
   | inq, nin                | $in, $nin                                       |
   | near                    | $near                                           |
   | neq                     | $ne                                             |
   | like, nlike             | (replace with $regexp)                          |
   | like, nlike, options: i | (replace with $regexp)                          |
   | regexp                  | $regex                                          |

5. API _order_ filter syntax has changed. Replace syntax from [Loopback](https://loopback.io/doc/en/lb4/Order-filter.html) to [Mongoose](<https://mongoosejs.com/docs/api/query.html#Query.prototype.sort()>) at client-side API call. For example, if your client-side code generates following API call
   ```
   GET http://localhost:3000/api/configurations?filter={"order":["serviceName asc"]}
   ```
   change to either
   ```
   GET http://localhost:3000/api/configurations?filter={"order":[["serviceName","asc"]]}
   ```
   or
   ```
   GET http://localhost:3000/api/configurations?filter={"order":"serviceName"}
   ```
6. In MongoDB administrator collection, email has changed from case-sensitively unique to case-insensitively unique. Make sure administrator emails differ not just by case.
7. When a subscription is created by anonymous user, the _data_ field is preserved. In earlier versions this field is deleted.
8. Dynamic tokens in subscription confirmation request message and duplicated subscription message are not replaced with subscription data, for example {subscription::...} tokens are left unchanged. Update the template of the two messages if dynamic tokens in them depends on subscription data.
9. [Inbound SMTP Server](../config-email/#inbound-smtp-server) no longer accepts command line arguments or environment variables as inputs. All inputs have to be defined in config files shown in the link.
10. If you deployed _NotifyBC_ using Helm, change MongoDB password format in your local values yaml file from
    ```yaml
    # in file helm/values.local.yaml
    mongodb:
      auth:
        rootPassword: <secret>
        replicaSetKey: <secret>
        password: <secret>
    ```
    to
    ```yaml
    # in file helm/values.local.yaml
    mongodb:
      auth:
        rootPassword: <secret>
        replicaSetKey: <secret>
        passwords:
          - <secret>
    ```

After above changes are addressed, to upgrade _NotifyBC_ to v5,

- if _NotifyBC_ is deployed from source code, run

  ```sh
  git pull
  git checkout tags/v5.x.x
  npm i && npm run build
  ```

  Replace
  - _v5.x.x_ with a v6 release, preferably latest, found in GitHub such as _v5.0.0_.

- if _NotifyBC_ is deployed to Kubernetes using Helm,
  1. backup MongoDB database
  2. run
     ```sh
     helm uninstall <release-name>
     ```
     Replace \<release-name\> with installed helm release name
  3. delete PVCs used by MongoDB stateful set
  4. run
     ```sh
     git pull
     git checkout tags/v5.x.x
     helm install <release-name> -f helm/platform-specific/<platform>.yaml -f helm/values.local.yaml helm
     ```
     Replace
     - _v5.x.x_ with a v5 release, preferably latest, found in GitHub such as _v5.0.0_.
     - \<release-name\> with installed helm release name
     - \<platform\> with _openshift_ or _aks_ depending on your platform
  5. restore MongoDB database

## v3 to v4

v4 introduced following backward incompatible changes that need to be addressed in this order

1. The precedence of config, middleware and datasource files has been changed. Local file takes higher precedence than environment specific file. For example, for config file, the new precedence in ascending order is
   1. default file _src/config.ts_
   2. environment specific file _src/config.\<env\>.js_, where \<env\> is determined by environment variable _NODE_ENV_
   3. local file _src/config.local.js_

   To upgrade, if you have environment specific file, merge its content into the local file, then delete it.

2. Config _smtp_ is changed to _email.smtp_. See [SMTP](../config/email.md#smtp) for example.
3. Config _inboundSmtpServer_ is changed to _email.inboundSmtpServer_. See [Inbound SMTP Server](../config/email.md#inbound-smtp-server) for example.
4. Config _email.inboundSmtpServer.bounce_ is changed to _email.bounce_. See [Bounce](../config/email.md#bounce) for example.
5. Config _notification.handleBounce_ is changed to _email.bounce.enabled_.
6. Config _notification.handleListUnsubscribeByEmail_ is changed to _email.listUnsubscribeByEmail.enabled_. See [List-unsubscribe by Email](../config/email.md#list-unsubscribe-by-email) for example.
7. Config _smsServiceProvider_ is changed to _sms.provider_. See [Provider](../config/sms.md#provider) for example.
8. SMS service provider specific settings defined in config _sms_ are changed to _sms.providerSettings_. See [Provider Settings](../config/sms.md#provider-settings) for example. The config object _sms_ now encapsulates all SMS configs - _provider_, _providerSettings_ and _throttle_.
9. Legacy config _subscription.unsubscriptionEmailDomain_ is removed. If you have it defined in your file _src/config.local.js_, replace with _email.inboundSmtpServer.domain_.
10. Helm chart added Redis that requires authentication by default. Create a new password in _helm/values.local.yaml_ to facilitate upgrading

```yaml
# in file helm/values.local.yaml
redis:
  auth:
    password: '<secret>'
```

After above changes are addressed, upgrading to v4 is as simple as

```sh
git pull
git checkout tags/v4.x.x
npm i && npm run build
```

or, if _NotifyBC_ is deployed to Kubernetes using Helm.

```sh
git pull
git checkout tags/v4.x.x
helm upgrade <release-name> -f helm/platform-specific/<platform>.yaml -f helm/values.local.yaml helm
```

Replace _v4.x.x_ with a v4 release, preferably latest, found in GitHub such as _v4.0.0_.

## v2 to v3

v3 introduced following backward incompatible changes

1. Changed output-only fields _failedDispatches_ and _successDispatches_ to _dispatch.failed_ and _dispatch.successful_ respectively in _Notification_ api. If your client app depends on the fields, change accordingly.
2. Changed config _notification.logSuccessfulBroadcastDispatches_ to _notification.guaranteedBroadcastPushDispatchProcessing_ and reversed default value from _false_ to _true_. If you don't want _NotifyBC_ guarantees processing all subscriptions to a broadcast push notification in a node failure resilient way, perhaps for performance reason, set the value to _false_ in file _src/config.local.js_.

After above changes are addressed, upgrading to v3 is as simple as

```sh
git pull
git checkout tags/v3.x.x
npm i && npm run build
```

or, if _NotifyBC_ is deployed to Kubernetes using Helm.

```sh
git pull
git checkout tags/v3.x.x
helm upgrade <release-name> -f helm/platform-specific/<platform>.yaml -f helm/values.local.yaml helm
```

Replace _v3.x.x_ with a v3 release, preferably latest, found in GitHub such as _v3.1.2_.

## OpenShift template to Helm

Upgrading _NotifyBC_ on OpenShift created from OpenShift template to Helm involves 2 steps

1. [Customize and Install Helm chart](#customize-and-install-helm-chart)
2. [Migrate MongoDB data](#migrate-mongodb-data)

### Customize and install Helm chart

Follow [customizations](../installation/#customizations) to create file _helm/values.local.yaml_ containing customized configs such as

- _notify-bc_ configMap
- web route host name and certificates

Then run `helm install` with documented arguments to install a release.

### Migrate MongoDB data

1. backup data from source

   ```sh
   oc exec -i <mongodb-pod> -- bash -c 'mongodump -u "$MONGODB_USER" \
   -p "$MONGODB_PASSWORD" -d $MONGODB_DATABASE --gzip --archive' > notify-bc.gz
   ```

   replace \<mongodb-pod\> with the mongodb pod name.

2. restore backup to target

   ```sh
   cat notify-bc.gz | oc exec -i <mongodb-pod-0> -- \
   bash -c 'mongorestore -u "$MONGODB_USERNAME" -p"$MONGODB_PASSWORD" \
   --uri="mongodb://$K8S_SERVICE_NAME" --db $MONGODB_DATABASE --gzip --drop --archive'
   ```

   replace \<mongodb-pod-0\> with the first pod name in the mongodb stateful set.

If both source and target are in the same OpenShift cluster, the two operations can be
combined into one

```sh
oc exec -i <mongodb-pod> -- bash -c 'mongodump -u "$MONGODB_USER" \
-p "$MONGODB_PASSWORD" -d $MONGODB_DATABASE --gzip --archive' | \
oc exec -i <mongodb-pod-0> -- bash -c \
'mongorestore -u "$MONGODB_USERNAME" -p"$MONGODB_PASSWORD" \
--uri="mongodb://$K8S_SERVICE_NAME" --db $MONGODB_DATABASE --gzip --drop --archive'
```

## v1 to v2

Upgrading _NotifyBC_ from v1 to v2 involves two steps

1. [Update your client code](#update-your-client-code) if needed
2. [Upgrade _NotifyBC_ server](#upgrade-notifybc-server)

### Update your client code

_NotifyBC_ v2 introduced backward incompatible API changes documented in the rest of this section. If your client code will be impacted by the changes, update your code to address the incompatibility first.

#### Query parameter array syntax

In v1 array can be specified in query parameter using two formats

1. by enclosing array elements in square brackets such as `&additionalServices=["s1","s2]` in one query parameter
2. by repeating the query parameters, for example `&additionalServices=s1&additionalServices=s2`

In v2 only the latter format is supported.

#### Date-Time fields

In v1 date-time fields can be specified in date-only string such as 2020-01-01. In v2 the field must be specified in ISO 8601 extended format such as 2020-01-01T00:00:00Z.

#### Return status codes

HTTP response code of success calls to following APIs are changed from 200 to 204

- most PATCH by id requests except for [Update a Subscription
  ](../api-subscription/#update-a-subscription)
- most PUT by id requests except for [Replace a Subscription](../api-subscription/#replace-a-subscription)
- most DELETE by id requests except for [Delete a Subscription (unsubscribing)](../api-subscription/#delete-a-subscription-unsubscribing)

#### Administrator API

- Password is saved to _Administrator_ in v1 and _UserCredential_ in v2. Password is not migrated. New password has to be created by following [Create/Update an Administrator's UserCredential
  ](../api-administrator/#create-update-an-administrator-s-usercredential).
- [Complexity rules](../api/administrator.md#sign-up) have been applied to passwords.
- [login](../api-administrator/#login) API is open to non-admin

### Upgrade _NotifyBC_ server

The procedure to upgrade from v1 to v2 depends on how v1 was installed.

#### Source-code Installation

1. Stop _NotifyBC_
2. Backup app root and database!
3. Make sure current branch is tracking correct remote branch
   ```sh
   git remote set-url origin https://github.com/bcgov/NotifyBC.git
   git branch -u origin/main
   ```
4. Make a note of any extra packages added to _package.json_
5. Run `git pull && git checkout tags/v2.x.x` from app root, replace _v2.x.x_ with a v2 release, preferably latest, found in GitHub such as _v2.9.0_.
6. Make sure _version_ property in _package.json_ is _2.x.x_
7. Add back extra packages noted in step 4
8. Move _server/config.(local|dev|production).(js|json)_ to _src/_ if exists
9. Move _server/datasources.(local|dev|production).(js|json)_ to _src/datasources/db.datasource.(local|dev|production).(js|json)_ if exists. Notice the file name has changed.
10. Move _server/middleware.\*.(js|json)_ to _src/_ if exists. Reorganize top level properties to _all_ or _apiOnly_, where _all_ applies to all requests including web console and _apiOnly_ applies to API requests only. For example, given

```js
module.exports = {
  initial: {
    compression: {},
  },
  'routes:before': {
    morgan: {
      enabled: false,
    },
  },
};
```

if _compression_ middleware will be applied to all requests and _morgan_ will be applied to API requests only, then change the file to

```js
module.exports = {
  all: {
    compression: {},
  },
  apiOnly: {
    morgan: {
      enabled: false,
    },
  },
};
```

11. Run

```sh
npm i && npm run build
```

11. Start server by running `npm run start` or Windows Service

#### OpenShift Installation

1. Run
   ```sh
   git clone https://github.com/bcgov/NotifyBC.git
   cd NotifyBC
   ```
2. Run

   ```sh
   oc delete bc/notify-bc
   oc process -f .openshift-templates/notify-bc-build.yml | oc create -f-
   ```

   ignore _AlreadyExists_ errors

3. Follow OpenShift [Build](../installation/#build)
4. For each environment,
   1. run

      ```sh
      oc project <yourprojectname-<env>>
      oc delete dc/notify-bc-app dc/notify-bc-cron
      oc process -f .openshift-templates/notify-bc.yml | oc create -f-
      ```

      ignore _AlreadyExists_ errors

   2. copy value of environment variable _MONGODB_USER_ from _mongodb_ deployment config to the same environment variable of deployment config _notify-bc-app_ and _notify-bc-cron_, replacing existing value
   3. remove _middleware.local.json_ from configMap _notify-bc_
   4. add _middleware.local.js_ to configMap _notify-bc_ with following content
      ```js
      module.exports = {
        apiOnly: {
          morgan: {
            enabled: false,
          },
        },
      };
      ```
   5. Follow OpenShift [Deploy](../installation/#deploy) or [Change Propagation](../installation/#change-propagation) to tag image
