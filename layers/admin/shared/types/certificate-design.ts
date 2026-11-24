/** Certificate design and signatories of a course, as the admin edits them (`/api/admin/certificate/<course>`). */

export interface CertificateDesignOption {
  key: string
  label: string
  description: string
  /** A Campus design (a file of the plugin, read only); false for uploaded ones. */
  builtin?: boolean
}

/** Whether certificates are on (`make certificados-on/off`) and issued automatically. */
export interface CertificateStatus {
  enabled: boolean
  html_view: boolean
  custom_templates: boolean
  auto_generation: boolean
}

/** A design in the Certificados page (`/api/admin/certificates/designs/`). */
export interface CertificateDesignSummary extends CertificateDesignOption {
  builtin: boolean
  is_active: boolean
  modified?: string | null
  modified_by?: string
}

export interface CertificateDesignDetail extends CertificateDesignSummary {
  /** Jinja source. */
  html: string
}

export interface CertificateDesignList {
  designs: CertificateDesignSummary[]
  /** Variable name -> what it holds, for the HTML editor. */
  variables: Record<string, string>
}

/** General settings Open edX uses on every certificate. */
export interface CertificateGeneralSettings {
  platform_name: string
  logo_src: string
  company_about_url: string
  company_privacy_url: string
  company_tos_url: string
  company_verified_certificate_url: string
}

export interface IssuedCertificate {
  username: string
  name: string
  course_id: string
  course_title: string
  mode: string
  status: string
  created: string | null
  url: string
}

export interface IssuedCertificatePage {
  count: number
  page: number
  page_size: number
  results: IssuedCertificate[]
}

export interface CertificateFontOption {
  key: string
  label: string
}

/** The variables an author can change; what the LMS keeps in the course (`cert_html_view_overrides.campus`). */
export interface CertificateDesignValues {
  design: string
  font: string
  primary_color: string
  secondary_color: string
  logo_url: string
  title: string
  intro: string
  institution: string
}

/** The LMS catalog (`/api/campus-certificates/v1/designs/`). */
export interface CertificateCatalog {
  designs: CertificateDesignOption[]
  fonts: CertificateFontOption[]
  defaults: CertificateDesignValues
  limits: { text: number }
  status: Partial<CertificateStatus>
}

export interface CertificateSignatory {
  id?: number
  name: string
  title: string
  organization: string
  /** Path of the signature image in the course assets (`/asset-v1:...`), or empty. */
  signature_image_path: string
}

export interface CertificateEditor {
  catalog: CertificateCatalog
  /** False when certificates are off on the platform: the tab only shows a notice. */
  enabled: boolean
  /** What the course has saved; fields it lacks use the catalog defaults. */
  design: Partial<CertificateDesignValues>
  /** Null until the first signatories are saved. */
  certificate: { id: number, course_title: string, signatories: CertificateSignatory[] } | null
  isActive: boolean
  /** The LMS preview page (mode verified). */
  previewUrl: string
}
