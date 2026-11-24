/** Certificate design and signatories of a course, as the admin edits them (`/api/admin/certificate/<course>`). */

export interface CertificateDesignOption {
  key: string
  label: string
  description: string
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
  /** What the course has saved; fields it lacks use the catalog defaults. */
  design: Partial<CertificateDesignValues>
  /** Null until the first signatories are saved. */
  certificate: { id: number, course_title: string, signatories: CertificateSignatory[] } | null
  isActive: boolean
  /** The LMS preview page (mode verified). */
  previewUrl: string
}
