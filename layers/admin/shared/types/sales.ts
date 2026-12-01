/** Sales figures and orders, as the Campus CMS returns them. Amounts are "1234.50" strings (MXN). */

export interface SalesTotals {
  /** Money in during the period (orders by paid date), including later refunds. */
  gross: string
  /** Money back during the period (orders by refund date). */
  refunds: string
  net: string
  paid_orders: number
  refunded_orders: number
  buyers: number
  average_order: string | null
  /** What promotions took off the list price of the orders paid in the period (also 100% codes). */
  discounts: string
}

export interface SalesPoint {
  /** First day of the bucket (YYYY-MM-DD): the day, or the Monday of the week. */
  date: string
  gross: string
  refunds: string
  net: string
  paid_orders: number
}

export interface CourseSales {
  product_id: number
  title: string
  course_key: string | null
  status: ProductStatus
  sold: number
  refunded: number
  gross: string
  refunds: string
  net: string
}

export interface SalesStats {
  from: string
  to: string
  granularity: 'day' | 'week'
  totals: SalesTotals
  /** Same figures for the same number of days right before. */
  previous: SalesTotals
  series: SalesPoint[]
  courses: CourseSales[]
  /** Current state, not tied to the period. */
  attention: { access_errors: number, pending: number }
}

/** "cancelled": an agreement order whose access a contador removed. */
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'
export type OrderAccess = 'none' | 'granted' | 'revoked' | 'error'

export interface AdminOrder {
  id: number
  username: string
  email: string
  course_key: string
  course_title: string
  /** What was charged: list price − discount. */
  amount: string
  /** Price of the course at purchase time (null on old orders and agreement ones). */
  list_price: string | null
  discount: string
  /** Promotion id behind the discount, and the code typed ("" for an offer). */
  promotion: number | null
  promotion_code: string
  currency: string
  /**
   * "purchase": paid online through a payment gateway.
   * "agreement": redeemed with a company code (amount 0, billed outside the platform).
   * "promotion": a 100% discount code (amount 0, no payment).
   */
  origin: 'purchase' | 'agreement' | 'promotion'
  status: OrderStatus
  access: OrderAccess
  access_error: string
  created: string
  paid_at: string | null
  refunded_at: string | null
}

export interface CmsPage<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
