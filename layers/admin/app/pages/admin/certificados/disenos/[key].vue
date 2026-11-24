<script setup lang="ts">
/** One design: Campus designs are shown read only; uploaded ones are edited here. */
definePageMeta({ layout: 'admin', middleware: 'admin' })

const route = useRoute()
const toast = useToast()
const key = String(route.params.key)

const { data: design, error } = await useFetch<CertificateDesignDetail>(`/api/admin/certificates/designs/${key}`, { key: `admin-design-${key}` })
const { data: list } = await useFetch<CertificateDesignList>('/api/admin/certificates/designs', { key: 'admin-certificates-designs-vars' })
useSeoMeta({ title: () => `${design.value?.label ?? 'Diseño'} · Certificados`, robots: 'noindex' })

const form = reactive({ label: '', description: '', html: '', is_active: true })
watch(design, (value) => {
  if (value) Object.assign(form, { label: value.label, description: value.description, html: value.html, is_active: value.is_active })
}, { immediate: true })

const saving = ref(false)
const saveError = ref('')
async function save() {
  saving.value = true
  saveError.value = ''
  try {
    design.value = await $fetch<CertificateDesignDetail>(`/api/admin/certificates/designs/${key}`, { method: 'PUT', body: form })
    toast.add({ title: 'Diseño guardado', color: 'success' })
  }
  catch (e) {
    saveError.value = apiErrorMessage(e, 'No se pudo guardar.')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="section container">
    <NuxtLink to="/admin/certificados?tab=disenos" class="back">← Diseños</NuxtLink>
    <div v-if="error" class="notice notice-error" role="alert">{{ apiErrorMessage(error, 'No existe ese diseño.') }}</div>
    <template v-else-if="design">
      <header class="admin-header">
        <div>
          <p class="eyebrow">{{ design.builtin ? 'Diseño de Campus' : 'Diseño propio' }} · {{ design.key }}</p>
          <h1>{{ design.label }}</h1>
          <p v-if="design.modified_by" class="muted">Última edición: {{ design.modified_by }}</p>
        </div>
      </header>

      <p v-if="design.builtin" class="notice notice-info">
        Los diseños de Campus no se editan. Usa <strong>Duplicar</strong> en la lista de diseños para hacer una copia editable.
      </p>
      <p v-else class="notice notice-warning">
        Editar un diseño cambia también los certificados ya emitidos de los cursos que lo usan: se muestran con el diseño actual.
      </p>

      <form class="admin-panel" novalidate @submit.prevent="save">
        <div v-if="saveError" class="notice notice-error" role="alert">{{ saveError }}</div>
        <div v-if="!design.builtin" class="field-row">
          <div class="field">
            <label for="design-label">Nombre</label>
            <input id="design-label" v-model="form.label" type="text" maxlength="80" required>
          </div>
          <div class="field">
            <label for="design-description">Descripción</label>
            <input id="design-description" v-model="form.description" type="text" maxlength="200">
          </div>
        </div>
        <label v-if="!design.builtin" class="checkbox">
          <input v-model="form.is_active" type="checkbox"> Activo (aparece al elegir diseño en los cursos)
        </label>
        <CertificateHtmlEditor v-model="form.html" :variables="list?.variables ?? {}" :readonly="design.builtin" />
        <div v-if="!design.builtin" class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar diseño' }}</button>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.back {
  display: inline-block;
  margin-bottom: 12px;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 20px 0 28px;
  font-weight: 500;
}
</style>
