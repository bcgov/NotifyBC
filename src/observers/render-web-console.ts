// Copyright 2016-present Province of British Columbia
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

interface WebConsoleConfig {
  restApiRoot: string;
  oidc?: {
    discoveryUrl?: string;
    clientId?: string;
  };
}

export function renderWebConsole(
  html: string,
  config: WebConsoleConfig,
): string {
  const values: Record<string, string> = {
    __NOTIFYBC_API_URL_PREFIX__: config.restApiRoot ?? '',
    __NOTIFYBC_OIDC_AUTHORITY__:
      config.oidc?.discoveryUrl?.split(
        /\/\.well-known\/openid-configuration$/,
      )[0] ?? '',
    __NOTIFYBC_OIDC_CLIENT_ID__: config.oidc?.clientId ?? '',
  };

  return html.replace(
    /__NOTIFYBC_(?:API_URL_PREFIX|OIDC_AUTHORITY|OIDC_CLIENT_ID)__/g,
    (placeholder) =>
      JSON.stringify(values[placeholder])
        .slice(1, -1)
        .replace(
          /['<\u2028\u2029]/g,
          (character) =>
            `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
        ),
  );
}
