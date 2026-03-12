import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Target, TrendingUp, TrendingDown, BarChart3, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { useCurrency } from '@/components/CurrencyProvider';

interface Goal {
  id: string;
  user_id: string;
  goal_type: string;
  profit_target: number;
  max_loss_limit: number;
  trades_per_day: number;
}

interface Trade {
  trade_date: string;
  profit: number | null;
  loss: number | null;
}

interface TradingGoalsProps {
  refreshTrigger: number;
}

type GoalType = 'daily' | 'weekly' | 'monthly' | 'yearly';

const TradingGoals = ({ refreshTrigger }: TradingGoalsProps) => {
  const { user } = useAuth();
  const { formatCurrency, currency } = useCurrency();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<GoalType>('daily');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalType>('daily');
  const [formData, setFormData] = useState({
    profit_target: '',
    max_loss_limit: '',
    trades_per_day: '',
  });

  useEffect(() => {
    if (user) {
      fetchGoals();
      fetchTrades();
    }
  }, [user, refreshTrigger]);

  const fetchGoals = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('trading_goals')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching goals:', error);
      return;
    }

    setGoals(data || []);
  };

  const fetchTrades = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('trades')
      .select('trade_date, profit, loss')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching trades:', error);
      return;
    }

    setTrades(data || []);
  };

  const getDateRange = (type: GoalType) => {
    const now = new Date();
    switch (type) {
      case 'daily':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'weekly':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      case 'monthly':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'yearly':
        return { start: startOfYear(now), end: endOfYear(now) };
    }
  };

  const periodStats = useMemo(() => {
    const stats: Record<GoalType, { profit: number; loss: number; net: number; tradeCount: number; todayTrades: number }> = {
      daily: { profit: 0, loss: 0, net: 0, tradeCount: 0, todayTrades: 0 },
      weekly: { profit: 0, loss: 0, net: 0, tradeCount: 0, todayTrades: 0 },
      monthly: { profit: 0, loss: 0, net: 0, tradeCount: 0, todayTrades: 0 },
      yearly: { profit: 0, loss: 0, net: 0, tradeCount: 0, todayTrades: 0 },
    };

    const todayStr = format(new Date(), 'yyyy-MM-dd');

    (['daily', 'weekly', 'monthly', 'yearly'] as GoalType[]).forEach((type) => {
      const { start, end } = getDateRange(type);
      const periodTrades = trades.filter((t) => {
        const tradeDate = new Date(t.trade_date);
        return tradeDate >= start && tradeDate <= end;
      });

      const profit = periodTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
      const loss = periodTrades.reduce((sum, t) => sum + (t.loss || 0), 0);

      stats[type] = {
        profit,
        loss,
        net: profit - loss,
        tradeCount: periodTrades.length,
        todayTrades: trades.filter((t) => t.trade_date === todayStr).length,
      };
    });

    return stats;
  }, [trades]);

  const getGoalForType = (type: GoalType): Goal | undefined => {
    return goals.find((g) => g.goal_type === type);
  };

  const handleEditGoal = (type: GoalType) => {
    const existingGoal = getGoalForType(type);
    setEditingGoal(type);
    setFormData({
      profit_target: existingGoal?.profit_target?.toString() || '',
      max_loss_limit: existingGoal?.max_loss_limit?.toString() || '',
      trades_per_day: existingGoal?.trades_per_day?.toString() || '',
    });
    setIsDialogOpen(true);
  };

  const handleSaveGoal = async () => {
    if (!user) return;

    const goalData = {
      user_id: user.id,
      goal_type: editingGoal,
      profit_target: parseFloat(formData.profit_target) || 0,
      max_loss_limit: parseFloat(formData.max_loss_limit) || 0,
      trades_per_day: parseInt(formData.trades_per_day) || 0,
    };

    const existingGoal = getGoalForType(editingGoal);

    if (existingGoal) {
      const { error } = await supabase
        .from('trading_goals')
        .update(goalData)
        .eq('id', existingGoal.id);

      if (error) {
        toast.error('Failed to update goal');
        console.error(error);
        return;
      }
    } else {
      const { error } = await supabase.from('trading_goals').insert(goalData);

      if (error) {
        toast.error('Failed to create goal');
        console.error(error);
        return;
      }
    }

    toast.success('Goal saved successfully');
    setIsDialogOpen(false);
    fetchGoals();
  };

  const calculateProgress = (current: number, target: number, isLoss = false) => {
    if (target <= 0) return 0;
    const progress = (current / target) * 100;
    return Math.min(progress, 100);
  };

  const getPeriodLabel = (type: GoalType) => {
    switch (type) {
      case 'daily':
        return 'Today';
      case 'weekly':
        return 'This Week';
      case 'monthly':
        return 'This Month';
      case 'yearly':
        return 'This Year';
    }
  };

  const renderGoalCard = (type: GoalType) => {
    const goal = getGoalForType(type);
    const stats = periodStats[type];
    const profitProgress = calculateProgress(stats.profit, goal?.profit_target || 0);
    const lossProgress = calculateProgress(stats.loss, goal?.max_loss_limit || 0, true);
    const tradeProgress = calculateProgress(stats.todayTrades, goal?.trades_per_day || 0);

    return (
      <div className="space-y-6">
        {/* Profit Target */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <span className="text-sm font-medium">Profit Target</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {formatCurrency(stats.profit)} / {formatCurrency(goal?.profit_target || 0)}
            </span>
          </div>
          <Progress value={profitProgress} className="h-2 bg-secondary [&>div]:bg-green-500" />
          <p className="text-xs text-muted-foreground">
            {profitProgress >= 100 ? '🎉 Goal achieved!' : `${profitProgress.toFixed(1)}% complete`}
          </p>
        </div>

        {/* Loss Limit */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-red-500" />
              <span className="text-sm font-medium">Max Loss Limit</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {formatCurrency(stats.loss)} / {formatCurrency(goal?.max_loss_limit || 0)}
            </span>
          </div>
          <Progress
            value={lossProgress}
            className={`h-2 bg-secondary ${lossProgress >= 80 ? '[&>div]:bg-red-500' : lossProgress >= 50 ? '[&>div]:bg-yellow-500' : '[&>div]:bg-green-500'}`}
          />
          <p className="text-xs text-muted-foreground">
            {lossProgress >= 100 ? '⚠️ Limit reached!' : lossProgress >= 80 ? '⚠️ Approaching limit' : `${lossProgress.toFixed(1)}% of limit used`}
          </p>
        </div>

        {/* Trades Per Day */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Daily Trades Target</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {stats.todayTrades} / {goal?.trades_per_day || 0} trades
            </span>
          </div>
          <Progress value={tradeProgress} className="h-2 bg-secondary [&>div]:bg-primary" />
          <p className="text-xs text-muted-foreground">
            {tradeProgress >= 100 ? '✅ Daily target met!' : `${goal?.trades_per_day ? goal.trades_per_day - stats.todayTrades : 0} more trades to go`}
          </p>
        </div>

        {/* Net P&L Summary */}
        <div className="pt-4 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Net P&L ({getPeriodLabel(type)})</span>
            <span className={`text-lg font-bold ${stats.net >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {stats.net >= 0 ? '+' : ''}{formatCurrency(Math.abs(stats.net))}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.tradeCount} total trades in this period
          </p>
        </div>

        {/* Edit Button */}
        <Button variant="outline" size="sm" className="w-full" onClick={() => handleEditGoal(type)}>
          <Settings2 className="h-4 w-4 mr-2" />
          Set {type.charAt(0).toUpperCase() + type.slice(1)} Goals
        </Button>
      </div>
    );
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg font-semibold">Trading Goals & Targets</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as GoalType)}>
          <TabsList className="w-full bg-secondary mb-4">
            <TabsTrigger value="daily" className="flex-1 text-xs">Daily</TabsTrigger>
            <TabsTrigger value="weekly" className="flex-1 text-xs">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="flex-1 text-xs">Monthly</TabsTrigger>
            <TabsTrigger value="yearly" className="flex-1 text-xs">Yearly</TabsTrigger>
          </TabsList>

          <TabsContent value="daily">{renderGoalCard('daily')}</TabsContent>
          <TabsContent value="weekly">{renderGoalCard('weekly')}</TabsContent>
          <TabsContent value="monthly">{renderGoalCard('monthly')}</TabsContent>
          <TabsContent value="yearly">{renderGoalCard('yearly')}</TabsContent>
        </Tabs>

        {/* Edit Goal Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle>Set {editingGoal.charAt(0).toUpperCase() + editingGoal.slice(1)} Goals</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="profit_target">Profit Target ({currency})</Label>
                <Input
                  id="profit_target"
                  type="number"
                  step="0.01"
                  placeholder="Enter target profit"
                  value={formData.profit_target}
                  onChange={(e) => setFormData({ ...formData, profit_target: e.target.value })}
                  className="bg-secondary border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_loss_limit">Max Loss Limit ({currency})</Label>
                <Input
                  id="max_loss_limit"
                  type="number"
                  step="0.01"
                  placeholder="Enter maximum loss limit"
                  value={formData.max_loss_limit}
                  onChange={(e) => setFormData({ ...formData, max_loss_limit: e.target.value })}
                  className="bg-secondary border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trades_per_day">Trades Per Day</Label>
                <Input
                  id="trades_per_day"
                  type="number"
                  placeholder="Enter daily trade target"
                  value={formData.trades_per_day}
                  onChange={(e) => setFormData({ ...formData, trades_per_day: e.target.value })}
                  className="bg-secondary border-border"
                />
              </div>
              <Button onClick={handleSaveGoal} className="w-full">
                Save Goals
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default TradingGoals;
