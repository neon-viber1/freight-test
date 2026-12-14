import { useEffect, useId, useState } from 'react'
import { useSession } from '../auth'
import { mockAddressBookRepository, type AddressKind, type SavedAddress } from '../mock'

interface Props {
  kind?: AddressKind
  label?: string
  onSelect: (address: SavedAddress | undefined) => void
}

/** Lists the signed-in user's saved addresses for use in a quote or booking. */
export function AddressPicker({ kind, label = 'Saved address', onSelect }: Props) {
  const { user } = useSession()
  const id = useId()
  const [items, setItems] = useState<SavedAddress[]>([])
  const owner = user?.username

  useEffect(() => {
    let live = true
    if (!owner) return
    void mockAddressBookRepository.list(owner).then((all) => {
      if (live) setItems(kind ? all.filter((a) => a.kind === kind) : all)
    })
    return () => {
      live = false
    }
  }, [owner, kind])

  if (!owner) return null
  return (
    <label htmlFor={id} className="address-picker">
      {label}
      <select id={id} defaultValue="" onChange={(e) => onSelect(items.find((a) => a.id === e.target.value))}>
        <option value="">Select an address</option>
        {items.map((a) => (
          <option key={a.id} value={a.id}>
            {a.label}
          </option>
        ))}
      </select>
    </label>
  )
}
