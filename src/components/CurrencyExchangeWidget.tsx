import { useCurrency, Currency } from "@/components/CurrencyProvider";
import { RefreshCw, TrendingUp, TrendingDown, Minus, Wifi, WifiOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

const CURRENCY_PAIRS: { from: Currency; to: Currency; label: string }[] = [
  { from: "USD", to: "INR", label: "USD / INR" },
  { from: "USD", to: "JPY", label: "USD / JPY" },
  { from: "INR", to: "JPY", label: "INR / JPY" },
];

const SYMBOLS: Record<Currency, string> = { USD: "$", INR: "₹", JPY: "¥" };

const CurrencyExchangeWidget = () => {
  const {
    exchangeRates,
    previousRates,
    ratesLastUpdated,
    isLoadingRates,
    refreshRates,
    convertAmount,
  } = useCurrency();

  return (
    <div className="glass-card p-4 md:p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/20">
            <svg
              className="h-4 w-4 text-primary"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
              <path d="M15 9H9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2z" />
              <path d="M9 13h6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Live Exchange Rates</h3>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              {isLoadingRates ? (
                <>
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-yellow-400 animate-pulse" />
                  Refreshing…
                </>
              ) : ratesLastUpdated ? (
                <>
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
                  Updated {formatDistanceToNow(ratesLastUpdated, { addSuffix: true })}
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-muted-foreground" />
                  Offline (using defaults)
                </>
              )}
            </p>
          </div>
        </div>
        <button
          onClick={refreshRates}
          disabled={isLoadingRates}
          className="p-2 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          title="Refresh rates"
        >
          <RefreshCw className={`h-4 w-4 ${isLoadingRates ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Rate cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {CURRENCY_PAIRS.map(({ from, to, label }) => {
          const rate = convertAmount(1, from, to);
          const prevRate = previousRates
            ? (1 / previousRates[from]) * previousRates[to]
            : null;
          const delta = prevRate != null ? rate - prevRate : 0;
          const deltaPercent = prevRate != null && prevRate !== 0
            ? ((delta / prevRate) * 100).toFixed(2)
            : null;

          const isUp = delta > 0.0001;
          const isDown = delta < -0.0001;

          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-xl bg-white/5 border border-white/8 p-3.5 hover:bg-white/8 transition-colors"
            >
              {/* Background glow */}
              <div
                className={`absolute inset-0 opacity-5 rounded-xl ${
                  isUp ? "bg-green-400" : isDown ? "bg-red-400" : "bg-primary"
                }`}
              />

              <div className="relative">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5 font-medium">
                  {label}
                </p>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">
                      1 {SYMBOLS[from]} =
                    </p>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={rate.toFixed(4)}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className={`text-xl font-bold tabular-nums ${
                          isUp
                            ? "text-green-400"
                            : isDown
                            ? "text-red-400"
                            : "text-foreground"
                        }`}
                      >
                        {to === "JPY"
                          ? Math.round(rate).toLocaleString()
                          : rate.toFixed(2)}{" "}
                        <span className="text-sm font-semibold opacity-80">
                          {SYMBOLS[to]}
                        </span>
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  {/* Delta indicator */}
                  {deltaPercent !== null && Math.abs(parseFloat(deltaPercent)) > 0.001 && (
                    <div
                      className={`flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                        isUp
                          ? "bg-green-500/15 text-green-400"
                          : isDown
                          ? "bg-red-500/15 text-red-400"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {isUp ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : isDown ? (
                        <TrendingDown className="h-3 w-3" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                      {isUp ? "+" : ""}
                      {deltaPercent}%
                    </div>
                  )}
                </div>

                {/* Full rate label */}
                <p className="text-[10px] text-muted-foreground/60 mt-1.5">
                  {from} → {to}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Disclaimer */}
      <p className="text-[10px] text-muted-foreground/50 mt-3 text-center">
        Rates via{" "}
        <a
          href="https://www.frankfurter.app"
          target="_blank"
          rel="noreferrer"
          className="hover:text-muted-foreground underline underline-offset-2"
        >
          Frankfurter
        </a>{" "}
        · refreshes every 15 min
      </p>
    </div>
  );
};

export default CurrencyExchangeWidget;
