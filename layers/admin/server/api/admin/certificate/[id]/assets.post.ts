/** Uploads a logo or signature image to the course assets and returns its URL. */
const MAX_BYTES = 2 * 1024 * 1024
const TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg' }

export default defineEventHandler(async (event): Promise<{ url: string }> => {
  const courseId = courseIdParam(event)
  const parts = await readMultipartFormData(event)
  const file = parts?.find(part => part.name === 'file' && part.data)
  const extension = file?.type ? TYPES[file.type] : undefined
  if (!file || !extension) {
    throw createError({ statusCode: 400, statusMessage: 'Sube una imagen PNG o JPG.' })
  }
  if (file.data.length > MAX_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'La imagen pesa más de 2 MB.' })
  }
  const form = new FormData()
  // The name is ours: never the one the browser sent.
  form.append('file', new Blob([new Uint8Array(file.data)], { type: file.type }), `campus-cert-${Date.now()}.${extension}`)
  const response = await edxFetch<{ asset?: { url?: string } }>(
    event,
    studioUrl(`/api/contentstore/v0/file_assets/${courseId}`),
    { method: 'POST', body: form },
  )
  const url = response.asset?.url
  if (!url) throw createError({ statusCode: 502, statusMessage: 'Open edX no devolvió la imagen subida.' })
  return { url }
})
