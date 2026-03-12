import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, TrendingUp, TrendingDown, Banknote, AlertTriangle, Clock, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useCurrency, Currency } from '@/components/CurrencyProvider';

interface TradeFormProps {
  onTradeAdded: () => void;
  selectedDate: Date;
  existingTradesCount: number;
}

const TradeForm = ({ onTradeAdded, selectedDate, existingTradesCount }: TradeFormProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { currency } = useCurrency();
  
  const [tradeDate, setTradeDate] = useState<Date>(selectedDate);
  const [tradeNumber, setTradeNumber] = useState(existingTradesCount + 1);
  const [tradeType, setTradeType] = useState<string>('');
  const [marketType, setMarketType] = useState<string>('');
  const [riskRatio, setRiskRatio] = useState<string>('');
  const [profit, setProfit] = useState<string>('');
  const [loss, setLoss] = useState<string>('');
  const [product, setProduct] = useState<string>('');
  const [tradingType, setTradingType] = useState<string>('');
  const [description, setDescription] = useState('');
  const [entryTime, setEntryTime] = useState('');
  const [exitTime, setExitTime] = useState('');
  const [inputCurrency, setInputCurrency] = useState<Currency>(currency);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({ title: 'Error', description: 'You must be logged in', variant: 'destructive' });
      return;
    }

    if (!tradeType || !marketType) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase.from('trades').insert({
      user_id: user.id,
      trade_date: format(tradeDate, 'yyyy-MM-dd'),
      trade_number: tradeNumber,
      trade_type: tradeType,
      market_type: marketType,
      risk_ratio: riskRatio ? parseFloat(riskRatio) : null,
      profit: profit ? parseFloat(profit) : 0,
      loss: loss ? parseFloat(loss) : 0,
      description: description || null,
      entry_time: entryTime || null,
      exit_time: exitTime || null,
      product: product || null,
      trading_type: tradingType || null,
      input_currency: inputCurrency,
    });

    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Trade Logged', description: 'Your trade has been recorded successfully.' });
      // Reset form
      setTradeNumber(prev => prev + 1);
      setTradeType('');
      setMarketType('');
      setRiskRatio('');
      setProfit('');
      setLoss('');
      setProduct('');
      setTradingType('');
      setDescription('');
      setEntryTime('');
      setExitTime('');
      setInputCurrency(currency);
      onTradeAdded();
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <TrendingUp className="h-5 w-5 text-primary" />
          Log New Trade
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Trade Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !tradeDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {tradeDate ? format(tradeDate, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={tradeDate}
                    onSelect={(date) => date && setTradeDate(date)}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tradeNumber">Trade Number</Label>
              <Input
                id="tradeNumber"
                type="number"
                min={1}
                value={tradeNumber}
                onChange={(e) => setTradeNumber(parseInt(e.target.value) || 1)}
                placeholder="Trade #"
              />
            </div>

            <div className="space-y-2">
              <Label>Position</Label>
              <Select value={tradeType} onValueChange={setTradeType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="long">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      Long
                    </div>
                  </SelectItem>
                  <SelectItem value="short">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="h-4 w-4 text-red-500" />
                      Short
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Market Type</Label>
              <Select value={marketType} onValueChange={setMarketType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select market" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="crypto">Crypto</SelectItem>
                  <SelectItem value="forex">Forex</SelectItem>
                  <SelectItem value="stock">Stock Market</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product">Product</Label>
              <Input
                id="product"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                placeholder="e.g., NIFTY, BANKNIFTY, RELIANCE..."
              />
            </div>

            <div className="space-y-2">
              <Label>Trading Type</Label>
              <Select value={tradingType} onValueChange={setTradingType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select trading type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="prop_firm">Prop Firm</SelectItem>
                  <SelectItem value="paper_trading">Paper Trading</SelectItem>
                  <SelectItem value="real_trading">Real Trading</SelectItem>
                  <SelectItem value="fno">F&O</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="riskRatio" className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Risk Ratio
              </Label>
              <Input
                id="riskRatio"
                type="number"
                step="0.01"
                value={riskRatio}
                onChange={(e) => setRiskRatio(e.target.value)}
                placeholder="e.g., 1.5"
              />
            </div>

            {/* Entry Currency */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                Entry Currency
              </Label>
              <Select value={inputCurrency} onValueChange={(val) => setInputCurrency(val as Currency)}>
                <SelectTrigger>
                  <SelectValue placeholder="Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">🇺🇸 USD — US Dollar</SelectItem>
                  <SelectItem value="INR">🇮🇳 INR — Indian Rupee</SelectItem>
                  <SelectItem value="JPY">🇯🇵 JPY — Japanese Yen</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">Currency your P&L values are entered in</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profit" className="flex items-center gap-1 text-green-500">
                <Banknote className="h-3 w-3" />
                Profit ({inputCurrency})
              </Label>
              <Input
                id="profit"
                type="number"
                step="0.01"
                value={profit}
                onChange={(e) => setProfit(e.target.value)}
                placeholder="0.00"
                className="border-green-500/30 focus:border-green-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="loss" className="flex items-center gap-1 text-red-500">
                <Banknote className="h-3 w-3" />
                Loss ({inputCurrency})
              </Label>
              <Input
                id="loss"
                type="number"
                step="0.01"
                value={loss}
                onChange={(e) => setLoss(e.target.value)}
                placeholder="0.00"
                className="border-red-500/30 focus:border-red-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="entryTime" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Entry Time
              </Label>
              <Input
                id="entryTime"
                type="time"
                value={entryTime}
                onChange={(e) => setEntryTime(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exitTime" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Exit Time
              </Label>
              <Input
                id="exitTime"
                type="time"
                value={exitTime}
                onChange={(e) => setExitTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description / Notes</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Entry reason, exit strategy, lessons learned..."
              rows={3}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Logging Trade...' : 'Log Trade'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default TradeForm;
