import { createContext, useContext, useEffect, useState, useCallback } from "react"

export type Currency = "USD" | "INR" | "JPY"

// Exchange rates are always relative to USD (1 USD = X currency)
export interface ExchangeRates {
  USD: number   // always 1
  INR: number
  JPY: number
}

interface CurrencyProviderState {
  currency: Currency
  setCurrency: (currency: Currency) => void
  formatCurrency: (value: number, fromCurrency?: Currency) => string
  convertAmount: (value: number, from: Currency, to: Currency) => number
  exchangeRates: ExchangeRates
  previousRates: ExchangeRates | null
  ratesLastUpdated: Date | null
  isLoadingRates: boolean
  refreshRates: () => void
}

const DEFAULT_RATES: ExchangeRates = { USD: 1, INR: 83.5, JPY: 149.5 }

const initialState: CurrencyProviderState = {
  currency: "USD",
  setCurrency: () => null,
  formatCurrency: (value: number) => `$${value.toFixed(2)}`,
  convertAmount: (value) => value,
  exchangeRates: DEFAULT_RATES,
  previousRates: null,
  ratesLastUpdated: null,
  isLoadingRates: false,
  refreshRates: () => null,
}

const CurrencyContext = createContext<CurrencyProviderState>(initialState)

export function CurrencyProvider({
  children,
  defaultCurrency = "USD",
  storageKey = "tradelog-currency",
}: {
  children: React.ReactNode
  defaultCurrency?: Currency
  storageKey?: string
}) {
  const [currency, setCurrencyState] = useState<Currency>(
    () => (localStorage.getItem(storageKey) as Currency) || defaultCurrency
  )
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>(DEFAULT_RATES)
  const [previousRates, setPreviousRates] = useState<ExchangeRates | null>(null)
  const [ratesLastUpdated, setRatesLastUpdated] = useState<Date | null>(null)
  const [isLoadingRates, setIsLoadingRates] = useState(false)

  const setCurrency = (newCurrency: Currency) => {
    localStorage.setItem(storageKey, newCurrency)
    setCurrencyState(newCurrency)
  }

  const fetchRates = useCallback(async () => {
    setIsLoadingRates(true)
    try {
      const res = await fetch("https://api.frankfurter.app/latest?from=USD&to=INR,JPY")
      if (!res.ok) throw new Error("Rate fetch failed")
      const data = await res.json()
      const newRates: ExchangeRates = {
        USD: 1,
        INR: data.rates.INR ?? DEFAULT_RATES.INR,
        JPY: data.rates.JPY ?? DEFAULT_RATES.JPY,
      }
      setPreviousRates(prev => prev ?? newRates)
      setExchangeRates(prev => {
        setPreviousRates(prev)
        return newRates
      })
      setRatesLastUpdated(new Date())
    } catch (err) {
      console.warn("Could not fetch exchange rates, using defaults:", err)
      // Keep existing rates on error
    } finally {
      setIsLoadingRates(false)
    }
  }, [])

  // Fetch on mount, then every 15 minutes
  useEffect(() => {
    fetchRates()
    const interval = setInterval(fetchRates, 15 * 60 * 1000)
    return () => clearInterval(interval)
  }, [fetchRates])

  /** Convert a value from one currency to another using live rates */
  const convertAmount = useCallback(
    (value: number, from: Currency, to: Currency): number => {
      if (from === to) return value
      // Convert to USD first, then to target
      const inUSD = value / exchangeRates[from]
      return inUSD * exchangeRates[to]
    },
    [exchangeRates]
  )

  /**
   * Format a currency value.
   * @param value  - The numeric value
   * @param fromCurrency - Optional: the currency the value is already in.
   *                       If provided AND differs from display currency, auto-converts.
   */
  const formatCurrency = useCallback(
    (value: number, fromCurrency?: Currency): string => {
      const displayValue =
        fromCurrency && fromCurrency !== currency
          ? convertAmount(value, fromCurrency, currency)
          : value

      switch (currency) {
        case "INR":
          return `₹${displayValue.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        case "JPY":
          return `¥${Math.round(displayValue).toLocaleString("ja-JP")}`
        case "USD":
        default:
          return `$${displayValue.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
      }
    },
    [currency, convertAmount]
  )

  const value = {
    currency,
    setCurrency,
    formatCurrency,
    convertAmount,
    exchangeRates,
    previousRates,
    ratesLastUpdated,
    isLoadingRates,
    refreshRates: fetchRates,
  }

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  )
}

export const useCurrency = () => {
  const context = useContext(CurrencyContext)
  if (context === undefined)
    throw new Error("useCurrency must be used within a CurrencyProvider")
  return context
}
