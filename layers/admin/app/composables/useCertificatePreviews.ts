/**
 * Rendered previews of certificate designs (HTML for an <iframe srcdoc>), from
 * the LMS through the CMS (`POST /api/admin/certificates/preview`). Rendered
 * again, after a short pause, whenever the designs or the values change.
 */
export interface CertificatePreviewInput {
  values?: Partial<CertificateDesignValues>
  signatories?: CertificateSignatory[]
  course_title?: string
}

export function useCertificatePreviews(keys: MaybeRefOrGetter<string[]>, input: MaybeRefOrGetter<CertificatePreviewInput>) {
  const previews = ref<Record<string, string>>({})
  const errors = ref<Record<string, string>>({})
  let timer: ReturnType<typeof setTimeout> | undefined
  let round = 0

  async function load() {
    const current = ++round
    const body = toValue(input)
    await Promise.all(toValue(keys).map(async (key) => {
      try {
        const { html } = await $fetch<{ html: string }>('/api/admin/certificates/preview', {
          method: 'POST',
          body: { design: key, ...body },
        })
        // A newer round started while this one was loading: drop the old answer.
        if (current === round) previews.value = { ...previews.value, [key]: html }
      }
      catch (e) {
        if (current === round) errors.value = { ...errors.value, [key]: apiErrorMessage(e, 'Sin vista previa') }
      }
    }))
  }

  if (import.meta.client) {
    watch(() => [toValue(keys), toValue(input)], () => {
      clearTimeout(timer)
      timer = setTimeout(load, 400)
    }, { deep: true, immediate: true })
    onScopeDispose(() => clearTimeout(timer))
  }

  return { previews, errors, reload: load }
}
