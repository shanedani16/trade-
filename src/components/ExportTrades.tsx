import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Download, Image, FileSpreadsheet } from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { useCurrency } from '@/components/CurrencyProvider';

interface Trade {
  id: string;
  trade_date: string;
  trade_number: number;
  trade_type: string;
  market_type: string;
  profit: number | null;
  loss: number | null;
  entry_time: string | null;
  exit_time: string | null;
  risk_ratio: number | null;
  description: string | null;
  product: string | null;
  trading_type: string | null;
}

interface Goal {
  goal_type: string;
  profit_target: number | null;
  max_loss_limit: number | null;
  trades_per_day: number | null;
}

const MOTIVATIONAL_QUOTES = [
  "Discipline is the bridge between goals and accomplishment.",
  "The goal isn't to be perfect. The goal is to be better than yesterday.",
  "Trade what you see, not what you think.",
  "Risk comes from not knowing what you're doing.",
  "Plan your trade, trade your plan.",
  "Patience is not the ability to wait, but how you act while waiting.",
  "Cut your losses short and let your winners run.",
];

const getRandomQuote = () => MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];

const getDayName = (dateStr: string) => {
  return format(new Date(dateStr + 'T00:00:00'), 'EEEE').toUpperCase();
};

// ---- Canvas drawing helpers ----

const drawPieChart = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  totalProfit: number,
  totalLoss: number
) => {
  const total = totalProfit + totalLoss;

  // Title
  ctx.font = 'bold 18px Arial';
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.fillText('TRADE PREVIEW OF THE DAY', cx, cy - radius - 20);

  if (total === 0) {
    ctx.fillStyle = '#ccc';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#666';
    ctx.font = '14px Arial';
    ctx.fillText('No data', cx, cy + 5);
    return;
  }

  const profitAngle = (totalProfit / total) * Math.PI * 2;

  // Profit slice (green)
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + profitAngle);
  ctx.closePath();
  ctx.fill();

  // Loss slice (red)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, radius, -Math.PI / 2 + profitAngle, -Math.PI / 2 + Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  // Legend
  const legendY = cy + radius + 25;
  ctx.font = '13px Arial';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(cx - 50, legendY - 10, 14, 14);
  ctx.fillStyle = '#000';
  ctx.fillText('Profit', cx - 32, legendY + 2);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx + 15, legendY - 10, 14, 14);
  ctx.fillStyle = '#000';
  ctx.fillText('Loss', cx + 33, legendY + 2);
};

const drawBarChart = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  data: { label: string; profit: number; loss: number; goal: number }[]
) => {
  // Pink background
  ctx.fillStyle = '#ffc8dc';
  ctx.fillRect(x - 10, y - 25, width + 20, height + 70);

  // Title
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = '#500078';
  ctx.textAlign = 'center';
  ctx.fillText('PERFORMANCE VS TARGET', x + width / 2, y - 5);

  const maxVal = Math.max(...data.flatMap(d => [d.profit, d.loss, d.goal]), 1);
  const barGroupWidth = width / data.length;
  const barWidth = barGroupWidth * 0.2;
  const chartBottom = y + height;
  const chartTop = y + 10;
  const chartHeight = chartBottom - chartTop;

  // Y-axis line
  ctx.strokeStyle = '#999';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, chartTop);
  ctx.lineTo(x, chartBottom);
  ctx.lineTo(x + width, chartBottom);
  ctx.stroke();

  // Y-axis labels & grid
  ctx.font = '10px Arial';
  ctx.fillStyle = '#666';
  ctx.textAlign = 'right';
  const ySteps = 5;
  for (let i = 0; i <= ySteps; i++) {
    const val = (maxVal / ySteps) * i;
    const yPos = chartBottom - (i / ySteps) * chartHeight;
    ctx.fillText(val.toFixed(val >= 10 ? 0 : 1), x - 4, yPos + 4);
    ctx.strokeStyle = '#ddd';
    ctx.beginPath();
    ctx.moveTo(x, yPos);
    ctx.lineTo(x + width, yPos);
    ctx.stroke();
  }

  // Bars
  data.forEach((d, i) => {
    const groupX = x + i * barGroupWidth + barGroupWidth * 0.15;

    // Profit bar (blue)
    const profitH = (d.profit / maxVal) * chartHeight;
    ctx.fillStyle = '#4169e1';
    ctx.fillRect(groupX, chartBottom - profitH, barWidth, profitH);

    // Loss bar (red)
    const lossH = (d.loss / maxVal) * chartHeight;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(groupX + barWidth + 2, chartBottom - lossH, barWidth, lossH);

    // Goal bar (purple/magenta)
    const goalH = (d.goal / maxVal) * chartHeight;
    ctx.fillStyle = '#b400dc';
    ctx.fillRect(groupX + (barWidth * 2) + 4, chartBottom - goalH, barWidth, goalH);

    // X Label
    ctx.font = '11px Arial';
    ctx.fillStyle = '#333';
    ctx.textAlign = 'center';
    ctx.fillText(d.label, groupX + barWidth * 1.5, chartBottom + 15);
  });

  // Legend
  const legendY = chartBottom + 35;
  ctx.font = '11px Arial';
  ctx.textAlign = 'left';

  ctx.fillStyle = '#4169e1';
  ctx.fillRect(x + 10, legendY - 8, 12, 10);
  ctx.fillStyle = '#000';
  ctx.fillText('PROFIT', x + 26, legendY);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x + 80, legendY - 8, 12, 10);
  ctx.fillStyle = '#000';
  ctx.fillText('LOSS', x + 96, legendY);

  ctx.fillStyle = '#b400dc';
  ctx.fillRect(x + 140, legendY - 8, 12, 10);
  ctx.fillStyle = '#000';
  ctx.fillText('GOAL', x + 156, legendY);
};

const drawTradeTable = (
  ctx: CanvasRenderingContext2D,
  trade: Trade,
  x: number,
  y: number,
  tableWidth: number,
  formatCurrency: (value: number) => string
): number => {
  let cursorY = y;

  // Trade number header (green bar)
  ctx.fillStyle = '#00b400';
  ctx.fillRect(x, cursorY, tableWidth, 28);
  ctx.font = 'bold 14px Arial';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(`TRADE NO : ${trade.trade_number}`, x + 10, cursorY + 19);
  cursorY += 32;

  // Table headers
  const headers = ['NO', 'POSITION', 'TYPE', 'RISK RATIO', 'PROFIT', 'LOSS', 'ENTRY TIME', 'EXIT TIME'];
  const colWidths = [40, 75, 65, 75, 65, 65, 80, 80];
  const headerH = 30;

  // Header row (cyan)
  ctx.fillStyle = '#00bfff';
  ctx.fillRect(x, cursorY, tableWidth, headerH);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, cursorY, tableWidth, headerH);

  ctx.font = 'bold 10px Arial';
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  let colX = x;
  headers.forEach((h, i) => {
    ctx.strokeRect(colX, cursorY, colWidths[i], headerH);
    ctx.fillText(h, colX + colWidths[i] / 2, cursorY + 18);
    colX += colWidths[i];
  });
  cursorY += headerH;

  // Data row (light green)
  const rowH = 26;
  ctx.fillStyle = '#c8ffc8';
  ctx.fillRect(x, cursorY, tableWidth, rowH);
  ctx.strokeRect(x, cursorY, tableWidth, rowH);

  const values = [
    trade.trade_number.toString(),
    trade.trade_type.toUpperCase(),
    trade.market_type.charAt(0).toUpperCase() + trade.market_type.slice(1),
    trade.risk_ratio?.toString() || '-',
    trade.profit ? formatCurrency(Number(trade.profit)) : '-',
    trade.loss ? formatCurrency(Number(trade.loss)) : '-',
    trade.entry_time || '-',
    trade.exit_time || '-',
  ];

  ctx.font = '11px Arial';
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  colX = x;
  values.forEach((v, i) => {
    ctx.strokeRect(colX, cursorY, colWidths[i], rowH);
    ctx.fillText(v, colX + colWidths[i] / 2, cursorY + 17);
    colX += colWidths[i];
  });
  cursorY += rowH + 4;

  // Description label (cyan)
  ctx.fillStyle = '#64c8ff';
  ctx.fillRect(x, cursorY, 100, 22);
  ctx.strokeRect(x, cursorY, 100, 22);
  ctx.font = 'bold 11px Arial';
  ctx.fillStyle = '#000';
  ctx.textAlign = 'left';
  ctx.fillText('DESCRIPTION', x + 8, cursorY + 15);

  // Description box (light green)
  ctx.fillStyle = '#c8ffc8';
  ctx.fillRect(x, cursorY + 22, tableWidth, 50);
  ctx.strokeRect(x, cursorY + 22, tableWidth, 50);
  ctx.font = '11px Arial';
  ctx.fillStyle = '#333';
  const desc = trade.description || '';
  // Simple word wrap
  const words = desc.split(' ');
  let line = '';
  let lineY = cursorY + 38;
  words.forEach(word => {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > tableWidth - 20 && line) {
      ctx.fillText(line.trim(), x + 10, lineY);
      line = word + ' ';
      lineY += 16;
    } else {
      line = test;
    }
  });
  if (line.trim()) ctx.fillText(line.trim(), x + 10, lineY);

  cursorY += 78;
  return cursorY;
};

interface ExportTradesProps {
  selectedDate: Date;
}

const ExportTrades = ({ selectedDate }: ExportTradesProps) => {
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);

  const fetchAllTrades = async (): Promise<Trade[]> => {
    if (!user) return [];
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', user.id)
      .eq('trade_date', dateStr)
      .order('trade_number', { ascending: true });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return [];
    }
    return (data || []) as Trade[];
  };

  const fetchGoals = async (): Promise<Goal[]> => {
    if (!user) return [];
    const { data } = await supabase
      .from('trading_goals')
      .select('goal_type, profit_target, max_loss_limit, trades_per_day')
      .eq('user_id', user.id);
    return (data || []) as Goal[];
  };

  const getPerformanceData = (trades: Trade[], goals: Goal[], refDate: Date) => {
    const timeframes = [
      { label: 'DAILY', type: 'daily', start: format(refDate, 'yyyy-MM-dd'), end: format(refDate, 'yyyy-MM-dd') },
      { label: 'WEEKLY', type: 'weekly', start: format(startOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'), end: format(endOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd') },
      { label: 'MONTHLY', type: 'monthly', start: format(startOfMonth(refDate), 'yyyy-MM-dd'), end: format(endOfMonth(refDate), 'yyyy-MM-dd') },
      { label: 'YEARLY', type: 'yearly', start: format(startOfYear(refDate), 'yyyy-MM-dd'), end: format(endOfYear(refDate), 'yyyy-MM-dd') },
    ];

    return timeframes.map(tf => {
      const filtered = trades.filter(t => t.trade_date >= tf.start && t.trade_date <= tf.end);
      const profit = filtered.reduce((s, t) => s + (t.profit || 0), 0);
      const loss = filtered.reduce((s, t) => s + (t.loss || 0), 0);
      const goal = goals.find(g => g.goal_type === tf.type);
      return { label: tf.label, profit, loss, goal: goal?.profit_target || 0 };
    });
  };

  const exportImage = async () => {
    setExporting(true);
    const [trades, goals] = await Promise.all([fetchAllTrades(), fetchGoals()]);

    if (trades.length === 0) {
      toast({ title: 'No trades', description: 'No trades found for the selected date.' });
      setExporting(false);
      return;
    }

    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const dayProfit = trades.reduce((s, t) => s + (t.profit || 0), 0);
    const dayLoss = trades.reduce((s, t) => s + (t.loss || 0), 0);
    const refDate = new Date(dateStr + 'T00:00:00');

    // Fetch all trades for performance chart context
    const { data: allTradesData } = await supabase
      .from('trades')
      .select('*')
      .eq('user_id', user!.id)
      .order('trade_date', { ascending: false });
    const allTrades = (allTradesData || []) as Trade[];

    const canvasWidth = 1200;
    const leftWidth = 700;
    const rightX = 730;
    const rightWidth = 440;

    const tradesHeight = trades.length * 170;
    const minHeight = Math.max(tradesHeight + 100, 700);

    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = minHeight;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, minHeight);

    // Header
    ctx.fillStyle = '#4b0082';
    ctx.fillRect(15, 12, leftWidth * 0.65, 36);
    ctx.font = 'bold 15px Arial';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    const formattedDate = format(refDate, 'do MMMM yyyy').toUpperCase();
    const dayName = getDayName(dateStr);
    ctx.fillText(`DATE : ${formattedDate}      DAY : ${dayName}`, 25, 36);

    ctx.fillStyle = '#ffa500';
    ctx.fillRect(15 + leftWidth * 0.65, 12, leftWidth * 0.35, 36);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 14px Arial';
    ctx.fillText(`TOTAL TRADE TODAY : ${trades.length}`, 15 + leftWidth * 0.65 + 10, 36);

    // Quote
    ctx.fillStyle = '#ffffc8';
    ctx.fillRect(15, 52, leftWidth - 15, 30);
    ctx.strokeStyle = '#ccc';
    ctx.strokeRect(15, 52, leftWidth - 15, 30);
    ctx.font = 'italic 13px Arial';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText(`"${getRandomQuote()}"`, 15 + (leftWidth - 15) / 2, 72);
    ctx.textAlign = 'left';

    // Trade tables
    let cursorY = 92;
    trades.forEach(trade => {
      cursorY = drawTradeTable(ctx, trade, 15, cursorY, leftWidth - 30, formatCurrency);
    });

    // Pie chart
    drawPieChart(ctx, rightX + rightWidth / 2, 120, 80, dayProfit, dayLoss);

    // Bar chart
    const perfData = getPerformanceData(allTrades, goals, refDate);
    drawBarChart(ctx, rightX, 250, rightWidth, 180, perfData);

    // Download
    const link = document.createElement('a');
    link.download = `tradelog-${dateStr}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    toast({ title: 'Image Downloaded', description: `Trade report for ${format(refDate, 'dd MMM yyyy')} exported.` });
    setExporting(false);
  };

  const exportCSV = async () => {
    setExporting(true);
    const trades = await fetchAllTrades();
    if (trades.length === 0) {
      toast({ title: 'No trades', description: 'No trades to export.' });
      setExporting(false);
      return;
    }

    const headers = ['Date', 'Trade #', 'Position', 'Market', 'Product', 'Trading Type', 'Entry Time', 'Exit Time', 'Risk Ratio', 'Profit', 'Loss', 'Notes'];
    const rows = trades.map(t => [
      t.trade_date,
      t.trade_number,
      t.trade_type,
      t.market_type,
      t.product || '',
      t.trading_type || '',
      t.entry_time || '',
      t.exit_time || '',
      t.risk_ratio || '',
      t.profit || '',
      t.loss || '',
      `"${(t.description || '').replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tradelog-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: 'CSV Downloaded', description: 'Your full trade history has been exported.' });
    setExporting(false);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={exporting}>
          <Download className="h-4 w-4 mr-2" />
          {exporting ? 'Exporting...' : 'Export'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportImage}>
          <Image className="h-4 w-4 mr-2" />
          Export as Image
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportCSV}>
          <FileSpreadsheet className="h-4 w-4 mr-2" />
          Export as CSV
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ExportTrades;
