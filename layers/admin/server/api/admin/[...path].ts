/**
 * /api/admin/* → CMS /api/v1/*, as the logged-in user. Only the CMS routes the
 * admin uses are forwarded; status codes and error bodies pass through as-is.
 */
const ALLOWED = /^(me|stats|products(\/\d+(\/(image|create-course|put-on-sale|withdraw|archive))?)?|orders(\/\d+(\/retry-access)?)?|agreements(\/\d+(\/(codes|generate|void|revoke|export))?)?|promotions(\/\d+)?|certificates\/(emission|designs(\/[a-z0-9][a-z0-9-]{1,48}(\/duplicate)?)?|preview|settings|issued))$/
// These make the CMS write to Open edX, which can take a while (Studio republishes the course).
const OPEN_EDX_WRITES = /\/(image|create-course|retry-access)$/

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, 'path') ?? ''
  if (!ALLOWED.test(path)) {
    throw createError({ statusCode: 404, statusMessage: 'No encontrado' })
  }

  const method = event.method
  if (method !== 'GET' && method !== 'HEAD') {
    // The LMS cookies are SameSite=Lax already; this also refuses forms
    // posted from other sites on the shared domain.
    const origin = getRequestHeader(event, 'origin')
    if (origin !== getRequestURL(event).origin) {
      throw createError({ statusCode: 403, statusMessage: 'Origen no permitido' })
    }
  }

  const query = getRequestURL(event).search
  const contentType = getRequestHeader(event, 'content-type')
  // Raw bytes, so multipart image uploads keep their boundary.
  const raw = method === 'GET' || method === 'HEAD' ? undefined : await readRawBody(event, false)
  const response = await cmsRequest(event, `/api/v1/${path}/${query}`, {
    method,
    headers: contentType ? { 'content-type': contentType } : undefined,
    body: raw && new Uint8Array(raw),
  }, OPEN_EDX_WRITES.test(path) ? 120_000 : undefined)

  if (response.ok && method !== 'GET' && method !== 'HEAD' && (path.startsWith('products') || path.startsWith('promotions'))) {
    // Price, offer, image, copy or sale status may have changed: the catalog must not wait for its cache.
    await invalidateCatalogCache()
  }

  setResponseStatus(event, response.status)
  if (response.status === 204) return null
  // The agreement codes CSV: a download, passed through as the CMS sends it.
  if (response.ok && response.headers.get('content-type')?.startsWith('text/csv')) {
    setResponseHeader(event, 'content-type', response.headers.get('content-type')!)
    const disposition = response.headers.get('content-disposition')
    if (disposition) setResponseHeader(event, 'content-disposition', disposition)
    return response.text()
  }
  const text = await response.text()
  try {
    return JSON.parse(text)
  }
  catch {
    // Not JSON (e.g. the CMS is down and a proxy answered): don't leak HTML.
    return { detail: response.ok ? text : 'El CMS no respondió correctamente. Intenta de nuevo.' }
  }
})
