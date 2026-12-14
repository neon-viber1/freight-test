import { validateParty, type FieldError } from '../domain'
import { DEFAULT_SEED } from './shipmentRepository'
import { createIdGenerator } from './idGenerator'
import { ADDRESS_KINDS, type AddressKind, type SavedAddress } from './types'

export type AddressInput = Omit<SavedAddress, 'id' | 'ownerId'>
export type AddressPatch = Partial<AddressInput>

export type AddressResult = { ok: true; value: SavedAddress } | { ok: false; errors: FieldError[] }

export interface MockAddressBookRepository {
  list(ownerId: string): Promise<SavedAddress[]>
  getById(ownerId: string, id: string): Promise<SavedAddress | undefined>
  create(ownerId: string, input: AddressInput): Promise<AddressResult>
  /** Resolves to undefined when the id does not exist for this owner. */
  update(ownerId: string, id: string, patch: AddressPatch): Promise<AddressResult | undefined>
  delete(ownerId: string, id: string): Promise<boolean>
  resetDemoData(): void
}

const seedAddresses: readonly Omit<SavedAddress, 'id'>[] = [
  {
    ownerId: 'shipper@demo.test',
    kind: 'pickup',
    label: 'Rotterdam depot',
    name: 'Rotterdam Depot BV',
    address: { street: '1 Quay Rd', city: 'Rotterdam', postalCode: '3011 AB', country: 'NL' },
  },
  {
    ownerId: 'shipper@demo.test',
    kind: 'consignee',
    label: 'Hamburg warehouse',
    name: 'Hamburg Warehouse GmbH',
    address: { street: '22 Hafen Str', city: 'Hamburg', postalCode: '20457', country: 'DE' },
  },
  {
    ownerId: 'dispatcher@demo.test',
    kind: 'pickup',
    label: 'Antwerp yard',
    name: 'Antwerp Yard NV',
    address: { street: '9 Dock Ln', city: 'Antwerp', postalCode: '2000', country: 'BE' },
  },
]

/** Domain validation plus the address-book-only rules (label and kind). */
export function validateSavedAddress(input: Partial<AddressInput>): FieldError[] {
  const errors: FieldError[] = []
  if (typeof input.label !== 'string' || input.label.trim() === '') errors.push({ field: 'label', message: 'label is required' })
  if (!ADDRESS_KINDS.includes(input.kind as AddressKind)) errors.push({ field: 'kind', message: 'kind is invalid' })
  errors.push(...validateParty({ name: input.name, address: input.address }).errors)
  return errors
}

export function createMockAddressBookRepository(options: { seed?: number } = {}): MockAddressBookRepository {
  const ids = createIdGenerator(options.seed ?? DEFAULT_SEED, 'adr')
  const store = new Map<string, SavedAddress>()
  const copy = (a: SavedAddress): SavedAddress => structuredClone(a)
  const nextId = (): string => {
    let id = ids.next()
    while (store.has(id)) id = ids.next()
    return id
  }
  const reset = () => {
    store.clear()
    ids.reset()
    for (const s of seedAddresses) {
      const id = nextId()
      store.set(id, { ...structuredClone(s), id })
    }
  }
  const owned = (ownerId: string, id: string): SavedAddress | undefined => {
    const a = store.get(id)
    return a && a.ownerId === ownerId ? a : undefined
  }
  reset()

  return {
    async list(ownerId) {
      return [...store.values()].filter((a) => a.ownerId === ownerId).map(copy)
    },
    async getById(ownerId, id) {
      const a = owned(ownerId, id)
      return a && copy(a)
    },
    async create(ownerId, input) {
      const errors = validateSavedAddress(input)
      if (errors.length > 0) return { ok: false, errors }
      const id = nextId()
      const created: SavedAddress = { ...structuredClone(input), id, ownerId }
      store.set(id, created)
      return { ok: true, value: copy(created) }
    },
    async update(ownerId, id, patch) {
      const existing = owned(ownerId, id)
      if (!existing) return undefined
      const merged: SavedAddress = {
        ...existing,
        ...(structuredClone(patch) as AddressPatch),
        id: existing.id,
        ownerId: existing.ownerId,
      }
      const errors = validateSavedAddress(merged)
      if (errors.length > 0) return { ok: false, errors }
      store.set(id, merged)
      return { ok: true, value: copy(merged) }
    },
    async delete(ownerId, id) {
      return owned(ownerId, id) ? store.delete(id) : false
    },
    resetDemoData: reset,
  }
}
