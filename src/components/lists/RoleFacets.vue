<template>
  <!-- Under a role's header: what it centres on (mute), then its tech stack (small mono) -->
  <div v-if="focus.length || stack.length" class="facets">
    <p v-if="focus.length" class="focus">{{ focus.join(" · ") }}</p>
    <!-- Each name on one line: a long stack wraps between names, never inside one ("Java (Quarkus)") -->
    <p v-if="stack.length" class="stack">
      <template v-for="(name, i) in stack" :key="name"
        >{{ i ? " · " : "" }}<span class="name">{{ name }}</span></template
      >
    </p>
  </div>
</template>

<script setup lang="ts">
/** A role's focus areas and stack (RoleModel, ExperienceFolderItem) */
defineProps<{ focus: string[]; stack: string[] }>();
</script>

<style scoped>
.facets {
  margin-top: 6px;
}
.focus {
  color: var(--mute);
}
.stack .name {
  white-space: nowrap;
}
.stack {
  margin-top: 2px;
  font: 12px/1.6 var(--font-mono);
  color: var(--mute);
}
</style>
