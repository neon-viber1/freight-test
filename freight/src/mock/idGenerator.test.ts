import { createIdGenerator } from './idGenerator'

const take = (g: ReturnType<typeof createIdGenerator>, n: number) => Array.from({ length: n }, () => g.next())

describe('createIdGenerator', () => {
  it('is deterministic for the same seed', () => {
    expect(take(createIdGenerator(1), 5)).toEqual(take(createIdGenerator(1), 5))
  })
  it('differs for different seeds', () => {
    expect(take(createIdGenerator(1), 5)).not.toEqual(take(createIdGenerator(2), 5))
  })
  it('replays the sequence after reset()', () => {
    const g = createIdGenerator(7)
    const first = take(g, 5)
    g.reset()
    expect(take(g, 5)).toEqual(first)
  })
  it('formats ids as prefix plus 8 hex chars', () => {
    for (const id of take(createIdGenerator(3), 20)) expect(id).toMatch(/^shp-[0-9a-f]{8}$/)
  })
})
