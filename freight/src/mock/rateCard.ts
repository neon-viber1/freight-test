// Synthetic rate card. All figures are fictional, in EUR minor units.
import type { RateCard, RateCardLane } from '../domain/quote'

type Row = [string, string, number, [number, number], [number, number], [number, number]]
// [origin, destination, standard per-kg, economy eta, standard eta, express eta]
const rows: Row[] = [
  ['Rotterdam', 'Hamburg', 120, [4, 6], [2, 4], [1, 2]],
  ['Antwerp', 'Valencia', 210, [6, 9], [4, 6], [2, 3]],
  ['Hamburg', 'Gdansk', 180, [5, 8], [3, 5], [1, 3]],
  ['Le Havre', 'Genoa', 230, [6, 9], [4, 6], [2, 3]],
  ['Rotterdam', 'Piraeus', 340, [9, 13], [6, 9], [3, 5]],
  ['Hamburg', 'Gothenburg', 200, [5, 8], [3, 5], [2, 3]],
]

const lane = ([origin, destination, std, eco, st, ex]: Row): RateCardLane => ({
  origin,
  destination,
  rates: {
    Economy: { perKgMinor: Math.round(std * 0.7), etaMinDays: eco[0], etaMaxDays: eco[1] },
    Standard: { perKgMinor: std, etaMinDays: st[0], etaMaxDays: st[1] },
    Express: { perKgMinor: Math.round(std * 1.8), etaMinDays: ex[0], etaMaxDays: ex[1] },
  },
})

export const rateCard: RateCard = {
  currency: 'EUR',
  lanes: rows.map(lane),
  remoteLocations: ['Piraeus', 'Gothenburg'],
  remoteSurchargeMinor: 2500,
}
