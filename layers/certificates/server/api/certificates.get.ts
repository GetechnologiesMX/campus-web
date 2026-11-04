/**
 * The logged-in user's certificates: /api/certificates → CMS /api/v1/me/certificates/,
 * as the user. Status codes pass through (401 when there is no session).
 */
export default defineEventHandler(async (event) => {
  const response = await cmsRequest(event, '/api/v1/me/certificates/')
  setResponseStatus(event, response.status)
  const text = await response.text()
  try {
    return JSON.parse(text)
  }
  catch {
    // Not JSON (e.g. the CMS is down and a proxy answered): don't leak HTML.
    return { detail: 'El CMS no respondió correctamente. Intenta de nuevo.' }
  }
})
