/** Creates the course certificate with its signatories, or updates them. Activating is a separate step. */
export default defineEventHandler(async (event) => {
  const courseId = courseIdParam(event)
  const body = await readBody(event)
  const signatories = readSignatories(body, courseId)
  const courseTitle = typeof body?.course_title === 'string' ? body.course_title.replace(/\s+/g, ' ').trim().slice(0, 255) : ''

  const certs = await getStudioCertificates(event, courseId)
  const existing = certs.certificates[0]
  // Studio only lets staff edit an active certificate; say it before Open edX answers 403.
  if (existing && certs.is_active && !certs.is_global_staff) {
    throw createError({ statusCode: 409, statusMessage: 'El certificado está activo: desactívalo para cambiar los firmantes.' })
  }

  if (existing) {
    await edxFetch(event, studioUrl(`/certificates/${courseId}/${existing.id}`), {
      method: 'PUT',
      body: { ...existing, course_title: courseTitle, signatories },
    })
  }
  else {
    await edxFetch(event, studioUrl(`/certificates/${courseId}/`), {
      method: 'POST',
      body: {
        name: 'Certificado de Campus',
        description: 'Certificado de finalización',
        course_title: courseTitle,
        is_active: false,
        signatories,
      },
    })
  }
  const saved = await getStudioCertificates(event, courseId)
  const certificate = saved.certificates[0]
  return {
    certificate: certificate
      ? { id: certificate.id, course_title: certificate.course_title ?? '', signatories: certificate.signatories ?? [] }
      : null,
    isActive: saved.is_active,
  }
})
