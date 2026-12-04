/** Activates or deactivates the course certificate (learners get certificates only while it is active). */
export default defineEventHandler(async (event) => {
  const courseId = courseIdParam(event)
  const body = await readBody<{ is_active?: unknown }>(event)
  if (typeof body?.is_active !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'Indica si se activa o se desactiva.' })
  }
  const certs = await getStudioCertificates(event, courseId)
  if (!certs.certificates[0]) {
    throw createError({ statusCode: 409, statusMessage: 'Primero guarda los firmantes: el certificado aún no existe.' })
  }
  await edxFetch(event, studioUrl(`/certificates/activation/${courseId}/`), { method: 'POST', body: { is_active: body.is_active } })
  return { isActive: body.is_active }
})
