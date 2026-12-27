<script setup>
import { useData } from 'vitepress'

const { theme } = useData()
</script>

<template>
  <div v-if="theme.developmentVersion" class="custom-block warning">
    <p>
      This is the documentation of a development version ({{
        theme.developmentVersion
      }}). If you use a released version, see the
      <a :href="theme.stableDocsUrl" target="_self">stable documentation</a>.
    </p>
  </div>
</template>

<style scoped>
.custom-block {
  margin-bottom: 24px;
}
</style>
