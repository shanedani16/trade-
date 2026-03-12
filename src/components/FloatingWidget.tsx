import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  TrendingUp,
  TrendingDown,
  X,
  ChevronUp,
  ChevronDown,
  Plus,
  Shield,
  BarChart3,
  Target,
  Flame,
  Banknote,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, subDays } from 'date-fns';
import { useCurrency, Currency } from '@/components/CurrencyProvider';

type Tab = 'stats' | 'trade' | 'rules';

interface QuickStats {
  totalTrades: number;
  totalProfit: number;
  totalLoss: number;
  winRate: number;
}

interface Rule {
  id: string;
  rule_text: string;
}

interface CheckIn {
  rule_id: string;
  check_date: string;
}

const FloatingWidget = () => {
  const { user } = useAuth();
  const { formatCurrency, currency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('stats');
  const [stats, setStats] = useState<QuickStats>({ totalTrades: 0, totalProfit: 0, totalLoss: 0, winRate: 0 });

  // Quick trade form
  const [tradeType, setTradeType] = useState('');
  const [marketType, setMarketType] = useState('');
  const [profit, setProfit] = useState('');
  const [loss, setLoss] = useState('');
  const [product, setProduct] = useState('');
  const [inputCurrency, setInputCurrency] = useState<Currency>(currency);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Rules
  const [rules, setRules] = useState<Rule[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [allCheckIns, setAllCheckIns] = useState<CheckIn[]>([]);

  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (user && isOpen) {
      fetchStats();
      fetchRules();
      fetchCheckIns();
      fetchAllCheckIns();
    }
  }, [user, isOpen]);

  const fetchStats = async () => {
    if (!user) return;
    const { data } = await supabase.from('trades').select('profit, loss').eq('user_id', user.id);
    if (!data) return;
    const totalTrades = data.length;
    const totalProfit = data.reduce((s, t) => s + (t.profit || 0), 0);
    const totalLoss = data.reduce((s, t) => s + (t.loss || 0), 0);
    const wins = data.filter(t => (t.profit || 0) > (t.loss || 0)).length;
    setStats({ totalTrades, totalProfit, totalLoss, winRate: totalTrades > 0 ? (wins / totalTrades) * 100 : 0 });
  };

  const fetchRules = async () => {
    if (!user) return;
    const { data } = await supabase.from('trading_rules').select('id, rule_text').eq('user_id', user.id).eq('is_active', true);
    setRules(data || []);
  };

  const fetchCheckIns = async () => {
    if (!user) return;
    const { data } = await supabase.from('rule_check_ins').select('rule_id, check_date').eq('user_id', user.id).eq('check_date', today);
    setCheckIns(data || []);
  };

  const fetchAllCheckIns = async () => {
    if (!user) return;
    const { data } = await supabase.from('rule_check_ins').select('rule_id, check_date').eq('user_id', user.id).order('check_date', { ascending: false });
    setAllCheckIns(data || []);
  };

  const getStreak = (ruleId: string): number => {
    const dates = allCheckIns.filter(c => c.rule_id === ruleId).map(c => c.check_date).sort((a, b) => b.localeCompare(a));
    if (!dates.length) return 0;
    let streak = 0;
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    let start = todayStr;
    if (!dates.includes(todayStr)) {
      start = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      if (!dates.includes(start)) return 0;
    }
    for (let i = 0; i < 365; i++) {
      const d = format(subDays(new Date(), i + (start === todayStr ? 0 : 1)), 'yyyy-MM-dd');
      if (dates.includes(d)) streak++;
      else break;
    }
    return streak;
  };

  const toggleCheckIn = async (ruleId: string) => {
    if (!user) return;
    const isChecked = checkIns.some(c => c.rule_id === ruleId);
    if (isChecked) {
      await supabase.from('rule_check_ins').delete().eq('rule_id', ruleId).eq('check_date', today).eq('user_id', user.id);
    } else {
      await supabase.from('rule_check_ins').insert({ user_id: user.id, rule_id: ruleId, check_date: today });
    }
    fetchCheckIns();
    fetchAllCheckIns();
  };

  const handleQuickTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !tradeType || !marketType) {
      toast.error('Fill position & market type');
      return;
    }
    setIsSubmitting(true);
    const { data: countData } = await supabase.from('trades').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('trade_date', today);
    const tradeNumber = ((countData as any)?.length || 0) + 1;

    const { error } = await supabase.from('trades').insert({
      user_id: user.id,
      trade_date: today,
      trade_number: tradeNumber,
      trade_type: tradeType,
      market_type: marketType,
      profit: profit ? parseFloat(profit) : 0,
      loss: loss ? parseFloat(loss) : 0,
      product: product || null,
      input_currency: inputCurrency,
    });
    setIsSubmitting(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Trade logged!');
      setTradeType('');
      setMarketType('');
      setProfit('');
      setLoss('');
      setProduct('');
      setInputCurrency(currency);
      fetchStats();
    }
  };

  if (!user) return null;

  const netPnL = stats.totalProfit - stats.totalLoss;
  const checkedCount = checkIns.length;

  const tabs: { key: Tab; icon: React.ReactNode; label: string }[] = [
    { key: 'stats', icon: <BarChart3 className="h-3.5 w-3.5" />, label: 'Stats' },
    { key: 'trade', icon: <TrendingUp className="h-3.5 w-3.5" />, label: 'Trade' },
    { key: 'rules', icon: <Shield className="h-3.5 w-3.5" />, label: 'Rules' },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2">
      {/* Expanded panel */}
      {isOpen && (
        <div className="w-80 rounded-xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl shadow-black/40 overflow-hidden animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/50">
            <div className="flex gap-1">
              {tabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeTab === tab.key
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
            <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Content */}
          <div className="p-3 max-h-80 overflow-y-auto">
            {/* Stats tab */}
            {activeTab === 'stats' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-secondary/50 p-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Trades</p>
                    <p className="text-lg font-bold text-foreground">{stats.totalTrades}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/50 p-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Win Rate</p>
                    <p className={`text-lg font-bold ${stats.winRate >= 50 ? 'text-green-500' : 'text-red-500'}`}>
                      {stats.winRate.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary/50 p-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Profit</p>
                    <p className="text-lg font-bold text-green-500">{formatCurrency(stats.totalProfit)}</p>
                  </div>
                  <div className="rounded-lg bg-secondary/50 p-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Loss</p>
                    <p className="text-lg font-bold text-red-500">{formatCurrency(stats.totalLoss)}</p>
                  </div>
                </div>
                <div className={`rounded-lg p-3 text-center ${netPnL >= 0 ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Net P&L</p>
                  <p className={`text-2xl font-bold ${netPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {netPnL >= 0 ? '+' : ''}{formatCurrency(Math.abs(netPnL))}
                  </p>
                </div>
              </div>
            )}

            {/* Quick trade tab */}
            {activeTab === 'trade' && (
              <form onSubmit={handleQuickTrade} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <Select value={tradeType} onValueChange={setTradeType}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="long">
                        <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3 text-green-500" /> Long</span>
                      </SelectItem>
                      <SelectItem value="short">
                        <span className="flex items-center gap-1"><TrendingDown className="h-3 w-3 text-red-500" /> Short</span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={marketType} onValueChange={setMarketType}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Market" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="crypto">Crypto</SelectItem>
                      <SelectItem value="forex">Forex</SelectItem>
                      <SelectItem value="stock">Stock</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={inputCurrency} onValueChange={(val) => setInputCurrency(val as Currency)}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="INR">INR</SelectItem>
                      <SelectItem value="JPY">JPY</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Input value={product} onChange={e => setProduct(e.target.value)} placeholder="Product (e.g. NIFTY)" className="h-8 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center h-4 w-4 bg-transparent">
                      <span className="text-green-500 font-bold text-[10px]">
                        {inputCurrency === 'USD' ? '$' : inputCurrency === 'INR' ? '₹' : '¥'}
                      </span>
                    </div>
                    <Input value={profit} onChange={e => setProfit(e.target.value)} type="number" step="0.01" placeholder="Profit" className="h-8 text-xs pl-7 border-green-500/30" />
                  </div>
                  <div className="relative">
                    <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center justify-center h-4 w-4 bg-transparent">
                      <span className="text-red-500 font-bold text-[10px]">
                        {inputCurrency === 'USD' ? '$' : inputCurrency === 'INR' ? '₹' : '¥'}
                      </span>
                    </div>
                    <Input value={loss} onChange={e => setLoss(e.target.value)} type="number" step="0.01" placeholder="Loss" className="h-8 text-xs pl-7 border-red-500/30" />
                  </div>
                </div>
                <Button type="submit" size="sm" className="w-full h-8 text-xs" disabled={isSubmitting}>
                  {isSubmitting ? 'Logging...' : 'Quick Log Trade'}
                </Button>
              </form>
            )}

            {/* Rules tab */}
            {activeTab === 'rules' && (
              <div className="space-y-2">
                {rules.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No rules yet. Add them from the dashboard.</p>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Today's checklist</span>
                      <Badge variant="secondary" className="text-[10px] h-5">{checkedCount}/{rules.length}</Badge>
                    </div>
                    {rules.map(rule => {
                      const isChecked = checkIns.some(c => c.rule_id === rule.id);
                      const streak = getStreak(rule.id);
                      return (
                        <div key={rule.id} className="flex items-center gap-2.5 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors">
                          <Checkbox checked={isChecked} onCheckedChange={() => toggleCheckIn(rule.id)} className="h-4 w-4" />
                          <span className={`flex-1 text-xs ${isChecked ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                            {rule.rule_text}
                          </span>
                          {streak > 0 && (
                            <div className="flex items-center gap-0.5 text-orange-500">
                              <Flame className="h-3 w-3" />
                              <span className="text-[10px] font-bold">{streak}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
      >
        {isOpen ? <ChevronDown className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
      </button>
    </div>
  );
};

export default FloatingWidget;
