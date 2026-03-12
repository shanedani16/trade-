import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Send, Sun, Moon, Save, Clock } from 'lucide-react';

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Australia/Sydney',
  'Pacific/Auckland',
];

const TelegramSettings = () => {
  const { user } = useAuth();
  const [morningTime, setMorningTime] = useState('08:00');
  const [eveningTime, setEveningTime] = useState('20:00');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingMorning, setSendingMorning] = useState(false);
  const [sendingEvening, setSendingEvening] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (user) fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('telegram_preferences' as any)
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (data) {
      setMorningTime((data as any).morning_time || '08:00');
      setEveningTime((data as any).evening_time || '20:00');
      setTimezone((data as any).timezone || 'Asia/Kolkata');
      setEnabled((data as any).enabled ?? true);
    }
    setLoaded(true);
  };

  const savePreferences = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: existing } = await supabase
        .from('telegram_preferences' as any)
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (existing) {
        await supabase
          .from('telegram_preferences' as any)
          .update({
            morning_time: morningTime,
            evening_time: eveningTime,
            timezone,
            enabled,
          } as any)
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('telegram_preferences' as any)
          .insert({
            user_id: user.id,
            morning_time: morningTime,
            evening_time: eveningTime,
            timezone,
            enabled,
          } as any);
      }

      toast.success('Preferences saved!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const sendTestMessage = async (type: 'morning' | 'evening') => {
    const setter = type === 'morning' ? setSendingMorning : setSendingEvening;
    setter(true);
    try {
      const { data, error } = await supabase.functions.invoke('telegram-motivation', {
        body: { type },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to send');
      toast.success(`${type === 'morning' ? 'Morning' : 'Evening'} message sent to Telegram!`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to send message');
    } finally {
      setter(false);
    }
  };

  if (!loaded) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="h-5 w-5 text-primary" />
          Telegram Motivation
        </CardTitle>
        <CardDescription>AI motivational messages to your Telegram</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="enabled">Enabled</Label>
          <Switch id="enabled" checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-1"><Clock className="h-3 w-3" /> Timezone</Label>
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIMEZONES.map(tz => (
                <SelectItem key={tz} value={tz}>{tz.replace('_', ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="flex items-center gap-1"><Sun className="h-3 w-3" /> Morning</Label>
            <Input type="time" value={morningTime} onChange={e => setMorningTime(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1"><Moon className="h-3 w-3" /> Evening</Label>
            <Input type="time" value={eveningTime} onChange={e => setEveningTime(e.target.value)} />
          </div>
        </div>

        <Button onClick={savePreferences} disabled={saving} className="w-full" size="sm">
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </Button>

        <div className="flex gap-2 pt-2">
          <Button onClick={() => sendTestMessage('morning')} disabled={sendingMorning} variant="outline" size="sm" className="flex-1">
            <Sun className="h-3 w-3 mr-1" />
            {sendingMorning ? '...' : 'Test AM'}
          </Button>
          <Button onClick={() => sendTestMessage('evening')} disabled={sendingEvening} variant="outline" size="sm" className="flex-1">
            <Moon className="h-3 w-3 mr-1" />
            {sendingEvening ? '...' : 'Test PM'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default TelegramSettings;
