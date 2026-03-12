import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown, BarChart3, Target, Wifi } from 'lucide-react';
import { useCurrency, Currency } from '@/components/CurrencyProvider';

interface Trade {
  profit: number;
  loss: number;
  input_currency: string | null;
}

interface Stats {
  totalTrades: number;
  totalProfit: number;
  totalLoss: number;
  winRate: number;
}

interface DashboardStatsProps {
  refreshTrigger: number;
  statsRefreshTrigger?: number;
}

const DashboardStats = ({ refreshTrigger, statsRefreshTrigger }: DashboardStatsProps) => {
  const { user } = useAuth();
  const { formatCurrency, convertAmount, currency, isLoadingRates, ratesLastUpdated } = useCurrency();
  const [stats, setStats] = useState<Stats>({
    totalTrades: 0,
    totalProfit: 0,
    totalLoss: 0,
    winRate: 0,
  });

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user, refreshTrigger, statsRefreshTrigger, currency]);

  const fetchStats = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('trades')
      .select('profit, loss, input_currency')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching stats:', error);
      return;
    }

    const trades = (data as unknown as Trade[]) || [];
    const totalTrades = trades.length;

    // Convert each trade's P&L to the display currency before summing
    const totalProfit = trades.reduce((sum, t) => {
      const from = (t.input_currency as Currency) || 'USD';
      return sum + convertAmount(t.profit || 0, from, currency);
    }, 0);

    const totalLoss = trades.reduce((sum, t) => {
      const from = (t.input_currency as Currency) || 'USD';
      return sum + convertAmount(t.loss || 0, from, currency);
    }, 0);

    const winningTrades = trades.filter(t => (t.profit || 0) > (t.loss || 0)).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

    setStats({ totalTrades, totalProfit, totalLoss, winRate });
  };

  const netPnL = stats.totalProfit - stats.totalLoss;

  return (
    <div className="space-y-2">
      {/* Live rate status badge */}
      <div className="flex items-center justify-end gap-1.5">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            isLoadingRates ? 'bg-yellow-400 animate-pulse' : ratesLastUpdated ? 'bg-green-400' : 'bg-gray-400'
          }`}
        />
        <span className="text-[10px] text-muted-foreground">
          {isLoadingRates
            ? 'Updating rates…'
            : ratesLastUpdated
            ? `Rates live · values in ${currency}`
            : `Values in ${currency} (offline rates)`}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span className="text-sm text-muted-foreground">Total Trades</span>
            </div>
            <p className="text-2xl font-bold mt-2">{stats.totalTrades}</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <span className="text-sm text-muted-foreground">Total Profit</span>
            </div>
            <p className="text-2xl font-bold mt-2 text-green-500">
              {formatCurrency(stats.totalProfit)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-500" />
              <span className="text-sm text-muted-foreground">Total Loss</span>
            </div>
            <p className="text-2xl font-bold mt-2 text-red-500">
              {formatCurrency(stats.totalLoss)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <span className="text-sm text-muted-foreground">Win Rate</span>
            </div>
            <p className={`text-2xl font-bold mt-2 ${stats.winRate >= 50 ? 'text-green-500' : 'text-red-500'}`}>
              {stats.winRate.toFixed(1)}%
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardStats;
