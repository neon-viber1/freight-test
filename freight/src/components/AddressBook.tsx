import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useSession } from '../auth'
import { ADDRESS_KINDS, mockAddressBookRepository, type AddressInput, type AddressKind, type SavedAddress } from '../mock'

interface Props {
  onSelect?: (address: SavedAddress) => void
}

interface FormState {
  label: string
  kind: AddressKind
  name: string
  street: string
  city: string
  postalCode: string
  country: string
}

const EMPTY: FormState = { label: '', kind: 'consignee', name: '', street: '', city: '', postalCode: '', country: '' }

const FIELDS: { key: keyof FormState; text: string; error: string }[] = [
  { key: 'label', text: 'Label', error: 'label' },
  { key: 'name', text: 'Name', error: 'name' },
  { key: 'street', text: 'Street', error: 'address.street' },
  { key: 'city', text: 'City', error: 'address.city' },
  { key: 'postalCode', text: 'Postal code', error: 'address.postalCode' },
  { key: 'country', text: 'Country', error: 'address.country' },
]

function toInput(f: FormState): AddressInput {
  return {
    label: f.label,
    kind: f.kind,
    name: f.name,
    address: { street: f.street, city: f.city, postalCode: f.postalCode, country: f.country },
  }
}

export function AddressBook({ onSelect }: Props) {
  const { user } = useSession()
  const owner = user?.username
  const [items, setItems] = useState<SavedAddress[]>([])
  const [form, setForm] = useState<FormState | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  const refresh = useCallback(async () => {
    setItems(owner ? await mockAddressBookRepository.list(owner) : [])
  }, [owner])

  useEffect(() => {
    // Reload (and drop any open form) whenever the signed-in user changes.
    setForm(null)
    setEditingId(null)
    setDeletingId(null)
    setSelected(null)
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!focusKey) return
    document.getElementById(`address-${focusKey}`)?.focus()
    setFocusKey(null)
  }, [focusKey])

  useEffect(() => {
    if (deletingId) confirmRef.current?.focus()
  }, [deletingId])

  if (!owner) return null

  const closeForm = () => {
    setForm(null)
    setEditingId(null)
    setErrors({})
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    const input = toInput(form)
    const result = editingId
      ? await mockAddressBookRepository.update(owner, editingId, input)
      : await mockAddressBookRepository.create(owner, input)
    if (!result) {
      setErrors({ form: 'This address no longer exists' })
      return
    }
    if (!result.ok) {
      setErrors(Object.fromEntries(result.errors.map((err) => [err.field, err.message])))
      const first = FIELDS.find((f) => result.errors.some((err) => err.field === f.error))
      if (first) setFocusKey(first.key)
      return
    }
    closeForm()
    await refresh()
  }

  const confirmDelete = async () => {
    if (!deletingId) return
    await mockAddressBookRepository.delete(owner, deletingId)
    setDeletingId(null)
    await refresh()
  }

  const toDelete = items.find((a) => a.id === deletingId)

  return (
    <section className="address-book">
      <h1>Address book</h1>
      {!form && (
        <button
          type="button"
          onClick={() => {
            setErrors({})
            setForm(EMPTY)
          }}
        >
          Add address
        </button>
      )}

      {form && (
        <form className="address-form" onSubmit={submit} noValidate aria-label={editingId ? 'Edit address' : 'New address'}>
          <label>
            Type
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as AddressKind })}>
              {ADDRESS_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {FIELDS.map((f) => (
            <label key={f.key}>
              {f.text}
              <input
                value={form[f.key]}
                id={`address-${f.key}`}
                aria-invalid={errors[f.error] ? true : undefined}
                aria-describedby={errors[f.error] ? `address-${f.key}-error` : undefined}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
              {errors[f.error] && (
                <span id={`address-${f.key}-error`} role="alert" className="form-error">
                  {f.text}: {errors[f.error]}
                </span>
              )}
            </label>
          ))}
          {errors.form && (
            <span role="alert" className="form-error">
              {errors.form}
            </span>
          )}
          <div className="address-actions">
            <button type="submit">Save</button>
            <button type="button" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p>No saved addresses yet.</p>
      ) : (
        <ul className="address-list">
          {items.map((a) => (
            <li key={a.id}>
              <strong>{a.label}</strong> <span className="address-kind">({a.kind})</span>
              <div>{a.name}</div>
              <div>
                {a.address.street}, {a.address.postalCode} {a.address.city}, {a.address.country}
              </div>
              <div className="address-actions">
                <button type="button" onClick={() => {
                    onSelect?.(a)
                    setSelected(a.label)
                  }}>
                  Use
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrors({})
                    setEditingId(a.id)
                    setForm({
                      label: a.label,
                      kind: a.kind,
                      name: a.name,
                      street: a.address.street,
                      city: a.address.city,
                      postalCode: a.address.postalCode,
                      country: a.address.country,
                    })
                  }}
                >
                  Edit
                </button>
                <button type="button" onClick={() => setDeletingId(a.id)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selected && <p>Selected for quote/booking: {selected}</p>}

      {toDelete && (
        <div role="dialog" aria-modal="true" aria-label="Confirm delete" className="address-confirm">
          <p>Delete “{toDelete.label}”? This cannot be undone.</p>
          <button type="button" ref={confirmRef} onClick={confirmDelete}>
            Confirm delete
          </button>
          <button type="button" onClick={() => setDeletingId(null)}>
            Cancel
          </button>
        </div>
      )}
    </section>
  )
}
