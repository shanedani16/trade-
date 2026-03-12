import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import TradeForm from '@/components/TradeForm';
import TradeCalendar from '@/components/TradeCalendar';
import TradeHistory from '@/components/TradeHistory';
import DashboardStats from '@/components/DashboardStats';
import PnLChart from '@/components/PnLChart';
import TradingGoals from '@/components/TradingGoals';
import DailyComparison from '@/components/DailyComparison';
import ExportTrades from '@/components/ExportTrades';
import TelegramSettings from '@/components/TelegramSettings';
import TradingRules from '@/components/TradingRules';
import FloatingWidget from '@/components/FloatingWidget';
import CurrencyExchangeWidget from '@/components/CurrencyExchangeWidget';
import { SettingsDialog } from '@/components/SettingsDialog';
import { TrendingUp, LogOut, User } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';


const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [statsRefreshTrigger, setStatsRefreshTrigger] = useState(0);
  const [existingTradesCount, setExistingTradesCount] = useState(0);
  const [username, setUsername] = useState<string>('');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchUsername();
      fetchExistingTradesCount();
    }
  }, [user, selectedDate, refreshTrigger]);

  const fetchUsername = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('profiles')
      .select('username')
      .eq('user_id', user.id)
      .single();
    
    if (data?.username) {
      setUsername(data.username);
    }
  };

  const fetchExistingTradesCount = async () => {
    if (!user) return;
    
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const { count } = await supabase
      .from('trades')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('trade_date', dateStr);
    
    setExistingTradesCount(count || 0);
  };

  const handleTradeAdded = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleRefreshStats = () => {
    setStatsRefreshTrigger(prev => prev + 1);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div 
          animate={{ scale: [0.9, 1.1, 0.9], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-primary"
        >
          <TrendingUp className="h-10 w-10" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden pb-12">
      {/* Decorative Background */}
      <div className="fixed top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/10 blur-[150px] rounded-full mix-blend-screen pointer-events-none" />
      
      {/* Header */}
      <header className="sticky top-4 z-50 mx-4 lg:mx-auto max-w-7xl">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-panel px-6 py-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-primary/20 rounded-lg">
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground tracking-tight hidden sm:block">TradeLog</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="hidden sm:flex items-center gap-2 text-muted-foreground bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
              <User className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">{username || user.email}</span>
            </div>
            <ExportTrades selectedDate={selectedDate} />
            <SettingsDialog onRefreshStats={handleRefreshStats} />
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 mt-8 relative z-10 max-w-7xl space-y-8">
        {/* Stats Overview */}
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          variants={fadeUp}
        >
          <DashboardStats refreshTrigger={refreshTrigger} statsRefreshTrigger={statsRefreshTrigger} />
        </motion.div>

        {/* Live Currency Rates */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          variants={fadeUp}
        >
          <CurrencyExchangeWidget />
        </motion.div>

        {/* P&L Chart */}
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          variants={fadeUp} 
          className="glass-card p-1"
        >
          <PnLChart refreshTrigger={refreshTrigger} />
        </motion.div>

        {/* Full-width Trade Calendar */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          variants={fadeUp}
          className="glass-card p-1"
        >
          <TradeCalendar
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
            refreshTrigger={refreshTrigger}
          />
        </motion.div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Goals & Rules Sidebar */}
          <div className="lg:col-span-1 space-y-8">
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1"
            >
              <TradingGoals refreshTrigger={refreshTrigger} />
            </motion.div>
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1"
            >
              <TradingRules selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
            </motion.div>
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1"
            >
              <TelegramSettings />
            </motion.div>
          </div>

          {/* Trade Form & History */}
          <div className="lg:col-span-2 space-y-8">
            {/* Daily Comparison Preview */}
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1"
            >
              <DailyComparison selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
            </motion.div>
            
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1 relative z-20"
            >
              <TradeForm
                onTradeAdded={handleTradeAdded}
                selectedDate={selectedDate}
                existingTradesCount={existingTradesCount}
              />
            </motion.div>
            
            <motion.div 
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-40px" }}
              variants={fadeUp} 
              className="glass-card p-1"
            >
              <TradeHistory
                selectedDate={selectedDate}
                refreshTrigger={refreshTrigger}
                onTradeDeleted={handleTradeAdded}
              />
            </motion.div>
          </div>
        </div>
      </main>

      {/* Floating mini-mode widget */}
      <FloatingWidget />
    </div>
  );
};

export default Dashboard;
