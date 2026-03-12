import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { format, startOfWeek, startOfMonth, startOfYear, subDays, subWeeks, subMonths, subYears, parseISO, isWithinInterval } from 'date-fns';
import { useCurrency } from '@/components/CurrencyProvider';
import { RefreshCw } from 'lucide-react';

interface Trade {
  id: string;
  trade_date: string;
  profit: number | null;
  loss: number | null;
}

interface ChartData {
  period: string;
  profit: number;
  loss: number;
  net: number;
}

type TimePeriod = 'days' | 'weeks' | 'months' | 'years';

interface PnLChartProps {
  refreshTrigger: number;
}

const chartConfig = {
  profit: {
    label: 'Profit',
    color: 'hsl(142 71% 45%)',
  },
  loss: {
    label: 'Loss',
    color: 'hsl(0 84% 60%)',
  },
  net: {
    label: 'Net P&L',
    color: 'hsl(142 71% 45%)',
  },
};

const PnLChart = ({ refreshTrigger }: PnLChartProps) => {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('days');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartRefreshTrigger, setChartRefreshTrigger] = useState(0);

  useEffect(() => {
    if (user) {
      fetchTrades();
    }
  }, [user, refreshTrigger, chartRefreshTrigger]);

  const fetchTrades = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('trades')
      .select('id, trade_date, profit, loss')
      .eq('user_id', user.id)
      .order('trade_date', { ascending: true });

    if (error) {
      console.error('Error fetching trades:', error);
      return;
    }

    setTrades(data || []);
  };

  const handleChartRefresh = async () => {
    setIsRefreshing(true);
    setChartRefreshTrigger(prev => prev + 1);
    // Small delay so the spin animation is visible
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const chartData = useMemo(() => {
    if (!trades.length) return [];

    const now = new Date();
    let dateRanges: { start: Date; end: Date; label: string }[] = [];

    switch (timePeriod) {
      case 'days':
        // Last 14 days
        for (let i = 13; i >= 0; i--) {
          const date = subDays(now, i);
          dateRanges.push({
            start: new Date(date.setHours(0, 0, 0, 0)),
            end: new Date(date.setHours(23, 59, 59, 999)),
            label: format(date, 'MMM dd'),
          });
        }
        break;
      case 'weeks':
        // Last 12 weeks
        for (let i = 11; i >= 0; i--) {
          const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 6);
          weekEnd.setHours(23, 59, 59, 999);
          dateRanges.push({
            start: weekStart,
            end: weekEnd,
            label: format(weekStart, 'MMM dd'),
          });
        }
        break;
      case 'months':
        // Last 12 months
        for (let i = 11; i >= 0; i--) {
          const monthStart = startOfMonth(subMonths(now, i));
          const monthEnd = new Date(monthStart);
          monthEnd.setMonth(monthEnd.getMonth() + 1);
          monthEnd.setDate(0);
          monthEnd.setHours(23, 59, 59, 999);
          dateRanges.push({
            start: monthStart,
            end: monthEnd,
            label: format(monthStart, 'MMM yy'),
          });
        }
        break;
      case 'years':
        // Last 5 years
        for (let i = 4; i >= 0; i--) {
          const yearStart = startOfYear(subYears(now, i));
          const yearEnd = new Date(yearStart);
          yearEnd.setFullYear(yearEnd.getFullYear() + 1);
          yearEnd.setDate(0);
          yearEnd.setHours(23, 59, 59, 999);
          dateRanges.push({
            start: yearStart,
            end: yearEnd,
            label: format(yearStart, 'yyyy'),
          });
        }
        break;
    }

    return dateRanges.map(({ start, end, label }) => {
      const periodTrades = trades.filter((trade) => {
        const tradeDate = parseISO(trade.trade_date);
        return isWithinInterval(tradeDate, { start, end });
      });

      const profit = periodTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
      const loss = periodTrades.reduce((sum, t) => sum + (t.loss || 0), 0);

      return {
        period: label,
        profit,
        loss,
        net: profit - loss,
      };
    });
  }, [trades, timePeriod]);

  const hasData = chartData.some((d) => d.profit > 0 || d.loss > 0);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold">Profit & Loss Analysis</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleChartRefresh}
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              title="Refresh chart"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <Tabs value={timePeriod} onValueChange={(v) => setTimePeriod(v as TimePeriod)}>
            <TabsList className="bg-secondary">
              <TabsTrigger value="days" className="text-xs">Days</TabsTrigger>
              <TabsTrigger value="weeks" className="text-xs">Weeks</TabsTrigger>
              <TabsTrigger value="months" className="text-xs">Months</TabsTrigger>
              <TabsTrigger value="years" className="text-xs">Years</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            No trade data available for the selected period
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[300px] w-full">
            <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="period"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickLine={{ stroke: 'hsl(var(--border))' }}
              />
              <YAxis
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickLine={{ stroke: 'hsl(var(--border))' }}
                tickFormatter={(value) => formatCurrency(value)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => (
                      <span className={name === 'profit' ? 'text-green-500' : name === 'loss' ? 'text-red-500' : ''}>
                        {formatCurrency(Number(value))}
                      </span>
                    )}
                  />
                }
              />
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
              <Bar dataKey="net" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.net >= 0 ? 'hsl(142 71% 45%)' : 'hsl(0 84% 60%)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-green-500" />
            <span className="text-sm text-muted-foreground">Profit</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm bg-red-500" />
            <span className="text-sm text-muted-foreground">Loss</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PnLChart;
