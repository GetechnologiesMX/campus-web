<script setup lang="ts">
/**
 * Certificates for the whole platform: whether they are on and issued
 * automatically, the designs (Campus and uploaded), the general settings Open
 * edX puts on every certificate, and the issued ones. Each course picks its
 * design and signatories in its own Certificado tab.
 */
definePageMeta({ layout: 'admin', middleware: 'admin' })
useSeoMeta({ title: 'Certificados · Administración', robots: 'noindex' })

const route = useRoute()
const toast = useToast()

const { data: status, error: statusError, refresh: refreshStatus } = await useFetch<CertificateStatus>('/api/admin/certificates/emission', {
  key: 'admin-certificates-status',
})

const tabs = [
  { value: 'estado', label: 'Estado y emisión' },
  { value: 'disenos', label: 'Diseños' },
  { value: 'general', label: 'Configuración general' },
  { value: 'emitidos', label: 'Emitidos' },
] as const
type Tab = typeof tabs[number]['value']
const tab = computed<Tab>({
  get: () => tabs.find(t => t.value === route.query.tab)?.value ?? 'estado',
  set: value => navigateTo({ query: { ...route.query, tab: value === 'estado' ? undefined : value, page: undefined } }, { replace: true }),
})

// --- estado y emisión ----------------------------------------------------------------

const savingEmission = ref(false)
async function setAutoGeneration(value: boolean) {
  savingEmission.value = true
  try {
    status.value = await $fetch<CertificateStatus>('/api/admin/certificates/emission', { method: 'PUT', body: { auto_generation: value } })
    toast.add({ title: value ? 'Emisión automática encendida' : 'Emisión automática apagada', color: 'success' })
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e, 'No se pudo cambiar.'), color: 'error' })
  }
  finally {
    savingEmission.value = false
  }
}

// --- diseños -------------------------------------------------------------------------

const { data: designList, error: designsError, refresh: refreshDesigns } = useFetch<CertificateDesignList>('/api/admin/certificates/designs', {
  key: 'admin-certificates-designs',
  server: false,
  immediate: false,
})
watch(tab, (value) => { if (value === 'disenos' && !designList.value) refreshDesigns() }, { immediate: true })
const designs = computed(() => designList.value?.designs ?? [])
const { previews, errors: previewErrors } = useCertificatePreviews(() => (tab.value === 'disenos' ? designs.value.map(d => d.key) : []), {})

const busyDesign = ref<string | null>(null)
async function toggleDesign(design: CertificateDesignSummary) {
  busyDesign.value = design.key
  try {
    await $fetch(`/api/admin/certificates/designs/${design.key}`, { method: 'PUT', body: { is_active: !design.is_active } })
    await refreshDesigns()
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e, 'No se pudo cambiar.'), color: 'error' })
  }
  finally {
    busyDesign.value = null
  }
}

async function duplicate(design: CertificateDesignSummary) {
  const suggested = `${design.key}-copia`.slice(0, 49)
  const key = window.prompt('Clave del nuevo diseño (minúsculas, números y guiones):', suggested)?.trim()
  if (!key) return
  busyDesign.value = design.key
  try {
    await $fetch(`/api/admin/certificates/designs/${design.key}/duplicate`, { method: 'POST', body: { key } })
    toast.add({ title: 'Copia creada, inactiva hasta que la actives', color: 'success' })
    await navigateTo(`/admin/certificados/disenos/${key}`)
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e, 'No se pudo duplicar.'), color: 'error' })
  }
  finally {
    busyDesign.value = null
  }
}

// --- configuración general -----------------------------------------------------------

const GENERAL_FIELDS: { name: keyof CertificateGeneralSettings, label: string, hint: string }[] = [
  { name: 'platform_name', label: 'Nombre de la plataforma', hint: 'Aparece en los certificados cuando el curso no define una institución.' },
  { name: 'logo_src', label: 'Logo por omisión', hint: 'Enlace a la imagen (https:// o una ruta que empiece con /). Un curso puede usar el suyo.' },
  { name: 'company_about_url', label: 'Enlace «Acerca de»', hint: '' },
  { name: 'company_privacy_url', label: 'Enlace de privacidad', hint: '' },
  { name: 'company_tos_url', label: 'Enlace de términos y condiciones', hint: '' },
  { name: 'company_verified_certificate_url', label: 'Enlace «¿Qué es un certificado verificado?»', hint: '' },
]
const general = reactive<CertificateGeneralSettings>({
  platform_name: '', logo_src: '', company_about_url: '', company_privacy_url: '', company_tos_url: '', company_verified_certificate_url: '',
})
const { data: generalData, refresh: refreshGeneral } = useFetch<CertificateGeneralSettings>('/api/admin/certificates/settings', {
  key: 'admin-certificates-settings',
  server: false,
  immediate: false,
})
watch(tab, (value) => { if (value === 'general' && !generalData.value) refreshGeneral() }, { immediate: true })
watch(generalData, (value) => { if (value) Object.assign(general, value) })
const savingGeneral = ref(false)
const generalError = ref('')
async function saveGeneral() {
  savingGeneral.value = true
  generalError.value = ''
  try {
    Object.assign(general, await $fetch<CertificateGeneralSettings>('/api/admin/certificates/settings', { method: 'PUT', body: general }))
    toast.add({ title: 'Configuración guardada', color: 'success' })
  }
  catch (e) {
    generalError.value = apiErrorMessage(e, 'No se pudo guardar.')
  }
  finally {
    savingGeneral.value = false
  }
}

// --- emitidos ------------------------------------------------------------------------

const { data: products } = useFetch<Product[]>('/api/admin/products', { key: 'admin-certificates-products', server: false, default: () => [] })
const courses = computed(() => products.value.filter(p => p.course_key).map(p => ({ key: p.course_key!, title: p.title })))
const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
const course = ref(typeof route.query.course === 'string' ? route.query.course : '')
const page = computed(() => Number(route.query.page) || 1)
const issuedQuery = computed(() => ({
  q: route.query.q || undefined,
  course: route.query.course || undefined,
  page: page.value > 1 ? page.value : undefined,
}))
const { data: issued, status: issuedStatus, error: issuedError } = useFetch<IssuedCertificatePage>('/api/admin/certificates/issued', {
  key: 'admin-certificates-issued',
  query: issuedQuery,
  server: false,
  immediate: false,
  watch: [issuedQuery, () => tab.value === 'emitidos'],
})
const pages = computed(() => (issued.value ? Math.max(1, Math.ceil(issued.value.count / issued.value.page_size)) : 1))
function applyFilters() {
  navigateTo({ query: { ...route.query, q: search.value.trim() || undefined, course: course.value || undefined, page: undefined } }, { replace: true })
}
function goToPage(value: number) {
  navigateTo({ query: { ...route.query, page: value > 1 ? value : undefined } }, { replace: true })
}
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
</script>

<template>
  <div class="section container">
    <header class="admin-header rise">
      <div>
        <p class="eyebrow">Administración</p>
        <h1>Certificados</h1>
        <p class="muted lead">Diseños, configuración y certificados emitidos de toda la plataforma. Cada curso elige su diseño y sus firmantes en su pestaña <strong>Certificado</strong>.</p>
      </div>
    </header>

    <div v-if="statusError" class="notice notice-error" role="alert">
      {{ apiErrorMessage(statusError, 'No pudimos consultar los certificados en Open edX.') }}
      <button type="button" class="link-button" @click="refreshStatus()">Reintentar</button>
    </div>

    <CertificatesDisabledNotice v-else-if="status && !status.enabled" />

    <template v-else-if="status">
      <div class="tabs rise" role="tablist" aria-label="Secciones de certificados">
        <button
          v-for="t in tabs"
          :id="`tab-${t.value}`"
          :key="t.value"
          type="button"
          role="tab"
          class="chip"
          :aria-selected="tab === t.value"
          :aria-controls="`panel-${t.value}`"
          @click="tab = t.value"
        >
          {{ t.label }}
        </button>
      </div>

      <div :id="`panel-${tab}`" role="tabpanel" :aria-labelledby="`tab-${tab}`" class="rise">
        <!-- Estado y emisión -->
        <section v-if="tab === 'estado'" class="admin-panel">
          <h2>Estado</h2>
          <ul class="checks">
            <li><UIcon name="i-lucide-check" class="ok" /> Certificados web activos en la plataforma</li>
            <li><UIcon name="i-lucide-check" class="ok" /> Diseños de Campus habilitados</li>
            <li>
              <UIcon :name="status.auto_generation ? 'i-lucide-check' : 'i-lucide-pause'" :class="status.auto_generation ? 'ok' : 'off'" />
              Emisión automática al aprobar: <strong>{{ status.auto_generation ? 'encendida' : 'apagada' }}</strong>
            </li>
          </ul>
          <p class="muted panel-intro">
            Con la emisión automática apagada nadie recibe certificados nuevos al aprobar; los ya emitidos se conservan. Cada curso
            además debe tener su certificado <strong>activo</strong> (pestaña Certificado del curso).
          </p>
          <div class="form-actions">
            <button v-if="status.auto_generation" type="button" class="btn btn-secondary" :disabled="savingEmission" @click="setAutoGeneration(false)">
              {{ savingEmission ? 'Apagando…' : 'Apagar emisión automática' }}
            </button>
            <button v-else type="button" class="btn btn-primary" :disabled="savingEmission" @click="setAutoGeneration(true)">
              {{ savingEmission ? 'Encendiendo…' : 'Encender emisión automática' }}
            </button>
          </div>
        </section>

        <!-- Diseños -->
        <section v-else-if="tab === 'disenos'" class="admin-panel">
          <div class="panel-head">
            <div>
              <h2>Diseños</h2>
              <p class="muted panel-intro">Los de <strong>Campus</strong> no se editan: duplícalos para hacer el tuyo. Los desactivados no aparecen al elegir diseño, pero los cursos que ya los usan los conservan.</p>
            </div>
            <NuxtLink to="/admin/certificados/disenos/nuevo" class="btn btn-primary">Nuevo diseño</NuxtLink>
          </div>
          <div v-if="designsError" class="notice notice-error" role="alert">{{ apiErrorMessage(designsError, 'No se pudieron cargar los diseños.') }}</div>
          <p v-else-if="!designList" class="muted">Cargando diseños…</p>
          <div v-else class="design-grid">
            <article v-for="design in designs" :key="design.key" class="design-card" :class="{ inactive: !design.is_active }">
              <CertificateThumb :html="previews[design.key]" :error="previewErrors[design.key]" :title="`Vista previa: ${design.label}`" />
              <div class="design-meta">
                <strong>{{ design.label }}</strong>
                <span class="tag">{{ design.builtin ? 'Campus' : 'Propio' }}</span>
                <span class="tag" :class="{ on: design.is_active }">{{ design.is_active ? 'Activo' : 'Inactivo' }}</span>
              </div>
              <p class="muted small">{{ design.description || design.key }}</p>
              <div class="design-actions">
                <NuxtLink :to="`/admin/certificados/disenos/${design.key}`" class="btn btn-secondary btn-small">{{ design.builtin ? 'Ver HTML' : 'Editar' }}</NuxtLink>
                <button type="button" class="btn btn-secondary btn-small" :disabled="busyDesign !== null" @click="duplicate(design)">Duplicar</button>
                <button v-if="!design.builtin" type="button" class="btn btn-secondary btn-small" :disabled="busyDesign !== null" @click="toggleDesign(design)">
                  {{ design.is_active ? 'Desactivar' : 'Activar' }}
                </button>
              </div>
            </article>
          </div>
        </section>

        <!-- Configuración general -->
        <form v-else-if="tab === 'general'" class="admin-panel" novalidate @submit.prevent="saveGeneral">
          <h2>Configuración general</h2>
          <p class="muted panel-intro">Lo que Open edX usa en todos los certificados. Cada guardado queda en el historial del LMS.</p>
          <div v-if="generalError" class="notice notice-error" role="alert">{{ generalError }}</div>
          <p v-if="!generalData" class="muted">Cargando…</p>
          <template v-else>
            <div v-for="field in GENERAL_FIELDS" :key="field.name" class="field">
              <label :for="`general-${field.name}`">{{ field.label }}</label>
              <input :id="`general-${field.name}`" v-model="general[field.name]" type="text" :maxlength="field.name === 'platform_name' ? 80 : 500">
              <p v-if="field.hint" class="field-hint">{{ field.hint }}</p>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary" :disabled="savingGeneral">{{ savingGeneral ? 'Guardando…' : 'Guardar configuración' }}</button>
            </div>
          </template>
        </form>

        <!-- Emitidos -->
        <section v-else class="admin-panel">
          <h2>Certificados emitidos</h2>
          <form class="filters" @submit.prevent="applyFilters">
            <input v-model="search" type="search" placeholder="Buscar alumno, nombre o correo" aria-label="Buscar">
            <select v-model="course" aria-label="Curso">
              <option value="">Todos los cursos</option>
              <option v-for="c in courses" :key="c.key" :value="c.key">{{ c.title }}</option>
            </select>
            <button type="submit" class="btn btn-secondary">Filtrar</button>
          </form>
          <div v-if="issuedError" class="notice notice-error" role="alert">{{ apiErrorMessage(issuedError, 'No se pudieron cargar.') }}</div>
          <p v-else-if="issuedStatus === 'pending' && !issued" class="muted">Cargando…</p>
          <p v-else-if="issued && !issued.results.length" class="muted">No hay certificados emitidos con estos filtros.</p>
          <template v-else-if="issued">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr><th>Alumno</th><th>Curso</th><th>Modo</th><th>Emitido</th><th /></tr>
                </thead>
                <tbody>
                  <tr v-for="row in issued.results" :key="`${row.username}-${row.course_id}`">
                    <td><strong>{{ row.name || row.username }}</strong><br><span class="muted small">{{ row.username }}</span></td>
                    <td>{{ row.course_title }}</td>
                    <td>{{ row.mode }}</td>
                    <td>{{ row.created ? dateFormat.format(new Date(row.created)) : '—' }}</td>
                    <td><a v-if="row.url" :href="row.url" target="_blank" rel="noopener">Ver</a></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="pager">
              <span class="muted small">{{ issued.count }} en total · página {{ page }} de {{ pages }}</span>
              <button type="button" class="btn btn-secondary btn-small" :disabled="page <= 1" @click="goToPage(page - 1)">Anterior</button>
              <button type="button" class="btn btn-secondary btn-small" :disabled="page >= pages" @click="goToPage(page + 1)">Siguiente</button>
            </div>
          </template>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--ui-border);
}

.chip {
  padding: 9px 16px;
  border: 1px solid var(--ui-border);
  border-radius: 999px;
  background: var(--ui-bg);
  font: inherit;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--ui-text-highlighted);
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

.chip:hover {
  border-color: var(--ui-text-highlighted);
}

.chip[aria-selected='true'] {
  background: var(--ui-text-highlighted);
  border-color: var(--ui-text-highlighted);
  color: var(--ui-text-inverted);
}

.chip:focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}

.checks {
  display: grid;
  gap: 8px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}

.checks li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ok {
  color: var(--ui-success);
}

.off {
  color: var(--ui-text-muted);
}

.panel-head {
  margin-bottom: 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 24px;
}

.design-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  gap: 20px;
}

.design-card {
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--ui-border);
  border-radius: var(--brand-radius-sm);
}

.design-card.inactive {
  opacity: 0.7;
}

.design-meta,
.design-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.tag {
  padding: 0 8px;
  border-radius: 999px;
  font-size: 0.75rem;
  background: var(--ui-bg-elevated);
}

.tag.on {
  background: color-mix(in srgb, var(--ui-success) 18%, transparent);
  color: var(--ui-success);
}

.small {
  font-size: 0.85rem;
  margin: 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.filters input {
  flex: 1 1 220px;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 8px;
  border-bottom: 1px solid var(--ui-border);
  text-align: left;
  vertical-align: top;
}

.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
