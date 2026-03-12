import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { TrendingUp, BarChart3, Calendar, Download, Shield, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15
    }
  }
};

const Index = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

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

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />

      {/* Hero Section */}
      <div className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="text-center max-w-4xl mx-auto"
          >
            <motion.div variants={fadeUpVariant} className="flex items-center justify-center gap-3 mb-8">
              <div className="relative p-4 glass-panel rounded-2xl glow-effect">
                <TrendingUp className="h-12 w-12 text-primary relative z-10" />
              </div>
            </motion.div>
            
            <motion.div variants={fadeUpVariant}>
              <h1 className="text-5xl md:text-7xl font-extrabold text-foreground tracking-tight mb-6">
                Master Your Trades with <br className="hidden md:block"/>
                <span className="text-gradient">Precision Logic</span>
              </h1>
            </motion.div>
            
            <motion.div variants={fadeUpVariant}>
              <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                The ultimate institutional-grade trading journal. Analyze patterns, track performance, and elevate your edge.
              </p>
            </motion.div>
            
            <motion.div variants={fadeUpVariant} className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                size="lg" 
                onClick={() => navigate('/auth')} 
                className="gap-2 text-lg h-14 px-8 rounded-full shadow-[0_0_30px_rgba(139,92,246,0.3)] hover:shadow-[0_0_50px_rgba(139,92,246,0.5)] transition-all duration-300 w-full sm:w-auto"
              >
                Start Journaling
                <ArrowRight className="h-5 w-5 ml-1" />
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                onClick={() => navigate('/auth')}
                className="gap-2 text-lg h-14 px-8 rounded-full border-white/10 hover:bg-white/5 w-full sm:w-auto backdrop-blur-sm"
              >
                Sign In
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-24 relative z-10">
        <motion.div 
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.h2 variants={fadeUpVariant} className="text-3xl md:text-4xl font-bold text-center mb-16 text-foreground tracking-tight">
            Institutional Tools for Retail Traders
          </motion.h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: BarChart3, title: "Deep Analytics", desc: "Log each trade with unmatched detail: risk ratio, asset class, logic, and multi-tf notes." },
              { icon: Calendar, title: "Visual Heatmaps", desc: "Your P&L mapped over time. Recognize your best days and behavioral patterns instantly." },
              { icon: Download, title: "One-Click Reports", desc: "Export beautiful, compiled PDF reports of your performance for investors or mentors." },
              { icon: Shield, title: "Bank-Grade Security", desc: "Your setups are your intellectual property. We keep them encrypted and private." }
            ].map((feature, i) => (
              <motion.div key={i} variants={fadeUpVariant} className="p-8 glass-card group">
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-300">
                  <feature.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3 text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Markets Supported */}
      <div className="container mx-auto px-4 py-24 border-t border-white/5 relative z-10">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
           transition={{ duration: 0.8 }}
           className="text-center"
        >
          <h2 className="text-2xl font-semibold text-center mb-10 text-muted-foreground">
            Built for multi-market dominance
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            {['Cryptocurrency', 'Forex', 'Equities', 'Commodities'].map((market) => (
              <div key={market} className="px-8 py-4 rounded-full border border-white/5 bg-white/5 backdrop-blur-md text-foreground font-medium shadow-sm hover:border-primary/50 transition-colors duration-300">
                {market}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8 relative z-10">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} TradeLog. Precision meets discipline.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
