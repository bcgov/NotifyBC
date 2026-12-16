<!--
 Copyright 2016-present Province of British Columbia

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     http://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
 -->
<template>
  <div>
    <p v-if="resizeError" role="alert">
      The API explorer could not be displayed or resized.
      <a :href="ApiExplorerUrlPrefix" target="_blank" rel="noopener">
        Open the API explorer directly.
      </a>
    </p>
    <iframe
      id="nb-api-explorer"
      ref="explorer"
      :src="ApiExplorerUrlPrefix"
      @load="resizeExplorer"
    ></iframe>
  </div>
</template>
<script>
import { markRaw } from 'vue';

export default {
  data: function () {
    return {
      ApiExplorerUrlPrefix: `${window.apiUrlPrefix || '/api'}/explorer`,
      resizeObserver: null,
      themeObserver: null,
      resizeError: false,
    };
  },
  computed: {
    isDark() {
      return this.$vuetify.theme.current.dark;
    },
  },
  watch: {
    isDark() {
      this.syncSwaggerTheme();
    },
  },
  methods: {
    resizeExplorer(event) {
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.themeObserver?.disconnect();
      this.themeObserver = null;
      const frame = event.target;
      const doc = frame.contentDocument;
      if (!doc?.body || !doc.getElementById('swagger-ui') || !window.ResizeObserver) {
        this.resizeError = true;
        return;
      }
      this.resizeError = false;
      const style = doc.createElement('style');
      style.textContent =
        'html {overflow-y: hidden;} ' +
        '.dark-mode-toggle {display: none !important;} ' +
        '.swagger-ui .dialog-ux .modal-ux {top: 10px; transform: translate(-50%);}';
      doc.head.appendChild(style);
      const body = doc.body;
      this.resizeObserver = markRaw(new ResizeObserver(() => {
        frame.style.height = `${Math.ceil(body.getBoundingClientRect().height)}px`;
      }));
      this.resizeObserver.observe(body);
      if (!this.syncSwaggerTheme()) {
        this.themeObserver = markRaw(new MutationObserver(() => {
          this.syncSwaggerTheme();
        }));
        this.themeObserver.observe(doc.getElementById('swagger-ui'), {
          childList: true,
          subtree: true,
        });
      }
    },
    syncSwaggerTheme() {
      const doc = this.$refs.explorer?.contentDocument;
      const button = doc?.querySelector('.dark-mode-toggle button[aria-pressed]');
      if (!button) return false;
      this.themeObserver?.disconnect();
      this.themeObserver = null;
      if ((button.getAttribute('aria-pressed') === 'true') !== this.isDark) {
        // Use Swagger's toggle so its internal state stays in sync with its CSS.
        button.click();
      }
      return true;
    },
  },
  beforeUnmount() {
    this.resizeObserver?.disconnect();
    this.themeObserver?.disconnect();
  },
};
</script>
<style scoped>
iframe {
  display: block;
  min-width: 100%;
  width: 1px;
  border: none;
}
</style>
