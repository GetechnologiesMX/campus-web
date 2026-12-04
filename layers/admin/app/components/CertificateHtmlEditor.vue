<script setup lang="ts">
/**
 * The HTML (Jinja) of a design with a live preview next to it, rendered by the
 * LMS with example data. Syntax errors come back with their line number.
 */
const props = defineProps<{ variables: Record<string, string>, readonly?: boolean }>()
const html = defineModel<string>({ required: true })

const preview = ref('')
const previewError = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
let round = 0

async function render() {
  const current = ++round
  if (!html.value.trim()) {
    preview.value = ''
    previewError.value = ''
    return
  }
  try {
    const result = await $fetch<{ html: string }>('/api/admin/certificates/preview', { method: 'POST', body: { html: html.value } })
    if (current !== round) return
    preview.value = result.html
    previewError.value = ''
  }
  catch (e) {
    if (current === round) previewError.value = apiErrorMessage(e, 'No se pudo mostrar la vista previa.')
  }
}

if (import.meta.client) {
  watch(html, () => {
    clearTimeout(timer)
    timer = setTimeout(render, 600)
  }, { immediate: true })
  onScopeDispose(() => clearTimeout(timer))
}

// Built in code: a literal "{{" inside a Vue template would close the interpolation.
const placeholder = (name: string) => `{${'{'} ${name} }${'}'}`

const example = `{% for f in firmantes %}
  <div>{{ f.nombre }} — {{ f.cargo }}</div>
{% endfor %}`
</script>

<template>
  <div class="editor">
    <div class="source">
      <label for="design-html" class="label">HTML del diseño (Jinja)</label>
      <textarea id="design-html" v-model="html" spellcheck="false" :readonly="props.readonly" rows="28" />
      <details class="vars">
        <summary>Variables disponibles</summary>
        <dl>
          <template v-for="(description, name) in variables" :key="name">
            <dt><code>{{ placeholder(String(name)) }}</code></dt>
            <dd>{{ description }}</dd>
          </template>
        </dl>
        <p class="muted small">Firmantes (lista):</p>
        <pre>{{ example }}</pre>
        <p class="muted small">Todo se escapa solo. No se ejecuta JavaScript: los <code>&lt;script&gt;</code> no corren en el certificado.</p>
      </details>
    </div>
    <div class="result">
      <span class="label">Vista previa (datos de ejemplo)</span>
      <div v-if="previewError" class="notice notice-error" role="alert">{{ previewError }}</div>
      <p v-if="!preview && !previewError" class="muted small">Escribe o sube el HTML para ver cómo queda.</p>
      <CertificateThumb v-else-if="preview" :html="preview" title="Vista previa del diseño" />
    </div>
  </div>
</template>

<style scoped>
.editor {
  margin-top: 8px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

@media (max-width: 64rem) {
  .editor {
    grid-template-columns: 1fr;
  }
}

.source,
.result {
  display: grid;
  gap: 8px;
}

.result {
  position: sticky;
  top: 16px;
}

textarea {
  width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85rem;
  line-height: 1.45;
  tab-size: 2;
}

.vars dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin: 8px 0;
  font-size: 0.85rem;
}

.vars dd {
  margin: 0;
}

.vars pre {
  padding: 8px;
  border-radius: 6px;
  background: var(--ui-bg-elevated);
  font-size: 0.8rem;
  overflow-x: auto;
}

.small {
  font-size: 0.85rem;
  margin: 4px 0;
}
</style>
