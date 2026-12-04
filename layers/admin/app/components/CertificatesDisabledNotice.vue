<script setup lang="ts">
/** Certificates are off on this platform (`make certificados-off`): nothing to configure. */
</script>

<template>
  <section class="admin-panel disabled" role="status">
    <UIcon name="i-lucide-award" class="icon" />
    <h2>Funcionalidad no activada</h2>
    <p class="muted">Los certificados no están activos en esta plataforma. Contacta a soporte para habilitarlos.</p>
  </section>
</template>

<style scoped>
.disabled {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 48px 24px;
  text-align: center;
}

.icon {
  width: 40px;
  height: 40px;
  color: var(--ui-text-muted);
}

h2 {
  margin: 0;
}
</style>
