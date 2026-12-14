import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSession } from '../../auth'
import { mockShipmentRepository, type MockShipment } from '../../mock'

export type PrintableState =
  | { kind: 'loading' }
  | { kind: 'missing'; id: string }
  | { kind: 'found'; shipment: MockShipment }

/** Resolves the :id shipment with the same scoping as the detail page: shippers see only their own. */
export function usePrintableShipment(): PrintableState {
  const { id = '' } = useParams()
  const { user } = useSession()
  const [state, setState] = useState<PrintableState>({ kind: 'loading' })
  const username = user?.username
  const role = user?.role

  useEffect(() => {
    if (!username) return
    let live = true
    setState({ kind: 'loading' })
    ;(async () => {
      const shipment = await mockShipmentRepository.getById(id)
      if (!live) return
      if (!shipment || (role !== 'Dispatcher' && shipment.ownerUsername !== username)) setState({ kind: 'missing', id })
      else setState({ kind: 'found', shipment })
    })()
    return () => {
      live = false
    }
  }, [id, username, role])

  return state
}
