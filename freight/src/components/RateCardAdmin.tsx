import { useState } from 'react'
import type { FormEvent } from 'react'
import { validateFuelPercent, validateRateInput } from '../domain'
import { rateCardStore } from '../mock/rateCardStore'
import type { ServiceLevel } from '../mock/types'

const LEVELS: readonly ServiceLevel[] = ['Economy', 'Standard', 'Express']

type Values = Record<string, string>

const rateKey = (lane: number, level: ServiceLevel) => `${lane}:${level}`

function load(): Values {
  const card = rateCardStore.get()
  const v: Values = { fuel: String(card.fuelSurchargePercent ?? 12) }
  card.lanes.forEach((lane, i) => {
    for (const level of LEVELS) v[rateKey(i, level)] = (lane.rates[level].perKgMinor / 100).toFixed(2)
  })
  return v
}

export function RateCardAdmin() {
  const [values, setValues] = useState<Values>(load)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const card = rateCardStore.get()

  const set = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setStatus('')
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    const rates: { lane: number; level: ServiceLevel; minor: number }[] = []
    let fuel = 0
    card.lanes.forEach((_, i) => {
      for (const level of LEVELS) {
        const r = validateRateInput(values[rateKey(i, level)] ?? '')
        if (r.valid) rates.push({ lane: i, level, minor: r.value! })
        else next[rateKey(i, level)] = r.error!
      }
    })
    const f = validateFuelPercent(values.fuel ?? '')
    if (f.valid) fuel = f.value!
    else next.fuel = f.error!
    setErrors(next)
    if (Object.keys(next).length > 0) {
      setStatus('')
      return
    }
    for (const r of rates) rateCardStore.setLaneRate(r.lane, r.level, r.minor)
    rateCardStore.setFuelPercent(fuel)
    setValues(load())
    setStatus('Rate card saved')
  }

  const reset = () => {
    rateCardStore.reset()
    setValues(load())
    setErrors({})
    setStatus('Rate card reset to seed values')
  }

  const field = (key: string, label: string) => {
    const id = `rate-${key.replace(':', '-')}`
    return (
      <>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={values[key] ?? ''}
          aria-invalid={errors[key] ? true : undefined}
          aria-describedby={errors[key] ? `${id}-error` : undefined}
          onChange={(e) => set(key, e.target.value)}
        />
        {errors[key] && (
          <p role="alert" id={`${id}-error`} className="form-error">
            {label} {errors[key]}
          </p>
        )}
      </>
    )
  }

  return (
    <section>
      <h1>Rate card</h1>
      <form onSubmit={save} noValidate>
        <table className="rate-table">
          <thead>
            <tr>
              <th scope="col">Lane</th>
              {LEVELS.map((l) => (
                <th key={l} scope="col">
                  {l} (EUR/kg)
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {card.lanes.map((lane, i) => (
              <tr key={`${lane.origin}-${lane.destination}`}>
                <th scope="row">
                  {lane.origin} – {lane.destination}
                </th>
                {LEVELS.map((level) => (
                  <td key={level}>{field(rateKey(i, level), `${lane.origin} – ${lane.destination} ${level} rate (EUR/kg)`)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="rate-fuel">
          <label htmlFor="rate-fuel">Fuel surcharge (%)</label>
          {field('fuel', 'Fuel surcharge (%)')}
        </div>
        <div className="rate-actions">
          <button type="submit">Save</button>
          <button type="button" onClick={reset}>
            Reset to seed
          </button>
        </div>
      </form>
      {status && <p role="status">{status}</p>}
    </section>
  )
}
