/**
 * Certificate design on top of the LMS catalog and Studio, as the logged-in user.
 * The LMS validates the values again when it renders (designs.resolve): this
 * only keeps junk out of the course settings.
 */
import type { H3Event } from 'h3'

const HEX_COLOR = /^#[0-9a-f]{6}$/i
// https URL or a path on the site, no quotes, spaces or angle brackets (same rule as the LMS).
const LOGO_URL = /^(https:\/\/|\/(?!\/))[^\s"'<>\\]*$/

export function fetchCatalog(): Promise<CertificateCatalog> {
  return $fetch<CertificateCatalog>(lmsApiUrl('/api/campus-certificates/v1/designs/')).catch(() => {
    throw createError({
      statusCode: 502,
      statusMessage: 'El LMS no respondió con los diseños de certificado. Revisa que la plataforma esté encendida y que los certificados estén activos (make certificados).',
    })
  })
}

function text(value: unknown, label: string, max: number, required = false) {
  const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (required && !clean) throw createError({ statusCode: 400, statusMessage: `Escribe ${label}.` })
  if (clean.length > max) throw createError({ statusCode: 400, statusMessage: `${label} puede tener hasta ${max} caracteres.` })
  return clean
}

function color(value: unknown, label: string) {
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
    throw createError({ statusCode: 400, statusMessage: `${label} debe ser un color como #1F6FEB.` })
  }
  return value
}

/** The design values of a request body; unknown designs or fonts are refused. */
export function readDesign(body: unknown, catalog: CertificateCatalog): CertificateDesignValues {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  if (!catalog.designs.some(d => d.key === raw.design)) {
    throw createError({ statusCode: 400, statusMessage: 'Elige uno de los diseños.' })
  }
  if (!catalog.fonts.some(f => f.key === raw.font)) {
    throw createError({ statusCode: 400, statusMessage: 'Elige una de las fuentes.' })
  }
  const logo = typeof raw.logo_url === 'string' ? raw.logo_url.trim() : ''
  if (logo && (logo.length > 500 || !LOGO_URL.test(logo))) {
    throw createError({ statusCode: 400, statusMessage: 'El logo debe ser una imagen subida o un enlace https.' })
  }
  const max = catalog.limits.text
  return {
    design: raw.design as string,
    font: raw.font as string,
    primary_color: color(raw.primary_color, 'El color principal'),
    secondary_color: color(raw.secondary_color, 'El color secundario'),
    logo_url: logo,
    title: text(raw.title, 'el título', max),
    intro: text(raw.intro, 'la frase de introducción', max),
    institution: text(raw.institution, 'el nombre de la institución', max),
  }
}

const MAX_SIGNATORIES = 4

/** A signature image of this course (or an https URL), or empty. */
function signaturePath(value: unknown, courseId: string) {
  const path = typeof value === 'string' ? value.trim() : ''
  if (!path) return ''
  const own = path.startsWith(`/asset-v1:${courseId.replace('course-v1:', '')}+type@asset`)
  if (!own && !/^https:\/\/[^\s"'<>\\]+$/.test(path)) {
    throw createError({ statusCode: 400, statusMessage: 'La firma debe ser una imagen subida desde esta pantalla.' })
  }
  return path
}

export function readSignatories(body: unknown, courseId: string): CertificateSignatory[] {
  const list = (body as { signatories?: unknown } | null)?.signatories
  if (!Array.isArray(list) || list.length < 1 || list.length > MAX_SIGNATORIES) {
    throw createError({ statusCode: 400, statusMessage: `Agrega de 1 a ${MAX_SIGNATORIES} firmantes.` })
  }
  return list.map((item: Record<string, unknown>, index) => ({
    ...(Number.isInteger(item.id) ? { id: item.id as number } : {}),
    name: text(item.name, `el nombre del firmante ${index + 1}`, 120, true),
    title: text(item.title, `el cargo del firmante ${index + 1}`, 120, true),
    organization: text(item.organization, 'la organización', 120),
    signature_image_path: signaturePath(item.signature_image_path, courseId),
  }))
}

interface StudioCertificates {
  certificates: { id: number, course_title: string, signatories: CertificateSignatory[], [key: string]: unknown }[]
  is_active: boolean
  is_global_staff: boolean
}

export function getStudioCertificates(event: H3Event, courseId: string) {
  return edxFetch<StudioCertificates>(event, studioUrl(`/api/contentstore/v1/certificates/${courseId}`))
}

/** The LMS preview page the author opens in the browser, so it uses the public LMS address. */
export function previewUrl(courseId: string) {
  return `${useRuntimeConfig().public.lmsUrl.replace(/\/$/, '')}/certificates/course/${courseId}?preview=verified`
}
