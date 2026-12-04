<script setup lang="ts">
/**
 * The course certificate: design and variables (colors, font, logo, texts),
 * signatories, and activation. The design lives in the LMS (catalog and
 * rendering) and in the course's advanced settings; signatories and activation
 * are Studio's. Both are edited here as the logged-in user, so only the
 * course authors (or staff) can save.
 */
const props = defineProps<{ courseKey: string }>()
const toast = useToast()

const api = (path = '') => `/api/admin/certificate/${encodeURIComponent(props.courseKey)}${path}`
const { data, error, status, refresh } = await useFetch<CertificateEditor>(() => api(), { key: `admin-certificate-${props.courseKey}`, server: false })

const form = reactive<CertificateDesignValues>({
  design: '', font: '', primary_color: '', secondary_color: '', logo_url: '', title: '', intro: '', institution: '',
})
const signatories = ref<CertificateSignatory[]>([])
const courseTitle = ref('')
const isActive = ref(false)

function load(editor: CertificateEditor) {
  Object.assign(form, editor.catalog.defaults, editor.design)
  signatories.value = (editor.certificate?.signatories ?? []).map(s => ({ ...s }))
  courseTitle.value = editor.certificate?.course_title ?? ''
  isActive.value = editor.isActive
}
watch(data, (editor) => { if (editor) load(editor) }, { immediate: true })

const MAX_SIGNATORIES = 4
const catalog = computed(() => data.value?.catalog)
// The picker lists active designs; a course on a design that was deactivated since keeps showing it.
const pickerDesigns = computed<CertificateDesignOption[]>(() => {
  const list = catalog.value?.designs ?? []
  const saved = data.value?.design.design
  return saved && !list.some(d => d.key === saved)
    ? [...list, { key: saved, label: saved, description: 'Diseño desactivado: este curso lo conserva.', builtin: false }]
    : list
})

const busy = ref<'design' | 'signatories' | 'activation' | 'upload' | null>(null)
const designError = ref('')
const signatoryError = ref('')

async function saveDesign() {
  busy.value = 'design'
  designError.value = ''
  try {
    Object.assign(form, await $fetch<CertificateDesignValues>(api('/design'), { method: 'PUT', body: form }))
    toast.add({ title: 'Diseño guardado', description: 'Abre la vista previa para verlo.', color: 'success' })
  }
  catch (e) {
    designError.value = apiErrorMessage(e, 'No se pudo guardar el diseño.')
  }
  finally {
    busy.value = null
  }
}

function addSignatory() {
  if (signatories.value.length < MAX_SIGNATORIES) {
    signatories.value.push({ name: '', title: '', organization: '', signature_image_path: '' })
  }
}

async function saveSignatories() {
  busy.value = 'signatories'
  signatoryError.value = ''
  try {
    const saved = await $fetch<{ certificate: CertificateEditor['certificate'], isActive: boolean }>(api('/signatories'), {
      method: 'PUT',
      body: { course_title: courseTitle.value, signatories: signatories.value },
    })
    signatories.value = (saved.certificate?.signatories ?? []).map(s => ({ ...s }))
    isActive.value = saved.isActive
    await refresh()
    toast.add({ title: 'Firmantes guardados', color: 'success' })
  }
  catch (e) {
    signatoryError.value = apiErrorMessage(e, 'No se pudieron guardar los firmantes.')
  }
  finally {
    busy.value = null
  }
}

const activationError = ref('')
async function setActive(value: boolean) {
  busy.value = 'activation'
  activationError.value = ''
  try {
    isActive.value = (await $fetch<{ isActive: boolean }>(api('/activation'), { method: 'POST', body: { is_active: value } })).isActive
    toast.add({ title: value ? 'Certificado activado' : 'Certificado desactivado', color: 'success' })
  }
  catch (e) {
    activationError.value = apiErrorMessage(e, 'No se pudo cambiar el estado.')
  }
  finally {
    busy.value = null
  }
}

/** Uploads a PNG/JPG to the course assets and gives back its URL. */
async function upload(event: Event): Promise<string | null> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return null
  busy.value = 'upload'
  try {
    const body = new FormData()
    body.append('file', file)
    return (await $fetch<{ url: string }>(api('/assets'), { method: 'POST', body })).url
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e, 'No se pudo subir la imagen.'), color: 'error' })
    return null
  }
  finally {
    busy.value = null
  }
}

async function onLogo(event: Event) {
  const url = await upload(event)
  if (url) form.logo_url = url
}

async function onSignature(event: Event, signatory: CertificateSignatory) {
  const url = await upload(event)
  if (url) signatory.signature_image_path = url
}

/** The LMS serves the course assets; a logo saved as a path needs its address to show here. */
const config = useRuntimeConfig()
const assetSrc = (path: string) => (path.startsWith('/') ? `${config.public.lmsUrl}${path}` : path)
</script>

<template>
  <div>
    <div v-if="error" class="notice notice-error" role="alert">
      {{ apiErrorMessage(error, 'No se pudo cargar el certificado.') }}
      <button type="button" class="btn btn-secondary" @click="refresh()">Reintentar</button>
    </div>
    <p v-else-if="status === 'pending' && !data" class="muted">Cargando el certificado…</p>

    <CertificatesDisabledNotice v-else-if="data && !data.enabled" />

    <template v-else-if="data && catalog">
      <section class="admin-panel">
        <div class="status-head">
          <h2>Estado</h2>
          <span class="state" :class="{ on: isActive }">{{ isActive ? 'Activo' : 'Inactivo' }}</span>
        </div>
        <p class="muted panel-intro">
          Los alumnos que aprueban reciben su certificado solo mientras esté activo. Apruebas con la calificación mínima que
          defines en Studio → Configuración → Calificación.
        </p>
        <div v-if="activationError" class="notice notice-error" role="alert">{{ activationError }}</div>
        <div class="form-actions">
          <button v-if="!isActive" type="button" class="btn btn-primary" :disabled="busy !== null || !data.certificate" @click="setActive(true)">
            {{ busy === 'activation' ? 'Activando…' : 'Activar certificado' }}
          </button>
          <button v-else type="button" class="btn btn-secondary" :disabled="busy !== null" @click="setActive(false)">
            {{ busy === 'activation' ? 'Desactivando…' : 'Desactivar' }}
          </button>
          <a class="btn btn-secondary" :href="data.previewUrl" target="_blank" rel="noopener">Vista previa</a>
        </div>
        <p v-if="!data.certificate" class="field-hint">Guarda al menos un firmante para poder activarlo.</p>
        <p v-else-if="isActive" class="field-hint">No lo desactives ni lo edites si ya hay certificados emitidos: quienes ya lo tienen verían cambios.</p>
      </section>

      <form class="admin-panel" novalidate @submit.prevent="saveDesign">
        <h2>Diseño</h2>
        <p class="muted panel-intro">Elige un diseño y ajusta sus colores, fuente y textos. Los cambios aplican a todos los certificados del curso.</p>
        <div v-if="designError" class="notice notice-error" role="alert">{{ designError }}</div>

        <div class="field">
          <span class="label">Diseño</span>
          <CertificateDesignCarousel
            v-model="form.design"
            :designs="pickerDesigns"
            :values="form"
            :signatories="signatories"
            :course-title="courseTitle"
          />
          <p class="field-hint">Las miniaturas usan tus colores, fuente y textos aunque aún no los guardes. Los diseños nuevos se suben en <NuxtLink to="/admin/certificados?tab=disenos">Certificados → Diseños</NuxtLink>.</p>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="cert-primary">Color principal</label>
            <input id="cert-primary" v-model="form.primary_color" type="color">
          </div>
          <div class="field">
            <label for="cert-secondary">Color del texto</label>
            <input id="cert-secondary" v-model="form.secondary_color" type="color">
          </div>
          <div class="field">
            <label for="cert-font">Fuente</label>
            <select id="cert-font" v-model="form.font">
              <option v-for="font in catalog.fonts" :key="font.key" :value="font.key">{{ font.label }}</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label for="cert-institution">Institución</label>
          <input id="cert-institution" v-model="form.institution" type="text" :maxlength="catalog.limits.text">
          <p class="field-hint">Aparece en el encabezado y en la frase de introducción. Vacío usa el nombre de la plataforma.</p>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="cert-title">Título</label>
            <input id="cert-title" v-model="form.title" type="text" :maxlength="catalog.limits.text">
          </div>
          <div class="field">
            <label for="cert-intro">Frase de introducción</label>
            <input id="cert-intro" v-model="form.intro" type="text" :maxlength="catalog.limits.text">
          </div>
        </div>

        <div class="field">
          <span class="label">Logo</span>
          <div class="logo-row">
            <img v-if="form.logo_url" :src="assetSrc(form.logo_url)" alt="Logo actual" class="logo-preview">
            <span v-else class="muted">Sin logo propio: se usa el de Campus.</span>
            <label class="btn btn-secondary" :class="{ disabled: busy !== null }">
              <input type="file" class="visually-hidden" accept="image/png,image/jpeg" :disabled="busy !== null" @change="onLogo">
              {{ busy === 'upload' ? 'Subiendo…' : form.logo_url ? 'Cambiar logo' : 'Subir logo' }}
            </label>
            <button v-if="form.logo_url" type="button" class="btn btn-secondary" @click="form.logo_url = ''">Quitar</button>
          </div>
          <p class="field-hint">PNG o JPG de hasta 2 MB, mejor con fondo transparente.</p>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary" :disabled="busy !== null">{{ busy === 'design' ? 'Guardando…' : 'Guardar diseño' }}</button>
        </div>
      </form>

      <form class="admin-panel" novalidate @submit.prevent="saveSignatories">
        <h2>Firmantes</h2>
        <p class="muted panel-intro">De 1 a {{ MAX_SIGNATORIES }}. Firma opcional: PNG transparente de 450 × 150 px.</p>
        <div v-if="signatoryError" class="notice notice-error" role="alert">{{ signatoryError }}</div>

        <div class="field">
          <label for="cert-course-title">Título del curso en el certificado (opcional)</label>
          <input id="cert-course-title" v-model="courseTitle" type="text" maxlength="255">
          <p class="field-hint">Solo si el nombre oficial es demasiado largo. Vacío usa el nombre del curso.</p>
        </div>

        <fieldset v-for="(signatory, index) in signatories" :key="signatory.id ?? `new-${index}`" class="signatory">
          <legend>Firmante {{ index + 1 }}</legend>
          <div class="field-row">
            <div class="field">
              <label :for="`sig-name-${index}`">Nombre</label>
              <input :id="`sig-name-${index}`" v-model="signatory.name" type="text" maxlength="120" required>
            </div>
            <div class="field">
              <label :for="`sig-title-${index}`">Cargo</label>
              <input :id="`sig-title-${index}`" v-model="signatory.title" type="text" maxlength="120" required>
            </div>
            <div class="field">
              <label :for="`sig-org-${index}`">Organización</label>
              <input :id="`sig-org-${index}`" v-model="signatory.organization" type="text" maxlength="120">
            </div>
          </div>
          <div class="logo-row">
            <img v-if="signatory.signature_image_path" :src="assetSrc(signatory.signature_image_path)" alt="Firma" class="signature-preview">
            <label class="btn btn-secondary" :class="{ disabled: busy !== null }">
              <input type="file" class="visually-hidden" accept="image/png,image/jpeg" :disabled="busy !== null" @change="onSignature($event, signatory)">
              {{ signatory.signature_image_path ? 'Cambiar firma' : 'Subir firma' }}
            </label>
            <button v-if="signatory.signature_image_path" type="button" class="btn btn-secondary" @click="signatory.signature_image_path = ''">Quitar firma</button>
            <button type="button" class="btn btn-secondary" :disabled="signatories.length <= 1" @click="signatories.splice(index, 1)">Quitar firmante</button>
          </div>
        </fieldset>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" :disabled="signatories.length >= MAX_SIGNATORIES" @click="addSignatory">Agregar firmante</button>
          <button type="submit" class="btn btn-primary" :disabled="busy !== null || !signatories.length">{{ busy === 'signatories' ? 'Guardando…' : 'Guardar firmantes' }}</button>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.status-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.state {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  background: var(--ui-bg-elevated);
}

.state.on {
  background: color-mix(in srgb, var(--ui-success) 18%, transparent);
  color: var(--ui-success);
}

input[type='color'] {
  width: 64px;
  height: 40px;
  padding: 2px;
}

.logo-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin: 8px 0;
}

.logo-preview {
  max-height: 56px;
  max-width: 200px;
}

.signature-preview {
  max-height: 48px;
}

.signatory {
  margin: 0 0 16px;
  padding: 16px;
  border: 1px solid var(--ui-border);
  border-radius: var(--brand-radius-sm);
}

label.btn {
  margin: 0;
}

label.btn:focus-within {
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}
</style>
