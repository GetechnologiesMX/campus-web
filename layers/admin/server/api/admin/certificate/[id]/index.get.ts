/** The certificate of a course for the editor: LMS catalog, saved design, signatories and state. Not cached. */
interface AdvancedSettings {
  cert_html_view_overrides?: { value?: { campus?: Partial<CertificateDesignValues> } }
}

export default defineEventHandler(async (event): Promise<CertificateEditor> => {
  const courseId = courseIdParam(event)
  const catalog = await fetchCatalog()
  // Certificates off: Studio's certificate API is not even mounted. Show the notice and stop.
  if (catalog.status?.enabled === false) {
    return { catalog, enabled: false, design: {}, certificate: null, isActive: false, previewUrl: '' }
  }
  const [settings, certs] = await Promise.all([
    edxFetch<AdvancedSettings>(event, studioUrl(`/api/contentstore/v0/advanced_settings/${courseId}?filter_fields=cert_html_view_overrides`)),
    getStudioCertificates(event, courseId),
  ])
  const certificate = certs.certificates[0]
  return {
    catalog,
    enabled: true,
    design: settings.cert_html_view_overrides?.value?.campus ?? {},
    certificate: certificate
      ? { id: certificate.id, course_title: certificate.course_title ?? '', signatories: certificate.signatories ?? [] }
      : null,
    isActive: certs.is_active,
    previewUrl: previewUrl(courseId),
  }
})
