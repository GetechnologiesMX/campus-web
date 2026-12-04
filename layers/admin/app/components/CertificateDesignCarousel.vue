<script setup lang="ts">
/**
 * Pick a certificate design by looking at it: a carousel of live previews
 * rendered with the values being edited (colors, font, texts, signatories).
 * Keyboard: the cards are a radio group (arrows move between them).
 */
const props = defineProps<{
  designs: CertificateDesignOption[]
  values: Partial<CertificateDesignValues>
  signatories?: CertificateSignatory[]
  courseTitle?: string
}>()
const model = defineModel<string>({ required: true })

const { previews, errors } = useCertificatePreviews(
  () => props.designs.map(d => d.key),
  () => ({ values: props.values, signatories: props.signatories?.length ? props.signatories : undefined, course_title: props.courseTitle }),
)

const track = ref<HTMLElement>()
function scroll(direction: 1 | -1) {
  const el = track.value
  if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
}

// Bring the chosen card into view (on load and when chosen with the keyboard).
watch(model, async (key) => {
  await nextTick()
  track.value?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
})
</script>

<template>
  <div class="carousel">
    <button type="button" class="nav prev" aria-label="Diseños anteriores" @click="scroll(-1)">
      <UIcon name="i-lucide-chevron-left" />
    </button>
    <div ref="track" class="track" role="radiogroup" aria-label="Diseño del certificado">
      <label v-for="design in designs" :key="design.key" :data-key="design.key" class="slide" :class="{ selected: model === design.key }">
        <input v-model="model" type="radio" name="certificate-design" :value="design.key" class="visually-hidden">
        <CertificateThumb :html="previews[design.key]" :error="errors[design.key]" :title="`Vista previa: ${design.label}`" />
        <span class="caption">
          <strong>{{ design.label }}</strong>
          <span v-if="design.builtin === false" class="tag">Propio</span>
          <UIcon v-if="model === design.key" name="i-lucide-check-circle-2" class="check" />
        </span>
        <span class="muted description">{{ design.description }}</span>
      </label>
    </div>
    <button type="button" class="nav next" aria-label="Más diseños" @click="scroll(1)">
      <UIcon name="i-lucide-chevron-right" />
    </button>
  </div>
</template>

<style scoped>
.carousel {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 8px;
}

.track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(240px, 32%);
  gap: 16px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 4px 2px 12px;
  scrollbar-width: thin;
}

.slide {
  display: grid;
  gap: 8px;
  padding: 10px;
  border: 2px solid var(--ui-border);
  border-radius: var(--brand-radius-sm);
  scroll-snap-align: start;
  cursor: pointer;
  background: var(--ui-bg);
}

.slide.selected {
  border-color: var(--ui-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-primary) 18%, transparent);
}

.slide:focus-within {
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}

.caption {
  display: flex;
  align-items: center;
  gap: 8px;
}

.check {
  margin-left: auto;
  color: var(--ui-primary);
}

.tag {
  padding: 0 8px;
  border-radius: 999px;
  font-size: 0.75rem;
  background: var(--ui-bg-elevated);
}

.description {
  font-size: 0.85rem;
}

.nav {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--ui-border);
  border-radius: 999px;
  background: var(--ui-bg);
  cursor: pointer;
}

@media (max-width: 40rem) {
  .nav {
    display: none;
  }

  .carousel {
    grid-template-columns: 1fr;
  }

  .track {
    grid-auto-columns: 80%;
  }
}
</style>
