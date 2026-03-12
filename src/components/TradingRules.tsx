import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Flame, Plus, Trash2, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { format, subDays } from 'date-fns';

interface Rule {
  id: string;
  rule_text: string;
  is_active: boolean;
}

interface CheckIn {
  rule_id: string;
  check_date: string;
}

interface TradingRulesProps {
  selectedDate: Date;
  refreshTrigger: number;
}

const TradingRules = ({ selectedDate, refreshTrigger }: TradingRulesProps) => {
  const { user } = useAuth();
  const [rules, setRules] = useState<Rule[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [allCheckIns, setAllCheckIns] = useState<CheckIn[]>([]);
  const [newRule, setNewRule] = useState('');
  const [loading, setLoading] = useState(false);

  const dateStr = format(selectedDate, 'yyyy-MM-dd');

  useEffect(() => {
    if (user) {
      fetchRules();
      fetchCheckIns();
      fetchAllCheckIns();
    }
  }, [user, selectedDate, refreshTrigger]);

  const fetchRules = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('trading_rules')
      .select('id, rule_text, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    setRules(data || []);
  };

  const fetchCheckIns = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('rule_check_ins')
      .select('rule_id, check_date')
      .eq('user_id', user.id)
      .eq('check_date', dateStr);
    setCheckIns(data || []);
  };

  const fetchAllCheckIns = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('rule_check_ins')
      .select('rule_id, check_date')
      .eq('user_id', user.id)
      .order('check_date', { ascending: false });
    setAllCheckIns(data || []);
  };

  const getStreak = (ruleId: string): number => {
    const ruleCheckDates = allCheckIns
      .filter(c => c.rule_id === ruleId)
      .map(c => c.check_date)
      .sort((a, b) => b.localeCompare(a));

    if (ruleCheckDates.length === 0) return 0;

    let streak = 0;
    const today = format(new Date(), 'yyyy-MM-dd');
    let checkDate = today;

    // If today isn't checked, start from yesterday
    if (!ruleCheckDates.includes(today)) {
      checkDate = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      if (!ruleCheckDates.includes(checkDate)) return 0;
    }

    for (let i = 0; i < 365; i++) {
      const d = format(subDays(new Date(), i + (checkDate === today ? 0 : 1)), 'yyyy-MM-dd');
      if (ruleCheckDates.includes(d)) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const addRule = async () => {
    if (!user || !newRule.trim()) return;
    setLoading(true);
    const { error } = await supabase
      .from('trading_rules')
      .insert({ user_id: user.id, rule_text: newRule.trim() });
    if (error) {
      toast.error('Failed to add rule');
    } else {
      setNewRule('');
      fetchRules();
      toast.success('Rule added');
    }
    setLoading(false);
  };

  const deleteRule = async (ruleId: string) => {
    const { error } = await supabase
      .from('trading_rules')
      .delete()
      .eq('id', ruleId);
    if (!error) {
      fetchRules();
      fetchAllCheckIns();
      toast.success('Rule removed');
    }
  };

  const toggleCheckIn = async (ruleId: string) => {
    if (!user) return;
    const isChecked = checkIns.some(c => c.rule_id === ruleId);

    if (isChecked) {
      await supabase
        .from('rule_check_ins')
        .delete()
        .eq('rule_id', ruleId)
        .eq('check_date', dateStr)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('rule_check_ins')
        .insert({ user_id: user.id, rule_id: ruleId, check_date: dateStr });
    }
    fetchCheckIns();
    fetchAllCheckIns();
  };

  const checkedCount = checkIns.length;
  const totalCount = rules.length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Shield className="h-5 w-5 text-primary" />
          Trading Rules
          {totalCount > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {checkedCount}/{totalCount}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Add rule input */}
        <div className="flex gap-2">
          <Input
            placeholder="Add a trading rule..."
            value={newRule}
            onChange={e => setNewRule(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addRule()}
            className="text-sm"
          />
          <Button size="sm" onClick={addRule} disabled={loading || !newRule.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {/* Rules list */}
        {rules.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Add rules you want to follow every trading day
          </p>
        ) : (
          <div className="space-y-2">
            {rules.map(rule => {
              const isChecked = checkIns.some(c => c.rule_id === rule.id);
              const streak = getStreak(rule.id);
              return (
                <div
                  key={rule.id}
                  className="flex items-center gap-3 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggleCheckIn(rule.id)}
                  />
                  <span className={`flex-1 text-sm ${isChecked ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                    {rule.rule_text}
                  </span>
                  {streak > 0 && (
                    <div className="flex items-center gap-1 text-orange-500">
                      <Flame className="h-3.5 w-3.5" />
                      <span className="text-xs font-semibold">{streak}</span>
                    </div>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteRule(rule.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TradingRules;
