<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'
import { getMinorVersion, releasedVersions, STABLE_URL } from '../versions'

const { theme } = useData()

const newerVersion = computed(() => {
  const [newest] = releasedVersions.value
  const isOutdated =
    newest && getMinorVersion(newest) !== getMinorVersion(theme.value.version)
  return isOutdated ? newest : null
})
</script>

<template>
  <div v-if="!theme.isRelease || newerVersion" class="custom-block warning">
    <p v-if="!theme.isRelease">
      This is the documentation of a development version ({{ theme.version }}).
      If you use a released version, see the
      <a :href="`${STABLE_URL}/docs/`" target="_self">stable documentation</a>.
    </p>
    <p v-else>
      This is the documentation of version {{ theme.version }}. The latest
      version is {{ newerVersion }}: see the
      <a :href="`${STABLE_URL}/docs/`" target="_self">stable documentation</a>.
    </p>
  </div>
</template>

<style scoped>
.custom-block {
  margin-bottom: 24px;
}
</style>
