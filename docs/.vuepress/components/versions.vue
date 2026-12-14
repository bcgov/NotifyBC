<template>
  <span>
    <label for="docs-version">Version:</label>
    <select id="docs-version" v-model="selected" @change="onChange">
      <option v-for="version in options" :key="version" :value="version">
        {{ version }}
      </option>
    </select>
  </span>
</template>

<script>
import { getCurrentVersion, getVersionDestination, loadVersions } from './versions.js';

export default {
  data() {
    return {
      selected: 'main',
      versions: [],
    };
  },
  computed: {
    options() {
      const options = ['main', ...this.versions];
      if (!options.includes(this.selected)) options.push(this.selected);
      return options;
    },
  },
  async mounted() {
    this.selected = getCurrentVersion(window.location.pathname);
    try {
      this.versions = await loadVersions(fetch);
    } catch (error) {
      console.error('Unable to load documentation versions:', error);
    }
  },
  methods: {
    onChange() {
      const destination = getVersionDestination(
        window.location.pathname,
        this.selected,
        import.meta.env.DEV,
      );
      window.location.href = `${destination}${window.location.search}${window.location.hash}`;
    },
  },
};
</script>

<style scoped>
select {
  appearance: auto;
  border: 1px solid;
}
</style>
