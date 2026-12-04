/** One issued certificate, as the CMS returns it (GET /api/v1/me/certificates/). */
export interface Certificate {
  course_key: string
  course_title: string
  certificate_type: string | null
  issued: string | null
  grade: string | null
  /** A path on the LMS (or a full URL): the certificate page itself lives in Open edX. */
  download_url: string | null
}
