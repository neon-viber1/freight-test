/** Exceptions the simulator can raise on a shipment. They never change the shipment's progress. */
export const EXCEPTION_TYPES = ['delay', 'customs_hold', 'delivery_attempt_failed'] as const

export type ExceptionType = (typeof EXCEPTION_TYPES)[number]

export const EXCEPTION_LABELS: Record<ExceptionType, string> = {
  delay: 'Delay',
  customs_hold: 'Customs hold',
  delivery_attempt_failed: 'Delivery attempt failed',
}

export function isExceptionStatus(status: string): status is ExceptionType {
  return (EXCEPTION_TYPES as readonly string[]).includes(status)
}
