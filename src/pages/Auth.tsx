import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { TrendingUp, Mail, Lock, User, ArrowLeft, AlertTriangle, LineChart, BarChart3, ArrowDownRight } from 'lucide-react';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '@/components/CurrencyProvider';

const emailSchema = z.string().email('Invalid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const usernameSchema = z.string().min(3, 'Username must be at least 3 characters');

const Auth = () => {
  const navigate = useNavigate();
  const { signIn, signUp, resetPassword, user, loading } = useAuth();
  const { currency } = useCurrency();
  const { toast } = useToast();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  useEffect(() => {
    // Only redirect if there is a user AND the popup isn't currently being shown
    if (user && !loading && !showPopup) {
      // Check if we just authenticated in this session, if so, show the popup instead of immediately navigating
      // If we are already authenticated on mount, just navigate
      navigate('/dashboard');
    }
  }, [user, loading, navigate, showPopup]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(email);
      passwordSchema.parse(password);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
        return;
      }
    }

    setIsSubmitting(true);
    const { error } = await signIn(email, password);
    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Sign In Failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Welcome back!', description: 'Successfully signed in.' });
      setShowPopup(true);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(email);
      passwordSchema.parse(password);
      usernameSchema.parse(username);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
        return;
      }
    }

    setIsSubmitting(true);
    const { error } = await signUp(email, password, username);
    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Sign Up Failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ 
        title: 'Account Created!', 
        description: 'Please check your email to verify your account.',
      });
      // Assuming auto-login on signup or requiring email verification
      // If auto-login happens and user state updates, show popup.
      if (user) {
        setShowPopup(true);
      }
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      emailSchema.parse(email);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
        return;
      }
    }

    setIsSubmitting(true);
    const { error } = await resetPassword(email);
    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Reset Failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Email Sent', description: 'Check your email for password reset instructions.' });
      setShowForgotPassword(false);
    }
  };

  const handleProceedToDashboard = () => {
    setShowPopup(false);
    navigate('/dashboard');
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

  return (
    <div className="min-h-screen flex bg-background relative overflow-hidden">
      {/* Decorative Background for Mobile */}
      <div className="lg:hidden absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
      
      {/* Left Pane - Branding (Desktop Only) */}
      <div className="hidden lg:flex w-1/2 relative bg-black flex-col justify-between p-12 overflow-hidden border-r border-white/5">
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_0%_0%,_var(--tw-gradient-stops))] from-primary/30 via-background to-background" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-blue-600/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] bg-purple-600/20 blur-[100px] rounded-full mix-blend-screen pointer-events-none" />
        </div>
        
        <div className="relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate('/')}
          >
            <div className="p-2 glass-panel rounded-xl">
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
            <span className="text-2xl font-bold text-foreground tracking-tight">TradeLog</span>
          </motion.div>
        </div>

        <div className="relative z-10 max-w-lg mt-8 flex-1 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <h2 className="text-4xl font-semibold mb-6 leading-tight">
              Discipline is the bridge between <span className="text-gradient">goals and accomplishment.</span>
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed mb-12">
              Join thousands of elite traders who meticulously track their performance, identify their edge, and compound their success.
            </p>
          </motion.div>

          {/* Graphical Interface Element */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="w-full max-w-md relative"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10 rounded-xl" />
            <div className="glass-panel p-6 rounded-xl border border-white/10 bg-black/40 relative overflow-hidden">
              <div className="flex items-center justify-between mb-4 relative z-20">
                <div className="flex items-center gap-2">
                  <LineChart className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium text-white">Performance Over Time</span>
                </div>
                <div className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full font-medium">
                  +12.4%
                </div>
              </div>
              
              {/* Abstract Chart Graphic */}
              <div className="h-32 w-full flex items-end gap-2 mt-4 relative z-20">
                {[40, 60, 45, 80, 65, 90, 110, 85, 120, 140, 115, 150].map((height, i) => (
                  <motion.div 
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${height}px` }}
                    transition={{ duration: 0.8, delay: 0.6 + (i * 0.05) }}
                    className={`flex-1 rounded-t-sm w-full opacity-80 ${i > 8 ? 'bg-primary' : 'bg-primary/40'}`}
                  />
                ))}
              </div>
            </div>
            
            <motion.div 
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute -right-12 -top-12 p-4 glass-panel rounded-full bg-white/5 border border-white/10 shadow-[0_0_30px_rgba(139,92,246,0.3)] z-20"
            >
              <BarChart3 className="h-8 w-8 text-primary/80" />
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Right Pane - Auth Forms */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative z-10">
        <div className="w-full max-w-[420px]">
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:hidden text-center mb-10"
          >
            <div className="flex items-center justify-center gap-3 mb-4 cursor-pointer" onClick={() => navigate('/')}>
              <div className="p-2 glass-panel rounded-xl">
                <TrendingUp className="h-8 w-8 text-primary" />
              </div>
              <span className="text-3xl font-bold text-foreground">TradeLog</span>
            </div>
            <p className="text-muted-foreground">Master your trades.</p>
          </motion.div>

          <AnimatePresence mode="wait">
            {showForgotPassword ? (
              <motion.div
                key="forgot-password"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl">
                  <CardHeader>
                    <CardTitle className="text-2xl font-semibold">Reset Password</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      Enter your email to receive reset instructions
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleForgotPassword} className="space-y-5">
                      <div className="space-y-2">
                        <Label htmlFor="reset-email" className="text-muted-foreground">Email Address</Label>
                        <div className="relative group">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                          <Input
                            id="reset-email"
                            type="email"
                            placeholder="trader@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                          />
                        </div>
                      </div>
                      <Button type="submit" className="w-full h-11 text-md font-medium" disabled={isSubmitting}>
                        {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-full text-muted-foreground hover:text-foreground"
                        onClick={() => setShowForgotPassword(false)}
                      >
                        <ArrowLeft className="h-4 w-4 w-4 mr-2" />
                        Back to Sign In
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="auth-tabs"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                <Tabs defaultValue="signin" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-8 bg-white/5 border border-white/10 p-1 rounded-xl">
                    <TabsTrigger value="signin" className="rounded-lg data-[state=active]:bg-primary/20 data-[state=active]:text-primary transition-all">Sign In</TabsTrigger>
                    <TabsTrigger value="signup" className="rounded-lg data-[state=active]:bg-primary/20 data-[state=active]:text-primary transition-all">Create Account</TabsTrigger>
                  </TabsList>

                  <TabsContent value="signin">
                    <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl">
                      <CardHeader>
                        <CardTitle className="text-2xl font-semibold text-foreground">Welcome Back</CardTitle>
                        <CardDescription className="text-muted-foreground">
                          Sign in to access your trading journal
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={handleSignIn} className="space-y-5">
                          <div className="space-y-2">
                            <Label htmlFor="signin-email" className="text-muted-foreground">Email</Label>
                            <div className="relative group">
                              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="signin-email"
                                type="email"
                                placeholder="trader@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor="signin-password" className="text-muted-foreground">Password</Label>
                              <Button
                                type="button"
                                variant="link"
                                className="px-0 py-0 h-auto text-xs text-primary/80 hover:text-primary"
                                onClick={() => setShowForgotPassword(true)}
                              >
                                Forgot password?
                              </Button>
                            </div>
                            <div className="relative group">
                              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="signin-password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                              />
                            </div>
                          </div>
                          <Button type="submit" className="w-full h-11 text-md font-medium mt-6 shadow-[0_0_20px_rgba(139,92,246,0.2)] hover:shadow-[0_0_30px_rgba(139,92,246,0.3)] transition-all" disabled={isSubmitting}>
                            {isSubmitting ? 'Signing In...' : 'Sign In'}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="signup">
                    <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl">
                      <CardHeader>
                        <CardTitle className="text-2xl font-semibold text-foreground">Create Account</CardTitle>
                        <CardDescription className="text-muted-foreground">
                          Start tracking your trades today
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <form onSubmit={handleSignUp} className="space-y-5">
                          <div className="space-y-2">
                            <Label htmlFor="signup-username" className="text-muted-foreground">Username</Label>
                            <div className="relative group">
                              <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="signup-username"
                                type="text"
                                placeholder="traderpro"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-email" className="text-muted-foreground">Email</Label>
                            <div className="relative group">
                              <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="signup-email"
                                type="email"
                                placeholder="trader@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="signup-password" className="text-muted-foreground">Password</Label>
                            <div className="relative group">
                              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="signup-password"
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="pl-10 bg-white/5 border-white/10 focus-visible:ring-primary/50 transition-all"
                              />
                            </div>
                          </div>
                          <Button type="submit" className="w-full h-11 text-md font-medium mt-6 shadow-[0_0_20px_rgba(139,92,246,0.2)] hover:shadow-[0_0_30px_rgba(139,92,246,0.3)] transition-all" disabled={isSubmitting}>
                            {isSubmitting ? 'Creating Account...' : 'Create Account'}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Trading Philosophy Popup */}
      <AnimatePresence>
        {showPopup && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-lg glass-panel p-8 md:p-12 text-center relative border-primary/30"
            >
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black rounded-full p-3 border-2 border-primary shadow-[0_0_20px_rgba(139,92,246,0.5)]">
                <AlertTriangle className="h-8 w-8 text-primary" />
              </div>
              
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-6 mt-4 text-white uppercase leading-snug">
                Trading is the only profession that needs to pay in money for every mistake.
                <br />
                <span className="text-destructive mt-4 inline-block">No Sorry.</span>
              </h2>

              {/* Graphic inside popup representing a loss/mistake */}
              <div className="flex justify-center mb-6">
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive/10 border border-destructive/20"
                >
                  <ArrowDownRight className="h-5 w-5 text-destructive" />
                  <span className="text-destructive font-mono font-medium tracking-wider">
                    Mistake = -{currency === 'USD' ? '$' : currency === 'INR' ? '₹' : '¥'}
                  </span>
                </motion.div>
              </div>
              
              <p className="text-muted-foreground text-sm mb-8">
                Acknowledge the reality of the markets before you proceed.
              </p>
              
              <Button 
                onClick={handleProceedToDashboard}
                className="w-full h-12 text-lg font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_40px_rgba(139,92,246,0.6)] transition-all"
              >
                I Understand
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Auth;
