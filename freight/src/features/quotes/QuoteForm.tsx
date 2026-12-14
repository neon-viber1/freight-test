import type { FormEvent } from 'react'
import { PACKAGE_FIELDS, computeTotals, fieldId } from './quoteFormModel'
import type { FormErrors, PackageRowState, QuoteFormState } from './quoteFormModel'

const FIELD_LABELS = {
  lengthCm: 'Length (cm)',
  widthCm: 'Width (cm)',
  heightCm: 'Height (cm)',
  weightKg: 'Weight (kg)',
} as const

interface FieldProps {
  name: string
  label: string
  error?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => React.ReactNode
}

function Field({ name, label, error, children }: FieldProps) {
  const id = fieldId(name)
  const errId = `${id}-error`
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? errId : undefined })}
      {error && (
        <p id={errId} role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

interface QuoteFormProps {
  form: QuoteFormState
  errors: FormErrors
  locations: readonly string[]
  onChange: (next: QuoteFormState) => void
  onSubmit: () => void
}

export function QuoteForm({ form, errors, locations, onChange, onSubmit }: QuoteFormProps) {
  const totals = computeTotals(form.packages)
  const setRow = (i: number, patch: Partial<PackageRowState>) =>
    onChange({ ...form, packages: form.packages.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) })

  const handle = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  const select = (key: 'origin' | 'destination', label: string) => (
    <Field name={key} label={label} error={errors[key]}>
      {(p) => (
        <select {...p} value={form[key]} onChange={(e) => onChange({ ...form, [key]: e.target.value })}>
          <option value="">Select a location</option>
          {locations.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      )}
    </Field>
  )

  return (
    <form className="quote-form" onSubmit={handle} noValidate aria-label="Quote request">
      <h2>Request a quote</h2>
      {select('origin', 'Origin')}
      {select('destination', 'Destination')}
      <Field name="readyDate" label="Ready date" error={errors.readyDate}>
        {(p) => (
          <input {...p} type="date" value={form.readyDate} onChange={(e) => onChange({ ...form, readyDate: e.target.value })} />
        )}
      </Field>

      {form.packages.map((row, i) => (
        <fieldset key={i} className="package-row">
          <legend>Package {i + 1}</legend>
          {PACKAGE_FIELDS.map((f) => {
            const key = `packages[${i}].${f}`
            return (
              <Field key={f} name={key} label={`${FIELD_LABELS[f]} (package ${i + 1})`} error={errors[key]}>
                {(p) => (
                  <input {...p} type="text" inputMode="decimal" value={row[f]} onChange={(e) => setRow(i, { [f]: e.target.value })} />
                )}
              </Field>
            )
          })}
          <button
            type="button"
            disabled={form.packages.length === 1}
            aria-label={`Remove package ${i + 1}`}
            onClick={() => onChange({ ...form, packages: form.packages.filter((_, idx) => idx !== i) })}
          >
            Remove
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange({ ...form, packages: [...form.packages, { lengthCm: '', widthCm: '', heightCm: '', weightKg: '' }] })
        }
      >
        Add package
      </button>

      <p className="quote-totals" aria-live="polite" data-testid="quote-totals">
        Packages: {totals.packageCount} · Actual weight: {totals.actualWeightKg} kg · Chargeable weight:{' '}
        {totals.chargeableWeightKg} kg
      </p>
      <button type="submit">Get quotes</button>
    </form>
  )
}
