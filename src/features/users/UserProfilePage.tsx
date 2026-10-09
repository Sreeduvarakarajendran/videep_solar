import React, { useState } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { 
  UserCircle2, 
  Mail, 
  Phone, 
  KeyRound, 
  CheckCircle2, 
  AlertCircle,
  Save,
  Loader2
} from 'lucide-react';

export const UserProfilePage: React.FC = () => {
  const { profile, setProfile, organization } = useAuthStore();

  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setStatusMsg(null);

    try {
      await authService.updateUserProfile(profile.uid, {
        name: name.trim(),
        displayName: name.trim(),
        phone: phone.trim(),
        phoneNumber: phone.trim(),
      });

      setProfile({
        ...profile,
        name: name.trim(),
        displayName: name.trim(),
        phone: phone.trim(),
        phoneNumber: phone.trim(),
        updatedAt: new Date().toISOString(),
      });

      setStatusMsg({ type: 'success', text: 'Profile details updated successfully.' });
    } catch (err: unknown) {
      console.error('Error saving profile:', err);
      setStatusMsg({ 
        type: 'error', 
        text: err instanceof Error ? err.message : 'Failed to update profile.' 
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!profile?.email) return;
    setStatusMsg(null);
    try {
      await authService.sendPasswordReset(profile.email);
      setStatusMsg({ 
        type: 'success', 
        text: `Password reset link dispatched to ${profile.email}. Check your inbox.` 
      });
    } catch (err: unknown) {
      setStatusMsg({ 
        type: 'error', 
        text: err instanceof Error ? err.message : 'Failed to send password reset email.' 
      });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto select-none">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 flex items-center gap-2">
          <UserCircle2 className="h-7 w-7 text-solar-500" />
          User Profile & Security
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your personal credentials, contact parameters, and enterprise role permissions.
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
          statusMsg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Col: Overview & Organization Identity */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex flex-col items-center text-center pb-5 border-b border-slate-100">
            <div className="h-20 w-20 rounded-2xl bg-navy-900 text-solar-400 font-bold text-2xl flex items-center justify-center shadow-md mb-3">
              {profile?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <h2 className="font-bold text-base text-navy-900">{profile?.name || 'Staff Member'}</h2>
            <span className="mt-1 px-3 py-0.5 rounded-full text-xs font-bold bg-solar-100 text-solar-800 border border-solar-200">
              {profile?.role || 'ADMIN'}
            </span>
            <span className="mt-1.5 text-[11px] text-slate-400">
              Status: <span className="text-emerald-600 font-semibold">{profile?.active ? 'Active' : 'Inactive'}</span>
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">User UID</span>
              <span className="font-mono text-slate-700 break-all select-text">{profile?.uid}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Organization ID</span>
              <span className="font-mono text-navy-900 font-medium select-text">{profile?.organizationId}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Company</span>
              <span className="text-slate-700 font-medium">{organization?.name || 'Videep Solar Systems'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Member Since</span>
              <span className="text-slate-700">
                {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Col: Editable Profile Details */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-sm text-navy-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <UserCircle2 className="h-4 w-4 text-solar-500" />
              <span>Contact Information</span>
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Sree Vinoth"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address (Identity Bound)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    disabled
                    value={profile?.email || ''}
                    className="w-full pl-9 pr-3.5 py-2 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-500 cursor-not-allowed select-text"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Email changes require administrator level credentials.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 12345"
                    className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-solar-400" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 text-solar-400" />
                      <span>Save Profile Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Security & Password Reset Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-sm text-navy-900 mb-2 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-solar-500" />
              <span>Password & Authentication</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              To change your password, request a secure Firebase password reset link sent to your registered email.
            </p>

            <button
              onClick={handleSendPasswordReset}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-200 transition-all cursor-pointer"
            >
              <KeyRound className="h-4 w-4 text-navy-900" />
              <span>Send Password Reset Email</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
