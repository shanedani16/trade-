import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown, Target, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { useCurrency, Currency } from '@/components/CurrencyProvider';

interface DailyComparisonProps {
  selectedDate: Date;
  refreshTrigger: number;
}

interface Trade {
  profit: number | null;
  loss: number | null;
  trade_date: string;
  input_currency: string | null;
}

interface Goal {
  profit_target: number;
  max_loss_limit: number;
  trades_per_day: number;
}

type TimeFrame = 'daily' | 'weekly' | 'monthly' | 'yearly';

const getDateRange = (date: Date, timeFrame: TimeFrame) => {
  switch (timeFrame) {
    case 'daily':
      return { start: format(date, 'yyyy-MM-dd'), end: format(date, 'yyyy-MM-dd') };
    case 'weekly':
      return { start: format(startOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd'), end: format(endOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd') };
    case 'monthly':
      return { start: format(startOfMonth(date), 'yyyy-MM-dd'), end: format(endOfMonth(date), 'yyyy-MM-dd') };
    case 'yearly':
      return { start: format(startOfYear(date), 'yyyy-MM-dd'), end: format(endOfYear(date), 'yyyy-MM-dd') };
  }
};

const getStatus = (current: number, target: number, isLoss = false) => {
  if (target <= 0) return { status: 'no-goal', label: 'No goal set', color: 'secondary' as const };
  const percentage = (current / target) * 100;
  if (isLoss) {
    if (percentage >= 100) return { status: 'danger', label: 'Limit exceeded!', color: 'destructive' as const };
    if (percentage >= 80) return { status: 'warning', label: 'Near limit', color: 'warning' as const };
    return { status: 'safe', label: 'Within limit', color: 'success' as const };
  } else {
    if (percentage >= 100) return { status: 'achieved', label: 'Goal achieved!', color: 'success' as const };
    if (percentage >= 50) return { status: 'on-track', label: 'On track', color: 'warning' as const };
    return { status: 'behind', label: 'Behind target', color: 'secondary' as const };
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'achieved':
    case 'safe':
      return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    case 'danger':
      return <XCircle className="h-4 w-4 text-red-500" />;
    case 'warning':
    case 'on-track':
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    default:
      return <Target className="h-4 w-4 text-muted-foreground" />;
  }
};

const getBadgeVariant = (color: 'success' | 'warning' | 'destructive' | 'secondary') => {
  switch (color) {
    case 'success': return 'default';
    case 'warning': return 'secondary';
    case 'destructive': return 'destructive';
    default: return 'outline';
  }
};

const getProgressValue = (current: number, target: number) => {
  if (target <= 0) return 0;
  return Math.min((current / target) * 100, 100);
};

interface ComparisonPanelProps {
  trades: Trade[];
  goal: Goal | null;
  timeFrame: TimeFrame;
  selectedDate: Date;
}

const ComparisonPanel = ({ trades, goal, timeFrame, selectedDate }: ComparisonPanelProps) => {
  const { currency, convertAmount, formatCurrency } = useCurrency();
  const stats = useMemo(() => {
    const totalProfit = trades.reduce((sum, t) => {
      const from = (t.input_currency as Currency) || 'USD';
      return sum + convertAmount(t.profit || 0, from, currency);
    }, 0);
    const totalLoss = trades.reduce((sum, t) => {
      const from = (t.input_currency as Currency) || 'USD';
      return sum + convertAmount(t.loss || 0, from, currency);
    }, 0);
    const netPnL = totalProfit - totalLoss;
    const tradeCount = trades.length;
    return { totalProfit, totalLoss, netPnL, tradeCount };
  }, [trades, currency, convertAmount]);

  const profitStatus = getStatus(stats.totalProfit, goal?.profit_target || 0);
  const lossStatus = getStatus(stats.totalLoss, goal?.max_loss_limit || 0, true);
  const tradeStatus = getStatus(stats.tradeCount, goal?.trades_per_day || 0);

  const dateLabel = (() => {
    switch (timeFrame) {
      case 'daily': return format(selectedDate, 'MMM dd, yyyy');
      case 'weekly': return `${format(startOfWeek(selectedDate, { weekStartsOn: 1 }), 'MMM dd')} - ${format(endOfWeek(selectedDate, { weekStartsOn: 1 }), 'MMM dd, yyyy')}`;
      case 'monthly': return format(selectedDate, 'MMMM yyyy');
      case 'yearly': return format(selectedDate, 'yyyy');
    }
  })();

  return (
    <div className="space-y-4">
      {/* Date badge */}
      <div className="flex justify-end">
        <Badge variant="outline" className="text-xs">{dateLabel}</Badge>
      </div>

      {/* Net P&L Summary */}
      <div className="p-4 rounded-lg bg-secondary/50 border border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Net P&L</span>
          <span className={`text-2xl font-bold ${stats.netPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {stats.netPnL >= 0 ? '+' : ''}{formatCurrency(Math.abs(stats.netPnL))}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-green-500" />+{formatCurrency(stats.totalProfit)}
          </span>
          <span className="flex items-center gap-1">
            <TrendingDown className="h-3 w-3 text-red-500" />-{formatCurrency(stats.totalLoss)}
          </span>
          <span>{stats.tradeCount} trades</span>
        </div>
      </div>

      {/* Profit */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon(profitStatus.status)}
            <span className="text-sm font-medium">Profit vs Target</span>
          </div>
          <Badge variant={getBadgeVariant(profitStatus.color)} className={profitStatus.color === 'success' ? 'bg-green-500/20 text-green-500 border-green-500/30' : ''}>
            {profitStatus.label}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Progress value={getProgressValue(stats.totalProfit, goal?.profit_target || 0)} className="h-3 flex-1 bg-secondary [&>div]:bg-green-500" />
          <span className="text-xs text-muted-foreground min-w-[120px] text-right">
            {formatCurrency(stats.totalProfit)} / {formatCurrency(goal?.profit_target || 0)}
          </span>
        </div>
      </div>

      {/* Loss */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon(lossStatus.status)}
            <span className="text-sm font-medium">Loss vs Limit</span>
          </div>
          <Badge variant={getBadgeVariant(lossStatus.color)} className={
            lossStatus.color === 'success' ? 'bg-green-500/20 text-green-500 border-green-500/30' :
            lossStatus.color === 'warning' ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30' : ''
          }>
            {lossStatus.label}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Progress value={getProgressValue(stats.totalLoss, goal?.max_loss_limit || 0)} className={`h-3 flex-1 bg-secondary ${
            lossStatus.status === 'danger' ? '[&>div]:bg-red-500' :
            lossStatus.status === 'warning' ? '[&>div]:bg-yellow-500' : '[&>div]:bg-green-500'
          }`} />
          <span className="text-xs text-muted-foreground min-w-[120px] text-right">
            {formatCurrency(stats.totalLoss)} / {formatCurrency(goal?.max_loss_limit || 0)}
          </span>
        </div>
      </div>

      {/* Trade Count */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon(tradeStatus.status)}
            <span className="text-sm font-medium">Trades vs Target</span>
          </div>
          <Badge variant={getBadgeVariant(tradeStatus.color)} className={tradeStatus.color === 'success' ? 'bg-green-500/20 text-green-500 border-green-500/30' : ''}>
            {tradeStatus.label}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <Progress value={getProgressValue(stats.tradeCount, goal?.trades_per_day || 0)} className="h-3 flex-1 bg-secondary [&>div]:bg-primary" />
          <span className="text-xs text-muted-foreground min-w-[100px] text-right">
            {stats.tradeCount} / {goal?.trades_per_day || 0} trades
          </span>
        </div>
      </div>

      {/* Summary */}
      {goal && (
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            {stats.netPnL >= 0 ? (
              <span className="text-green-500">
                ✓ You're in profit! {goal.profit_target > 0 && stats.totalProfit >= goal.profit_target ? 'Target achieved!' : `${formatCurrency(goal.profit_target - stats.totalProfit)} more to hit your target.`}
              </span>
            ) : (
              <span className="text-red-500">
                ✗ Currently in loss. {goal.max_loss_limit > 0 && stats.totalLoss < goal.max_loss_limit ? `${formatCurrency(goal.max_loss_limit - stats.totalLoss)} remaining before hitting loss limit.` : 'Consider reviewing your strategy.'}
              </span>
            )}
          </p>
        </div>
      )}

      {!goal && (
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">
            Set your {timeFrame} goals in the Trading Goals section to track progress.
          </p>
        </div>
      )}
    </div>
  );
};

const DailyComparison = ({ selectedDate, refreshTrigger }: DailyComparisonProps) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TimeFrame>('daily');
  const [tradesByFrame, setTradesByFrame] = useState<Record<TimeFrame, Trade[]>>({ daily: [], weekly: [], monthly: [], yearly: [] });
  const [goalsByFrame, setGoalsByFrame] = useState<Record<TimeFrame, Goal | null>>({ daily: null, weekly: null, monthly: null, yearly: null });

  useEffect(() => {
    if (user) {
      fetchAllData();
    }
  }, [user, selectedDate, refreshTrigger]);

  const fetchAllData = async () => {
    if (!user) return;

    const timeFrames: TimeFrame[] = ['daily', 'weekly', 'monthly', 'yearly'];

    // Fetch trades for all timeframes in parallel
    const tradePromises = timeFrames.map(async (tf) => {
      const { start, end } = getDateRange(selectedDate, tf);
      const { data } = await supabase
        .from('trades')
        .select('profit, loss, trade_date, input_currency')
        .eq('user_id', user.id)
        .gte('trade_date', start)
        .lte('trade_date', end);
      return { tf, data: data || [] };
    });

    // Fetch goals for all timeframes in parallel
    const goalPromises = timeFrames.map(async (tf) => {
      const { data } = await supabase
        .from('trading_goals')
        .select('profit_target, max_loss_limit, trades_per_day')
        .eq('user_id', user.id)
        .eq('goal_type', tf)
        .maybeSingle();
      return { tf, data };
    });

    const [tradeResults, goalResults] = await Promise.all([
      Promise.all(tradePromises),
      Promise.all(goalPromises),
    ]);

    const newTrades = { daily: [] as Trade[], weekly: [] as Trade[], monthly: [] as Trade[], yearly: [] as Trade[] };
    tradeResults.forEach(({ tf, data }) => { newTrades[tf] = data as unknown as Trade[]; });
    setTradesByFrame(newTrades);

    const newGoals = { daily: null as Goal | null, weekly: null as Goal | null, monthly: null as Goal | null, yearly: null as Goal | null };
    goalResults.forEach(({ tf, data }) => { newGoals[tf] = data; });
    setGoalsByFrame(newGoals);
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          Performance vs Target
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TimeFrame)}>
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
          </TabsList>
          {(['daily', 'weekly', 'monthly', 'yearly'] as TimeFrame[]).map((tf) => (
            <TabsContent key={tf} value={tf}>
              <ComparisonPanel trades={tradesByFrame[tf]} goal={goalsByFrame[tf]} timeFrame={tf} selectedDate={selectedDate} />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default DailyComparison;
