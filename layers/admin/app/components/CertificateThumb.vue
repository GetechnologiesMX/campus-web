<script setup lang="ts">
/**
 * A certificate page shrunk into a card. The HTML comes from our own LMS, but
 * designs can be uploaded by any contador: the iframe is sandboxed (no
 * scripts, no same-origin access) on top of the LMS's own CSP.
 */
defineProps<{ html?: string, error?: string, title: string }>()

// The page is laid out at 1000 px wide and scaled to the card's width.
const PAGE_WIDTH = 1000
const box = ref<HTMLElement>()
const scale = ref(0.25)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) scale.value = entry.contentRect.width / PAGE_WIDTH
  })
  if (box.value) observer.observe(box.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="box" class="thumb">
    <iframe v-if="html" :srcdoc="html" sandbox="" :title="title" tabindex="-1" loading="lazy" :style="{ transform: `scale(${scale})` }" />
    <p v-else class="muted placeholder">{{ error || 'Cargando vista previa…' }}</p>
  </div>
</template>

<style scoped>
.thumb {
  position: relative;
  width: 100%;
  aspect-ratio: 1000 / 740;
  overflow: hidden;
  border-radius: var(--brand-radius-sm);
  background: var(--ui-bg-elevated);
}

iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 1000px;
  height: 740px;
  border: 0;
  transform-origin: 0 0;
  pointer-events: none;
}

.placeholder {
  display: grid;
  place-items: center;
  height: 100%;
  margin: 0;
  padding: 1rem;
  font-size: 0.85rem;
  text-align: center;
}
</style>
