<script setup lang="ts">
// Open edX sends here right after registration: the account exists but the
// session is closed until the user follows the link in the activation email.
useSeoMeta({ title: 'Activa tu cuenta', robots: 'noindex' })

const config = useRuntimeConfig()
const loginUrl = `${config.public.lmsUrl}/login`
</script>

<template>
  <div class="section container">
    <div class="card rise">
      <p class="eyebrow">Ya casi terminas</p>
      <h1>Activa tu cuenta</h1>
      <p class="lead">
        Te enviamos un correo con un enlace de activación. Ábrelo para activar tu cuenta y después inicia sesión.
      </p>
      <p class="muted">
        Hasta que la actives no podrás entrar a la plataforma. Si no ves el correo, revisa tu carpeta de spam.
        Si no te llegó, intenta iniciar sesión y te lo volvemos a enviar.
      </p>
      <a :href="loginUrl" class="btn btn-primary">Iniciar sesión</a>
    </div>
  </div>
</template>

<style scoped>
.card {
  max-width: 560px;
  margin: 0 auto;
  padding: clamp(28px, 6vw, 48px) clamp(20px, 5vw, 40px);
  text-align: center;
}

h1 {
  margin: 0 0 16px;
  font-size: clamp(2rem, 5vw, 2.8rem);
  letter-spacing: -0.03em;
  line-height: 1.05;
}

.lead {
  margin: 0 0 12px;
  font-size: 1.1rem;
}

.muted {
  margin: 0 0 28px;
}
</style>
