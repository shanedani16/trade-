import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useCurrency } from '@/components/CurrencyProvider';

interface TradeDay {
  date: string;
  count: number;
  profit: number;
  loss: number;
}

interface TradeEntry {
  id: string;
  trade_date: string;
  trade_number: number;
  trade_type: string;
  market_type: string;
  risk_ratio: number | null;
  profit: number | null;
  loss: number | null;
  description: string | null;
}

interface TradeCalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  refreshTrigger: number;
}

const TradeCalendar = ({ selectedDate, onDateSelect, refreshTrigger }: TradeCalendarProps) => {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [tradeDays, setTradeDays] = useState<TradeDay[]>([]);
  const [selectedDayTrades, setSelectedDayTrades] = useState<TradeEntry[]>([]);
  const [loadingTrades, setLoadingTrades] = useState(false);
  const [logExpanded, setLogExpanded] = useState(true);

  useEffect(() => {
    if (user) fetchTradeDays();
  }, [user, refreshTrigger]);

  useEffect(() => {
    if (user) fetchDayTrades(selectedDate);
  }, [user, selectedDate, refreshTrigger]);

  const fetchTradeDays = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from('trades')
      .select('trade_date, profit, loss')
      .eq('user_id', user.id);

    if (error) { console.error('Error fetching trade days:', error); return; }

    const aggregated: { [key: string]: TradeDay } = {};
    data?.forEach((trade) => {
      const dateKey = trade.trade_date;
      if (!aggregated[dateKey]) {
        aggregated[dateKey] = { date: dateKey, count: 0, profit: 0, loss: 0 };
      }
      aggregated[dateKey].count++;
      aggregated[dateKey].profit += trade.profit || 0;
      aggregated[dateKey].loss += trade.loss || 0;
    });
    setTradeDays(Object.values(aggregated));
  };

  const fetchDayTrades = async (date: Date) => {
    if (!user) return;
    setLoadingTrades(true);
    const dateStr = format(date, 'yyyy-MM-dd');
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', user.id)
      .eq('trade_date', dateStr)
      .order('trade_number', { ascending: true });
    setLoadingTrades(false);
    if (!error) setSelectedDayTrades(data || []);
  };

  const getTradeDay = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return tradeDays.find(td => td.date === dateStr);
  };

  const profitableDays = tradeDays.filter(td => td.profit > td.loss).map(td => parseISO(td.date));
  const losingDays = tradeDays.filter(td => td.loss > td.profit).map(td => parseISO(td.date));
  const breakevenDays = tradeDays.filter(td => td.profit === td.loss && td.count > 0).map(td => parseISO(td.date));

  const selectedTradeDay = getTradeDay(selectedDate);
  const netPnL = (selectedTradeDay?.profit ?? 0) - (selectedTradeDay?.loss ?? 0);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="flex items-center gap-2 text-foreground">
            <CalendarDays className="h-5 w-5 text-primary" />
            Trade Calendar
          </CardTitle>
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="outline" className="bg-green-500/20 border-green-500/50 text-green-400 text-xs">● Profitable</Badge>
            <Badge variant="outline" className="bg-red-500/20 border-red-500/50 text-red-400 text-xs">● Loss</Badge>
            <Badge variant="outline" className="bg-yellow-400/20 border-yellow-500/50 text-yellow-400 text-xs">● Break-even</Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Large calendar - applying large cell sizes via className overrides */}
        <div className="w-full flex justify-center">
          <style>{`
            .large-calendar .rdp {
              --rdp-cell-size: clamp(40px, 8vw, 72px);
              margin: 0 auto;
              width: 100%;
            }
            .large-calendar .rdp-months { width: 100%; }
            .large-calendar .rdp-month  { width: 100%; }
            .large-calendar .rdp-table  { width: 100%; border-collapse: separate; border-spacing: 4px; }
            .large-calendar .rdp-head_cell {
              font-size: 0.85rem;
              font-weight: 600;
              color: hsl(var(--muted-foreground));
              text-align: center;
              padding-bottom: 6px;
              width: var(--rdp-cell-size);
            }
            .large-calendar .rdp-cell { padding: 0; width: var(--rdp-cell-size); height: var(--rdp-cell-size); }
            .large-calendar .rdp-day {
              width: 100%;
              height: 100%;
              border-radius: 10px;
              font-size: 0.9rem;
              font-weight: 500;
              transition: background 0.15s, transform 0.1s;
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
            }
            .large-calendar .rdp-day:hover:not(.rdp-day_selected):not(.rdp-day_outside) {
              background: hsl(var(--primary) / 0.15) !important;
              transform: scale(1.06);
            }
            .large-calendar .rdp-day_selected {
              background: hsl(var(--primary)) !important;
              color: white !important;
              box-shadow: 0 2px 12px hsl(var(--primary) / 0.4);
              font-weight: 700;
            }
            .large-calendar .rdp-day_today:not(.rdp-day_selected) {
              border: 2px solid hsl(var(--primary));
              color: hsl(var(--primary));
              font-weight: 700;
            }
            .large-calendar .rdp-day_outside { opacity: 0.3; }
            .large-calendar .rdp-caption_label { font-size: 1.1rem; font-weight: 700; }
            .large-calendar .rdp-nav_button { width: 32px; height: 32px; }
            /* Modifier colours */
            .large-calendar .rdp-day_profitable:not(.rdp-day_selected) { background: hsl(142 71% 45% / 0.18); }
            .large-calendar .rdp-day_losing:not(.rdp-day_selected)     { background: hsl(0 84% 60% / 0.18); }
            .large-calendar .rdp-day_breakeven:not(.rdp-day_selected)  { background: hsl(48 96% 53% / 0.15); }
          `}</style>

          <div className="large-calendar w-full">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && onDateSelect(date)}
              showOutsideDays
              modifiers={{ profitable: profitableDays, losing: losingDays, breakeven: breakevenDays }}
              modifiersClassNames={{
                profitable: 'rdp-day_profitable',
                losing: 'rdp-day_losing',
                breakeven: 'rdp-day_breakeven',
              }}
            />
          </div>
        </div>

        {/* Inline Trade Log Panel */}
        {selectedTradeDay ? (
          <div className="rounded-xl border border-white/10 bg-black/30 overflow-hidden">
            {/* Collapsible header */}
            <button
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
              onClick={() => setLogExpanded(prev => !prev)}
            >
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-foreground">
                  {format(selectedDate, 'MMMM d, yyyy')}
                </span>
                <Badge variant="outline" className="text-xs border-white/20">
                  {selectedTradeDay.count} trade{selectedTradeDay.count !== 1 ? 's' : ''}
                </Badge>
                <span className={`text-sm font-bold ${netPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  Net: {netPnL >= 0 ? '+' : ''}{formatCurrency(Math.abs(netPnL))}
                </span>
              </div>
              {logExpanded
                ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
            </button>

            {logExpanded && (
              <div className="border-t border-white/10">
                {/* Day summary */}
                <div className="grid grid-cols-3 gap-3 px-4 py-3 bg-black/20">
                  <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-2 text-center">
                    <p className="text-xs text-muted-foreground">Profit</p>
                    <p className="text-sm font-bold text-green-400">+{formatCurrency(selectedTradeDay.profit)}</p>
                  </div>
                  <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-2 text-center">
                    <p className="text-xs text-muted-foreground">Loss</p>
                    <p className="text-sm font-bold text-red-400">-{formatCurrency(selectedTradeDay.loss)}</p>
                  </div>
                  <div className={`rounded-lg border p-2 text-center ${netPnL >= 0 ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                    <p className="text-xs text-muted-foreground">Net P&L</p>
                    <p className={`text-sm font-bold ${netPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {netPnL >= 0 ? '+' : ''}{formatCurrency(Math.abs(netPnL))}
                    </p>
                  </div>
                </div>

                {/* Trade rows */}
                {loadingTrades ? (
                  <div className="py-4 text-center text-sm text-muted-foreground">Loading trades…</div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {selectedDayTrades.map((trade) => {
                      const tradeNet = (trade.profit || 0) - (trade.loss || 0);
                      return (
                        <div key={trade.id} className="px-4 py-3 hover:bg-white/5 transition-colors space-y-2">
                          {/* Row 1: metadata + P&L */}
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Trade # */}
                            <span className="w-6 h-6 flex items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold shrink-0">
                              {trade.trade_number}
                            </span>

                            {/* Type */}
                            <Badge
                              variant={trade.trade_type === 'long' ? 'default' : 'destructive'}
                              className="flex items-center gap-1 shrink-0 text-xs"
                            >
                              {trade.trade_type === 'long'
                                ? <TrendingUp className="h-3 w-3" />
                                : <TrendingDown className="h-3 w-3" />}
                              {trade.trade_type?.toUpperCase()}
                            </Badge>

                            {/* Market */}
                            <span className="text-xs font-medium text-muted-foreground capitalize bg-white/5 px-2 py-0.5 rounded-full shrink-0">
                              {trade.market_type}
                            </span>

                            {/* Risk */}
                            {trade.risk_ratio != null && (
                              <span className="text-xs font-medium text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full shrink-0">
                                R:{trade.risk_ratio}
                              </span>
                            )}

                            {/* P&L chips pushed right */}
                            <div className="flex gap-2 ml-auto shrink-0 flex-wrap justify-end">
                              {trade.profit ? (
                                <span className="text-xs font-semibold text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">
                                  +{formatCurrency(trade.profit)}
                                </span>
                              ) : null}
                              {trade.loss ? (
                                <span className="text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                                  -{formatCurrency(trade.loss)}
                                </span>
                              ) : null}
                              {!trade.profit && !trade.loss ? (
                                <Minus className="h-4 w-4 text-muted-foreground" />
                              ) : null}
                              {/* Net */}
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${tradeNet >= 0 ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'}`}>
                                Net: {tradeNet >= 0 ? '+' : ''}{formatCurrency(Math.abs(tradeNet))}
                              </span>
                            </div>
                          </div>

                          {/* Row 2: full description */}
                          {trade.description && (
                            <p className="text-xs text-muted-foreground leading-relaxed pl-8 pr-2">
                              {trade.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-center text-sm text-muted-foreground">
            {format(selectedDate, 'MMMM d, yyyy')} — no trades logged for this day
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TradeCalendar;
