import type { Shipment } from './types'

export interface ShipmentRepository {
  list(): Promise<Shipment[]>
  getById(id: string): Promise<Shipment | undefined>
  save(shipment: Shipment): Promise<Shipment>
}
