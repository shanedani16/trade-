import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/components/ThemeProvider";
import { useCurrency } from "@/components/CurrencyProvider";
import { Settings, User, Key, Palette, Laptop, Sun, Moon, Banknote, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

interface SettingsDialogProps {
  onRefreshStats?: () => void;
}

export function SettingsDialog({ onRefreshStats }: SettingsDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { currency, setCurrency } = useCurrency();
  
  const [isOpen, setIsOpen] = useState(false);
  const [profileData, setProfileData] = useState<{ username: string; id: string }>({ username: '', id: '' });
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);
  
  // Password state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setProfileData({ username: user.email?.split('@')[0] || 'User', id: user.id });
      fetchUsername();
    }
  }, [user, isOpen]);

  const fetchUsername = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('username')
      .eq('user_id', user.id)
      .single();
    
    if (data?.username) {
      setProfileData(prev => ({ ...prev, username: data.username }));
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({
        title: "Passwords do not match",
        description: "Please ensure both passwords are the same.",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters long.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password });
    
    setIsUpdatingPassword(false);

    if (error) {
      toast({
        title: "Error updating password",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Password updated successfully",
        description: "Your account is secure. Next login will use the new password.",
      });
      setPassword("");
      setConfirmPassword("");
    }
  };

  const handleRefreshStats = () => {
    setIsRefreshingStats(true);
    onRefreshStats?.();
    setTimeout(() => setIsRefreshingStats(false), 700);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary hover:bg-primary/10">
          <Settings className="h-4 w-4 sm:mr-2" />
          <span className="hidden sm:inline">Settings</span>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md bg-background/95 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden glass-card">
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold tracking-tight">Settings</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Manage your profile, security, and app preferences.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-white/5 p-1 mb-6 rounded-lg">
              <TabsTrigger value="profile" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-md transition-all">
                <User className="h-4 w-4 mr-2" /> Profile
              </TabsTrigger>
              <TabsTrigger value="account" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-md transition-all">
                <Key className="h-4 w-4 mr-2" /> Account
              </TabsTrigger>
              <TabsTrigger value="preferences" className="data-[state=active]:bg-primary data-[state=active]:text-white rounded-md transition-all">
                <Palette className="h-4 w-4 mr-2" /> Theme
              </TabsTrigger>
            </TabsList>

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              
              {/* Profile Tab */}
              <TabsContent value="profile" className="space-y-4 outline-none">
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider">Username / Email</Label>
                  <div className="p-3 bg-black/40 border border-white/10 rounded-lg text-foreground font-medium flex items-center gap-3">
                    <User className="h-5 w-5 text-primary" />
                    {profileData.username}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider">Unique Profile ID</Label>
                  <div className="p-3 bg-black/40 border border-white/10 rounded-lg text-muted-foreground font-mono text-xs break-all selectable">
                    {profileData.id}
                  </div>
                  <p className="text-xs text-muted-foreground/70">
                    This is your unique user identifier for database records.
                  </p>
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-white/10 bg-white/5 hover:bg-white/10 flex items-center gap-2"
                    onClick={handleRefreshStats}
                    disabled={isRefreshingStats}
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshingStats ? 'animate-spin' : ''}`} />
                    {isRefreshingStats ? 'Refreshing...' : 'Refresh Dashboard Stats'}
                  </Button>
                  <p className="text-xs text-muted-foreground/70 mt-1.5 text-center">
                    Re-fetches totals &amp; win rate only — does not affect trades or calendar.
                  </p>
                </div>
              </TabsContent>

              {/* Account (Password) Tab */}
              <TabsContent value="account" className="space-y-4 outline-none">
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New Password</Label>
                    <Input 
                      id="new-password" 
                      type="password" 
                      placeholder="Minimum 6 characters" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-black/40 border-white/10 focus-visible:ring-primary/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <Input 
                      id="confirm-password" 
                      type="password" 
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="bg-black/40 border-white/10 focus-visible:ring-primary/50"
                    />
                  </div>
                  <Button type="submit" className="w-full shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all font-semibold" disabled={isUpdatingPassword || !password}>
                    {isUpdatingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </form>
              </TabsContent>

              {/* Preferences (Theme & Currency) Tab */}
              <TabsContent value="preferences" className="space-y-6 outline-none">
                <div className="space-y-3">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider flex items-center gap-2">
                    <Palette className="h-4 w-4" /> Appearance
                  </Label>
                  <div className="grid grid-cols-3 gap-3">
                    <button 
                      onClick={() => setTheme("light")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${theme === 'light' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <Sun className="h-6 w-6" />
                      <span className="text-sm font-medium">Light</span>
                    </button>
                    
                    <button 
                      onClick={() => setTheme("dark")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${theme === 'dark' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <Moon className="h-6 w-6" />
                      <span className="text-sm font-medium">Dark</span>
                    </button>
                    
                    <button 
                      onClick={() => setTheme("system")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${theme === 'system' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <Laptop className="h-6 w-6" />
                      <span className="text-sm font-medium">System</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/10">
                  <Label className="text-muted-foreground text-xs uppercase tracking-wider flex items-center gap-2">
                    <Banknote className="h-4 w-4" /> Display Currency
                  </Label>
                  <div className="grid grid-cols-3 gap-3">
                    <button 
                      onClick={() => setCurrency("USD")}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${currency === 'USD' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <span className="text-xl font-bold">$</span>
                      <span className="text-xs font-medium">USD</span>
                    </button>
                    
                    <button 
                      onClick={() => setCurrency("INR")}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${currency === 'INR' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <span className="text-xl font-bold">₹</span>
                      <span className="text-xs font-medium">INR</span>
                    </button>
                    
                    <button 
                      onClick={() => setCurrency("JPY")}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${currency === 'JPY' ? 'border-primary bg-primary/10 text-primary' : 'border-white/10 bg-black/20 text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
                    >
                      <span className="text-xl font-bold">¥</span>
                      <span className="text-xs font-medium">JPY</span>
                    </button>
                  </div>
                </div>
              </TabsContent>
            </motion.div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
