<script setup>
import { computed } from 'vue'
import { getWebsites, releasedVersions } from '../versions'

const websites = computed(() => getWebsites(releasedVersions.value))
</script>

<!-- target: without it, VitePress looks for the pages of the other versions in the current one -->
<template>
  <table>
    <thead>
      <tr>
        <th scope="col">Version</th>
        <th scope="col">Documentation</th>
        <th scope="col">Web Components</th>
        <th scope="col">UI components</th>
        <th scope="col">Changes</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="{ name, url, releaseNotes } in websites" :key="url">
        <th scope="row">{{ name }}</th>
        <td>
          <a
            :href="`${url}/docs/`"
            target="_self"
            :aria-label="`Documentation, ${name}`"
            >Documentation</a
          >
        </td>
        <td>
          <a
            :href="`${url}/docs/webcomponents/`"
            target="_self"
            :aria-label="`Examples, ${name}`"
            >Examples</a
          >
        </td>
        <td>
          <a
            :href="`${url}/storybook/demo/`"
            target="_self"
            :aria-label="`Storybook, ${name}`"
            >Storybook</a
          >
        </td>
        <td>
          <a
            v-if="releaseNotes"
            :href="releaseNotes"
            :aria-label="`Release notes, ${name}`"
            >Release notes</a
          >
        </td>
      </tr>
    </tbody>
  </table>
</template>
