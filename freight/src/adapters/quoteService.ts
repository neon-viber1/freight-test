import type { Quote, QuoteRequest } from './types'

export interface QuoteService {
  getQuotes(request: QuoteRequest): Promise<Quote[]>
}
