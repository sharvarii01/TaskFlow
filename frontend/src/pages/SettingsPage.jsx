import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Lock, Mail, Shield, User } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TaskContext';
import { useToast } from '../context/ToastContext';
import { formatMemberSince } from '../utils/dateUtils';

export default function SettingsPage() {
  const { user, updateProfile, changePassword, getErrorMessage } = useAuth();
  const { stats } = useTasks();
  const { toastError } = useToast();

  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', email: user.email || '' });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (profileForm.name.trim().length < 2) {
      toastError('Name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(profileForm.email.trim())) {
      toastError('Please enter a valid email address.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      });
    } catch (err) {
      toastError(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      toastError('Please enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toastError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toastError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toastError(getErrorMessage(err, 'Failed to update password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your profile details and account security"
      showNewTaskButton={false}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Account Overview */}
        <section className="tf-card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-blue-500 font-display text-xl font-bold text-white shadow-sm">
              {(user?.name || 'U')
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('')}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-surface-canvas px-3 py-2">
              <Calendar className="h-3.5 w-3.5 text-brand-500" />
              <span>Joined {formatMemberSince(user?.createdAt)}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{stats.completed} tasks completed</span>
            </div>
          </div>
        </section>

        {/* Profile Form */}
        <section className="tf-card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Profile Information</h3>
              <p className="text-xs text-slate-500">Update your display name and email address.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-name" className="tf-label">
                  Full name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className="tf-input"
                  required
                />
              </div>

              <div>
                <label htmlFor="settings-email" className="tf-label">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="settings-email"
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                    className="tf-input pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" loading={profileSaving}>
                Save profile
              </Button>
            </div>
          </form>
        </section>

        {/* Password Form */}
        <section className="tf-card p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-500">
                Choose a strong password with at least 6 characters.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="settings-current-pw" className="tf-label">
                Current password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="settings-current-pw"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  placeholder="Enter current password"
                  className="tf-input pl-10"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-new-pw" className="tf-label">
                  New password
                </label>
                <input
                  id="settings-new-pw"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  placeholder="At least 6 characters"
                  className="tf-input"
                  required
                />
              </div>

              <div>
                <label htmlFor="settings-confirm-pw" className="tf-label">
                  Confirm new password
                </label>
                <input
                  id="settings-confirm-pw"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                  placeholder="Re-enter new password"
                  className="tf-input"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" loading={passwordSaving}>
                Update password
              </Button>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
