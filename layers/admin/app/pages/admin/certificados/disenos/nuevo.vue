<script setup lang="ts">
/** A new design: from an uploaded .html file or from a copy of an existing design. */
definePageMeta({ layout: 'admin', middleware: 'admin' })
useSeoMeta({ title: 'Nuevo diseño · Certificados', robots: 'noindex' })

const toast = useToast()
const { data: list } = await useFetch<CertificateDesignList>('/api/admin/certificates/designs', { key: 'admin-certificates-designs-new' })

const form = reactive({ key: '', label: '', description: '', html: '', is_active: false })
const keyTouched = ref(false)
watch(() => form.label, (label) => {
  if (!keyTouched.value) form.key = courseNumberFrom(label).toLowerCase().slice(0, 49)
})

const MAX_BYTES = 200 * 1024
const fileError = ref('')
async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  fileError.value = ''
  if (!file) return
  if (file.size > MAX_BYTES) {
    fileError.value = 'El archivo pesa más de 200 KB.'
    return
  }
  form.html = await file.text()
  if (!form.label) form.label = file.name.replace(/\.html?$/i, '')
}

const startFrom = ref('')
async function copyFrom() {
  if (!startFrom.value) return
  const source = await $fetch<CertificateDesignDetail>(`/api/admin/certificates/designs/${startFrom.value}`)
  form.html = source.html
}

const saving = ref(false)
const saveError = ref('')
async function save() {
  saving.value = true
  saveError.value = ''
  try {
    const created = await $fetch<CertificateDesignDetail>('/api/admin/certificates/designs', { method: 'POST', body: form })
    toast.add({ title: 'Diseño creado', color: 'success' })
    await navigateTo(`/admin/certificados/disenos/${created.key}`)
  }
  catch (e) {
    saveError.value = apiErrorMessage(e, 'No se pudo crear.')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="section container">
    <NuxtLink to="/admin/certificados?tab=disenos" class="back">← Diseños</NuxtLink>
    <header class="admin-header">
      <div>
        <p class="eyebrow">Certificados</p>
        <h1>Nuevo diseño</h1>
        <p class="muted lead">Sube un archivo <code>.html</code> o parte de un diseño existente. Usa las variables de la lista; nada se ejecuta en el servidor.</p>
      </div>
    </header>

    <form class="admin-panel" novalidate @submit.prevent="save">
      <div v-if="saveError" class="notice notice-error" role="alert">{{ saveError }}</div>
      <div class="field-row">
        <div class="field">
          <label for="new-label">Nombre</label>
          <input id="new-label" v-model="form.label" type="text" maxlength="80" required>
        </div>
        <div class="field">
          <label for="new-key">Clave</label>
          <input id="new-key" v-model="form.key" type="text" maxlength="49" pattern="[a-z0-9][a-z0-9-]{1,48}" required @input="keyTouched = true">
          <p class="field-hint">Minúsculas, números y guiones. No se puede cambiar después.</p>
        </div>
      </div>
      <div class="field">
        <label for="new-description">Descripción</label>
        <input id="new-description" v-model="form.description" type="text" maxlength="200">
      </div>

      <div class="field-row start">
        <div class="field">
          <span class="label">Subir HTML</span>
          <label class="btn btn-secondary btn-small">
            <input type="file" class="visually-hidden" accept=".html,.htm,text/html" @change="onFile">
            Elegir archivo .html
          </label>
          <p v-if="fileError" class="field-hint error">{{ fileError }}</p>
        </div>
        <div class="field">
          <label for="new-from">O partir de</label>
          <div class="inline">
            <select id="new-from" v-model="startFrom">
              <option value="">Elige un diseño…</option>
              <option v-for="d in list?.designs ?? []" :key="d.key" :value="d.key">{{ d.label }}</option>
            </select>
            <button type="button" class="btn btn-secondary btn-small" :disabled="!startFrom" @click="copyFrom">Copiar HTML</button>
          </div>
        </div>
      </div>

      <label class="checkbox">
        <input v-model="form.is_active" type="checkbox"> Activarlo al crearlo (aparece al elegir diseño en los cursos)
      </label>

      <CertificateHtmlEditor v-model="form.html" :variables="list?.variables ?? {}" />

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="saving || !form.html.trim()">{{ saving ? 'Creando…' : 'Crear diseño' }}</button>
      </div>
    </form>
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

.inline {
  display: flex;
  align-items: center;
  gap: 8px;
}

.inline select {
  flex: 1;
  min-width: 0;
}

label.btn {
  margin: 0;
  font-weight: 600;
}
</style>
