/**
 * Saves the design variables in the course (advanced setting `cert_html_view_overrides`,
 * key `campus`) and leaves any other key of that setting as it is.
 */
interface AdvancedSettings {
  cert_html_view_enabled?: { value?: boolean }
  cert_html_view_overrides?: { value?: Record<string, unknown> }
}

export default defineEventHandler(async (event): Promise<CertificateDesignValues> => {
  const courseId = courseIdParam(event)
  const design = readDesign(await readBody(event), await fetchCatalog())
  const path = `/api/contentstore/v0/advanced_settings/${courseId}`

  const current = await edxFetch<AdvancedSettings>(event, studioUrl(`${path}?filter_fields=cert_html_view_overrides,cert_html_view_enabled`))
  const body: Record<string, { value: unknown }> = {
    cert_html_view_overrides: { value: { ...current.cert_html_view_overrides?.value, campus: design } },
  }
  // The web view must be on for the certificate to open; it is by default in new courses.
  if (current.cert_html_view_enabled?.value === false) body.cert_html_view_enabled = { value: true }

  await edxFetch(event, studioUrl(path), { method: 'PATCH', body })
  return design
})
