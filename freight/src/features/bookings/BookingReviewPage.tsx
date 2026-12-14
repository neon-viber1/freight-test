import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Clock } from '../../adapters'
import { GOODS_CATEGORIES } from '../../domain'
import type { BookingInput } from '../../domain'
import { mockBookingRepository, mockShipmentRepository } from '../../mock'
import { useSession } from '../../auth'
import { formatMoney } from '../quotes/formatMoney'
import { createBookingFromQuote } from './createBookingFromQuote'
import type { BookingDeps, BookingSubmission, SelectedQuote } from './createBookingFromQuote'
import '../quotes/quotes.css'

const systemClock: Clock = { now: () => new Date() }
const defaultDeps = (clock: Clock): BookingDeps => ({ shipments: mockShipmentRepository, bookings: mockBookingRepository, clock })

/** Goods fields as typed; the value is converted to a number on submit. */
interface GoodsForm {
  category: string
  hsCode: string
  declaredValue: string
  currency: string
  unNumber: string
}

const EMPTY: BookingInput = { shipperReference: '', contactName: '', contactPhoneOrEmail: '', pickupStart: '', pickupEnd: '' }
const EMPTY_GOODS: GoodsForm = { category: 'General', hsCode: '', declaredValue: '', currency: 'EUR', unNumber: '' }

/** Which input receives focus for each error field. */
const FOCUS_ID: Record<string, string> = {
  shipperReference: 'booking-shipperReference',
  contactName: 'booking-contactName',
  contactPhoneOrEmail: 'booking-contactPhoneOrEmail',
  pickupWindow: 'booking-pickupStart',
  goodsCategory: 'booking-goodsCategory',
  hsCode: 'booking-hsCode',
  declaredValue: 'booking-declaredValue',
  currency: 'booking-currency',
  unNumber: 'booking-unNumber',
}
const ORDER = [
  'shipperReference', 'contactName', 'contactPhoneOrEmail', 'pickupWindow',
  'goodsCategory', 'hsCode', 'declaredValue', 'currency', 'unNumber',
]

export function BookingReviewPage({ clock = systemClock, deps }: { clock?: Clock; deps?: BookingDeps }) {
  const selected = (useLocation().state as { selected?: SelectedQuote } | null)?.selected
  const navigate = useNavigate()
  const { user } = useSession()
  const [form, setForm] = useState<BookingInput>(EMPTY)
  const [goods, setGoods] = useState<GoodsForm>(EMPTY_GOODS)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)

  if (!selected) {
    return (
      <div className="quotes-page">
        <h1>Review booking</h1>
        <p>No quote selected. <Link to="/quotes">Back to Quotes</Link></p>
      </div>
    )
  }

  const set = (patch: Partial<BookingInput>) => setForm({ ...form, ...patch })

  const setGood = (patch: Partial<GoodsForm>) => setGoods({ ...goods, ...patch })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    setSubmitting(true)
    try {
      const submission: BookingSubmission = {
        ...form,
        goods: {
          category: goods.category,
          hsCode: goods.hsCode,
          declaredValue: goods.declaredValue.trim() === '' ? NaN : Number(goods.declaredValue),
          currency: goods.currency,
          unNumber: goods.unNumber,
        },
      }
      const result = await createBookingFromQuote(deps ?? defaultDeps(clock), selected, submission, user?.username)
      if (!result.ok) {
        const next: Record<string, string> = {}
        for (const err of result.errors) next[err.field] = err.message
        setErrors(next)
        const first = ORDER.find((k) => k in next)
        if (first) document.getElementById(FOCUS_ID[first])?.focus()
        return
      }
      setErrors({})
      navigate(`/bookings/${result.booking.reference}/confirmation`)
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  const text = (name: 'shipperReference' | 'contactName' | 'contactPhoneOrEmail', label: string) => (
    <div className="field">
      <label htmlFor={`booking-${name}`}>{label}</label>
      <input
        id={`booking-${name}`}
        type="text"
        value={form[name]}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `booking-${name}-error` : undefined}
        onChange={(e) => set({ [name]: e.target.value })}
      />
      {errors[name] && (
        <p id={`booking-${name}-error`} role="alert" className="form-error">
          {errors[name]}
        </p>
      )}
    </div>
  )

  const goodsField = (name: 'hsCode' | 'declaredValue' | 'currency' | 'unNumber', label: string) => (
    <div className="field">
      <label htmlFor={`booking-${name}`}>{label}</label>
      <input
        id={`booking-${name}`}
        type="text"
        value={goods[name]}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `booking-${name}-error` : undefined}
        onChange={(e) => setGood({ [name]: e.target.value })}
      />
      {errors[name] && (
        <p id={`booking-${name}-error`} role="alert" className="form-error">
          {errors[name]}
        </p>
      )}
    </div>
  )

  const windowError = errors.pickupWindow
  const windowProps = {
    type: 'datetime-local',
    'aria-invalid': Boolean(windowError),
    'aria-describedby': windowError ? 'booking-pickupWindow-error' : undefined,
  } as const

  return (
    <div className="quotes-page">
      <h1>Review booking</h1>
      <section aria-labelledby="booking-quote-heading">
        <h2 id="booking-quote-heading">Selected quote</h2>
        <p>
          {selected.origin} to {selected.destination} · {selected.serviceLevel} · Total{' '}
          <strong>{formatMoney(selected.quote.total)}</strong>
        </p>
      </section>
      <form className="quote-form" onSubmit={submit} noValidate aria-label="Booking details">
        {text('shipperReference', 'Shipper reference')}
        {text('contactName', 'Pickup contact name')}
        {text('contactPhoneOrEmail', 'Pickup contact phone or email')}
        <div className="field">
          <label htmlFor="booking-pickupStart">Pickup window start</label>
          <input
            id="booking-pickupStart"
            {...windowProps}
            value={form.pickupStart}
            onChange={(e) => set({ pickupStart: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="booking-pickupEnd">Pickup window end</label>
          <input id="booking-pickupEnd" {...windowProps} value={form.pickupEnd} onChange={(e) => set({ pickupEnd: e.target.value })} />
          {windowError && (
            <p id="booking-pickupWindow-error" role="alert" className="form-error">
              {windowError}
            </p>
          )}
        </div>
        <fieldset>
          <legend>Declared contents</legend>
          <div className="field">
            <label htmlFor="booking-goodsCategory">Goods category</label>
            <select
              id="booking-goodsCategory"
              value={goods.category}
              aria-invalid={Boolean(errors.goodsCategory)}
              aria-describedby={errors.goodsCategory ? 'booking-goodsCategory-error' : undefined}
              onChange={(e) => setGood({ category: e.target.value })}
            >
              {GOODS_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {errors.goodsCategory && (
              <p id="booking-goodsCategory-error" role="alert" className="form-error">
                {errors.goodsCategory}
              </p>
            )}
          </div>
          {goodsField('hsCode', 'HS code')}
          {goodsField('declaredValue', 'Declared value')}
          {goodsField('currency', 'Currency')}
          {goods.category === 'Dangerous goods' && goodsField('unNumber', 'UN number')}
        </fieldset>
        <button type="submit" disabled={submitting}>
          Confirm booking
        </button>
        <Link to="/quotes">Back to Quotes</Link>
      </form>
    </div>
  )
}
