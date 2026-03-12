import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { History, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useCurrency, Currency } from '@/components/CurrencyProvider';

interface Trade {
  id: string;
  trade_date: string;
  trade_number: number;
  trade_type: string;
  market_type: string;
  risk_ratio: number | null;
  profit: number | null;
  loss: number | null;
  description: string | null;
  input_currency: string | null;
}

interface TradeHistoryProps {
  selectedDate: Date;
  refreshTrigger: number;
  onTradeDeleted: () => void;
}

const TradeHistory = ({ selectedDate, refreshTrigger, onTradeDeleted }: TradeHistoryProps) => {
  const { user } = useAuth();
  const { formatCurrency, currency, convertAmount } = useCurrency();
  const { toast } = useToast();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchTrades();
    }
  }, [user, selectedDate, refreshTrigger]);

  const fetchTrades = async () => {
    if (!user) return;
    
    setLoading(true);
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', user.id)
      .eq('trade_date', dateStr)
      .order('trade_number', { ascending: true });

    setLoading(false);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setTrades((data as unknown as Trade[]) || []);
    }
  };

  const handleDelete = async (tradeId: string) => {
    const { error } = await supabase.from('trades').delete().eq('id', tradeId);
    
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Trade Deleted', description: 'Trade has been removed.' });
      onTradeDeleted();
    }
  };


  const totalProfit = trades.reduce((sum, t) => {
    const from = (t.input_currency as Currency) || 'USD';
    return sum + convertAmount(t.profit || 0, from, currency);
  }, 0);

  const totalLoss = trades.reduce((sum, t) => {
    const from = (t.input_currency as Currency) || 'USD';
    return sum + convertAmount(t.loss || 0, from, currency);
  }, 0);

  const netPnL = totalProfit - totalLoss;

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-foreground">
          <History className="h-5 w-5 text-primary" />
          Trade History - {format(selectedDate, 'MMM d, yyyy')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : trades.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No trades logged for this date
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                <p className="text-xs text-muted-foreground">Total Profit</p>
                <p className="text-lg font-bold text-green-500">{formatCurrency(totalProfit)}</p>
              </div>
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                <p className="text-xs text-muted-foreground">Total Loss</p>
                <p className="text-lg font-bold text-red-500">{formatCurrency(totalLoss)}</p>
              </div>
              <div className={`p-3 rounded-lg border ${netPnL >= 0 ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                <p className="text-xs text-muted-foreground">Net P&L</p>
                <p className={`text-lg font-bold ${netPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {netPnL >= 0 ? '+' : ''}{formatCurrency(Math.abs(netPnL))}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Market</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead className="text-green-500">Profit</TableHead>
                    <TableHead className="text-red-500">Loss</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trades.map((trade) => (
                    <TableRow key={trade.id}>
                      <TableCell className="font-medium">{trade.trade_number}</TableCell>
                      <TableCell>
                        <Badge variant={trade.trade_type === 'long' ? 'default' : 'destructive'} className="flex items-center gap-1 w-fit">
                          {trade.trade_type === 'long' ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {trade.trade_type.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize">{trade.market_type}</TableCell>
                      <TableCell>{trade.risk_ratio || '-'}</TableCell>
                      <TableCell className="text-green-500">
                        {trade.profit ? (
                          <div className="flex flex-col">
                            <span>{formatCurrency(trade.profit, trade.input_currency as Currency)}</span>
                            {trade.input_currency && trade.input_currency !== currency && (
                              <span className="text-[10px] opacity-60">Orig: {trade.profit} {trade.input_currency}</span>
                            )}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-red-500">
                        {trade.loss ? (
                          <div className="flex flex-col">
                            <span>{formatCurrency(trade.loss, trade.input_currency as Currency)}</span>
                            {trade.input_currency && trade.input_currency !== currency && (
                              <span className="text-[10px] opacity-60">Orig: {trade.loss} {trade.input_currency}</span>
                            )}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {trade.description || '-'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(trade.id)}
                          className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TradeHistory;
