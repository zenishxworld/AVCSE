import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/store/authContext';
import { authApi } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Settings, Key, User, Bell } from 'lucide-react';

export function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });

  const changePwMutation = useMutation({
    mutationFn: () => authApi.changePassword(passwords.current, passwords.new),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Password changed successfully' });
      setPasswords({ current: '', new: '', confirm: '' });
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to change password';
      toast({ variant: 'destructive', title: 'Error', description: msg });
    },
  });

  const handleChangePassword = () => {
    if (!passwords.current || !passwords.new) {
      toast({ variant: 'destructive', title: 'All password fields are required' });
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast({ variant: 'destructive', title: 'New passwords do not match' });
      return;
    }
    if (passwords.new.length < 8) {
      toast({ variant: 'destructive', title: 'Password must be at least 8 characters' });
      return;
    }
    changePwMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-2xl animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6" /> Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage your account settings</p>
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="w-4 h-4" /> Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xl">{user?.name?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <p className="text-lg font-semibold">{user?.name}</p>
              <p className="text-muted-foreground text-sm">{user?.email}</p>
              <Badge variant="secondary" className="mt-1">{user?.role}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Key className="w-4 h-4" /> Change Password
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-xs font-medium mb-1.5 block">Current Password</label>
            <Input
              id="current-password"
              type="password"
              value={passwords.current}
              onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block">New Password</label>
            <Input
              id="new-password"
              type="password"
              value={passwords.new}
              onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block">Confirm New Password</label>
            <Input
              id="confirm-password"
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              placeholder="••••••••"
            />
          </div>
          <Button
            onClick={handleChangePassword}
            disabled={changePwMutation.isPending}
            id="change-password-btn"
          >
            {changePwMutation.isPending ? 'Changing...' : 'Change Password'}
          </Button>
        </CardContent>
      </Card>

      {/* AI Provider Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">AI Provider Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <p className="text-sm font-medium">Column Mapping Engine</p>
              <p className="text-xs text-muted-foreground">Automatically detects and maps column names</p>
            </div>
            <Badge variant="success">Active</Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            To enable DeepSeek AI for enhanced column detection, add DEEPSEEK_API_KEY to your backend .env file.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
