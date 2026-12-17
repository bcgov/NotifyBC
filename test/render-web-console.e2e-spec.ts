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

import { readFileSync } from 'fs';
import { join } from 'path';
import { runInNewContext } from 'vm';
import { renderWebConsole } from '../src/observers/render-web-console';

const template = readFileSync(join(__dirname, '../client/index.html'), 'utf8');

function readConfig(html: string) {
  const script = html.match(
    /<script type="text\/javascript">([\s\S]*?)<\/script>/,
  );
  expect(script).not.toBeNull();
  const context = {};
  runInNewContext(script[1], context);
  return context;
}

describe('renderWebConsole', () => {
  it('injects configuration and defaults missing OIDC values to empty strings', () => {
    const html = renderWebConsole(template, { restApiRoot: '/custom-api' });

    expect(readConfig(html)).toEqual({
      apiUrlPrefix: '/custom-api',
      oidcAuthority: '',
      oidcClientId: '',
    });
  });

  it('safely embeds values in JavaScript without replacing placeholders inside them', () => {
    const clientId = `'"\\\n</script><script>throw 1</script>\u2028\u2029__NOTIFYBC_API_URL_PREFIX__`;
    const html = renderWebConsole(template, {
      restApiRoot: '/api',
      oidc: {
        discoveryUrl: 'https://example.test/.well-known/openid-configuration',
        clientId,
      },
    });

    expect(html).not.toContain('</script><script>throw 1</script>');
    expect(readConfig(html)).toEqual({
      apiUrlPrefix: '/api',
      oidcAuthority: 'https://example.test',
      oidcClientId: clientId,
    });
  });
});
