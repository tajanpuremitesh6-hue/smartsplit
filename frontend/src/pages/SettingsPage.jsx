import React, { useEffect, useState } from 'react';
import { User, Lock, Bell, ShieldCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { paiseToInput, parseRupeesToPaise } from '../utils/money';
import { extractErrorMessage } from '../utils/error';

export function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [budgetInput, setBudgetInput] = useState(
    user?.preferences?.budgetLimitPaise ? paiseToInput(user.preferences.budgetLimitPaise) : ''
  );
  const [inAppNotifications, setInAppNotifications] = useState(
    user?.preferences?.inAppNotifications !== false
  );
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications !== false
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setBudgetInput(
      user.preferences?.budgetLimitPaise ? paiseToInput(user.preferences.budgetLimitPaise) : ''
    );
    setInAppNotifications(user.preferences?.inAppNotifications !== false);
    setEmailNotifications(user.preferences?.emailNotifications !== false);
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    let budgetLimitPaise = null;
    if (budgetInput.trim()) {
      const parsed = parseRupeesToPaise(budgetInput);
      if (parsed === null || parsed < 0) {
        toast.error('Enter a valid monthly budget amount.');
        return;
      }
      budgetLimitPaise = parsed;
    }

    setSavingProfile(true);
    try {
      const data = await authService.updateProfile({
        name: name.trim(),
        preferences: {
          inAppNotifications,
          emailNotifications,
          budgetLimitPaise,
        },
      });
      updateUserState(data.user);
      toast.success('Profile preferences updated!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your profile, notification preferences, and account security."
    >
      <div className="max-w-3xl space-y-6">
        {/* Account Banner */}
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={user?.name} color={user?.avatarColor} size="lg" />
            <div>
              <h2 className="text-lg font-bold text-navy-900">{user?.name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <Badge tone="emerald">
                  <ShieldCheck className="w-3 h-3" />
                  INR (₹) • Integer Paise
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Profile & Preferences */}
        <Card>
          <CardHeader
            title="Profile & Preferences"
            subtitle="Update your display name, monthly budget target, and alerts."
            action={<User className="w-5 h-5 text-slate-400" />}
          />
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Monthly budget limit (₹, optional)"
                prefix="₹"
                inputMode="decimal"
                placeholder="e.g. 25000"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                hint="Used as reference inside AI spending insights."
              />
            </div>

            <div className="pt-2 space-y-3 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm font-medium text-navy-900">
                <Bell className="w-4 h-4 text-slate-500" />
                Notifications
              </div>
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-navy-900">In-app notifications</p>
                  <p className="text-xs text-slate-500">
                    Alerts when expenses, settlements, or group members change.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={inAppNotifications}
                  onChange={(e) => setInAppNotifications(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-navy-900">Email digest preference</p>
                  <p className="text-xs text-slate-500">
                    Store your preference for future email reminders.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={savingProfile}>
                Save preferences
              </Button>
            </div>
          </form>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader
            title="Change Password"
            subtitle="Keep your account secure with a strong password."
            action={<Lock className="w-5 h-5 text-slate-400" />}
          />
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
              <Input
                label="Confirm new password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <div className="flex justify-end pt-2">
              <Button type="submit" variant="navy" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
