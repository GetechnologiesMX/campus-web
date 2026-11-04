<script setup lang="ts">
useSeoMeta({
  title: 'Mis certificados',
  description: 'Los certificados de los cursos que aprobaste.',
})

const user = useEdxUser()
const config = useRuntimeConfig()
const requestUrl = useRequestURL()
const loginUrl = computed(() => `${config.public.lmsUrl}/login?next=${encodeURIComponent(requestUrl.href)}`)

// Asked in the browser, like the admin link: the answer is per user and never cached.
const { data: certificates, status, error } = useFetch<Certificate[]>('/api/certificates', {
  server: false,
  immediate: !!user.value,
})

// The certificate page lives in Open edX: a path is relative to the LMS.
function certificateUrl(certificate: Certificate) {
  const url = certificate.download_url
  if (!url) return null
  return /^https?:\/\//.test(url) ? url : `${config.public.lmsUrl.replace(/\/$/, '')}${url}`
}

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' })
function issuedOn(certificate: Certificate) {
  return certificate.issued ? dateFormat.format(new Date(certificate.issued)) : null
}
</script>

<template>
  <div class="section container">
    <header class="header">
      <h1>Mis certificados</h1>
      <p class="muted lead">Los cursos que aprobaste. Ábrelos para verlos o imprimirlos como PDF.</p>
    </header>

    <div v-if="!user" class="empty">
      <h2>Inicia sesión para ver tus certificados</h2>
      <a :href="loginUrl" class="btn btn-primary">Iniciar sesión</a>
    </div>

    <div v-else-if="status === 'pending'" class="card-grid" aria-busy="true">
      <div v-for="n in 2" :key="n" class="skeleton" />
    </div>

    <div v-else-if="error" class="empty">
      <h2>No pudimos cargar tus certificados</h2>
      <p class="muted">Intenta de nuevo en unos minutos.</p>
    </div>

    <ul v-else-if="certificates?.length" class="list">
      <li v-for="certificate in certificates" :key="certificate.course_key" class="item">
        <div>
          <h2>{{ certificate.course_title }}</h2>
          <p v-if="issuedOn(certificate)" class="muted">Expedido el {{ issuedOn(certificate) }}</p>
        </div>
        <a
          v-if="certificateUrl(certificate)"
          :href="certificateUrl(certificate)!"
          class="btn btn-primary"
          target="_blank"
          rel="noopener"
        >
          Ver certificado
        </a>
      </li>
    </ul>

    <div v-else class="empty">
      <h2>Aún no tienes certificados</h2>
      <p class="muted">Aparecen aquí cuando apruebas un curso.</p>
      <a :href="config.public.learnerDashboardUrl" class="btn btn-secondary">Ir a mis cursos</a>
    </div>
  </div>
</template>

<style scoped>
.header {
  margin-bottom: 32px;
}

h1 {
  margin: 0 0 8px;
  font-size: clamp(2.2rem, 5vw, 3.2rem);
  letter-spacing: -0.03em;
  line-height: 1.05;
}

.lead {
  margin: 0;
  max-width: 52ch;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}

.item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border: 1px solid var(--ui-border);
  border-radius: 12px;
}

.item h2 {
  margin: 0 0 4px;
  font-size: 1.15rem;
}

.item p {
  margin: 0;
}
</style>
