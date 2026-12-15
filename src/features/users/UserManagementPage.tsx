import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { UserProfile, SystemRole } from '@/types';
import { useDebounce } from '@/lib/useDebounce';
import { 
  Users, 
  UserPlus, 
  Search, 
  Shield, 
  CheckCircle, 
  XCircle, 
  Mail, 
  Phone, 
  Loader2, 
  X, 
  Edit2, 
  Eye, 
  RotateCw, 
  Sparkles,
  Check
} from 'lucide-react';
import { 
  getRoleActionsSummary, 
  RoleActionsSummary 
} from '@/lib/roleResolver';
import { normalizePhoneNumber, toE164Phone } from '@/lib/authUtils';
import { Button } from '@/components/ui/Button';

export const UserManagementPage: React.FC = () => {
  const { profile, organization, hasPermission } = useAuthStore();
  const orgId = organization?.id || profile?.organizationId || 'org_videep_local_test';
  const canManageUsers = hasPermission('USER_MANAGE') || profile?.role === 'ADMIN';

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 200);
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserProfile | null>(null);
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);

  // Add User Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newTempPassword, setNewTempPassword] = useState('');
  const [newRole, setNewRole] = useState<SystemRole>('SALES');
  const [editPhone, setEditPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const availableRoles: SystemRole[] = ['ADMIN', 'SALES', 'TECHNICAL', 'ACCOUNTS', 'INVENTORY', 'MANAGER'];

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authService.getOrganizationUsers(orgId);
      setUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) {
      setFeedbackMsg({ type: 'error', text: 'Only authorized administrators can register employees.' });
      return;
    }
    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      const created = await authService.provisionPhoneEmployee({
        organizationId: orgId,
        name: newName.trim(),
        phone: newPhone.trim(),
        role: newRole,
        initialPassword: newTempPassword,
      });

      setUsers((prev) => [...prev, created]);
      setFeedbackMsg({
        type: 'success',
        text: `Employee ${created.name} (${created.phone}) registered with role ${created.role}. First-login password change required.`,
      });
      setIsAddModalOpen(false);
      setNewName('');
      setNewPhone('');
      setNewTempPassword('');
      setNewRole('SALES');
    } catch (err: unknown) {
      console.error('Error creating user:', err);
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to provision user.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateMember = async (targetUser: UserProfile, updatedRole: SystemRole, updatedPhoneRaw?: string) => {
    if (!canManageUsers) {
      setFeedbackMsg({ type: 'error', text: 'Only authorized administrators can modify employee access.' });
      return;
    }
    try {
      const updates: Partial<UserProfile> = {
        role: updatedRole,
        roleId: `role_${updatedRole.toLowerCase()}`,
      };
      if (updatedPhoneRaw !== undefined) {
        const digits = normalizePhoneNumber(updatedPhoneRaw);
        if (digits.length !== 10) {
          setFeedbackMsg({ type: 'error', text: 'Please enter a valid 10-digit mobile number.' });
          return;
        }
        const dup = users.find(
          (u) => u.uid !== targetUser.uid && normalizePhoneNumber(u.phone || u.phoneNumber || '') === digits
        );
        if (dup) {
          setFeedbackMsg({ type: 'error', text: `Phone number ${digits} is already assigned to ${dup.name}.` });
          return;
        }
        const e164 = toE164Phone(digits);
        updates.phone = e164;
        updates.phoneNumber = e164;
      }

      await authService.updateUserProfile(targetUser.uid, updates);
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, ...updates } : u))
      );
      setEditUser(null);
      setFeedbackMsg({ type: 'success', text: `Updated ${targetUser.name} (${updates.phone || targetUser.phone || ''}, role: ${updatedRole}).` });
    } catch (err: unknown) {
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update member.' });
    }
  };

  const handleToggleActive = async (targetUser: UserProfile) => {
    if (!canManageUsers) {
      setFeedbackMsg({ type: 'error', text: 'Only authorized administrators can activate or deactivate accounts.' });
      return;
    }
    const updatedStatus = !targetUser.active;
    try {
      await authService.updateUserProfile(targetUser.uid, {
        active: updatedStatus,
        status: updatedStatus ? 'ACTIVE' : 'SUSPENDED',
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, active: updatedStatus, status: updatedStatus ? 'ACTIVE' : 'SUSPENDED' } : u))
      );
      setFeedbackMsg({ 
        type: 'success', 
        text: `User ${targetUser.name} is now ${updatedStatus ? 'Active' : 'Suspended'}.` 
      });
    } catch (err: unknown) {
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to toggle status.' });
    }
  };

  const handleSyncStaff = async () => {
    setIsSyncing(true);
    try {
      const synced = await authService.syncPreconfiguredStaff(orgId);
      setUsers(synced);
      setFeedbackMsg({
        type: 'success',
        text: `Successfully synced ${synced.length} pre-configured staff members into directory.`,
      });
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: 'Failed to synchronize pre-configured staff.' });
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase();
    return users.filter((u) => {
      const matchesSearch = !term ||
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        (u.phone && u.phone.includes(term)) ||
        (u.role && u.role.toLowerCase().includes(term));
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, debouncedSearchTerm, roleFilter]);

  const getRoleBadgeStyle = (role: SystemRole) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-[#0f172a] text-white';
      case 'SALES':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      case 'TECHNICAL':
        return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
      case 'ACCOUNTS':
        return 'bg-slate-100 text-slate-800 border border-slate-300';
      case 'INVENTORY':
        return 'bg-cyan-50 text-cyan-800 border border-cyan-200';
      case 'MANAGER':
        return 'bg-blue-50 text-blue-700 border border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border border-slate-200';
    }
  };

  const selectedUserActions: RoleActionsSummary | null = useMemo(() => {
    return inspectUser ? getRoleActionsSummary(inspectUser.role) : null;
  }, [inspectUser]);

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Page Header */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              User Management & IAM Roles
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Provision users, assign business roles, and manage active status across Videep Solar Systems Private Limited.
            </p>
          </div>
        </div>

        {canManageUsers && (
          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <Button
              variant="secondary"
              onClick={handleSyncStaff}
              disabled={isSyncing}
              icon={<RotateCw className={`h-4 w-4 text-amber-500 ${isSyncing ? 'animate-spin' : ''}`} />}
              title="Reload standard staff members"
            >
              Sync Pre-Configured Staff
            </Button>

            <Button
              variant="primary"
              onClick={() => setIsAddModalOpen(true)}
              icon={<UserPlus className="h-4 w-4 stroke-[2.2]" />}
            >
              Provision New User
            </Button>
          </div>
        )}
      </div>

      {feedbackMsg && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium shadow-2xs ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3. Automatic Role & Actions Assignment Banner (Enterprise White with Multicolour Gradient Border) */}
      <div className="relative rounded-2xl p-[1.5px] bg-gradient-to-r from-[#059669] via-[#F59E0B] to-[#7C3AED] shadow-sm">
        <div className="bg-white rounded-[15px] p-5">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <span className="text-xs font-bold tracking-wider uppercase text-[#172033]">
                AUTOMATIC ROLE & ACTIONS ASSIGNMENT BY EMAIL REGEX
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 border border-emerald-300 text-emerald-700 shadow-2xs w-fit">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active System Rule Policies
            </span>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {/* Card 1: Sales Level */}
            <div className="bg-white border-2 border-[#059669] rounded-xl p-4 flex flex-col justify-between h-full shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#059669]">Sales Level</span>
                  <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-emerald-50 border border-emerald-300 text-emerald-800 shadow-2xs">
                    /operation/i
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 mt-2.5 leading-relaxed">
                  Emails containing <span className="bg-emerald-50 text-emerald-800 font-semibold px-1.5 py-0.5 rounded border border-emerald-200">'operation'</span> are automatically mapped to <span className="text-slate-900 font-semibold">Sales Level</span>.
                </p>
                <div className="text-[10.5px] text-slate-700 mt-3 space-y-1.5 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#059669] shrink-0" />
                    <span>balravi.operations@videepsolar.com <span className="text-slate-500 font-sans">(Balravi)</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#059669] shrink-0" />
                    <span>jeyanthi.operations@videepsolar.com <span className="text-slate-500 font-sans">(Jeyanthi)</span></span>
                  </div>
                </div>
              </div>
              <div className="text-[10.5px] text-emerald-900 bg-emerald-50/80 border border-emerald-200 px-3 py-2 rounded-lg mt-4 font-medium">
                <span className="font-semibold text-[#059669]">Actions:</span> CRM Leads, Customer accounts, Solar Quotes & Orders
              </div>
            </div>

            {/* Card 2: Admin Level */}
            <div className="bg-white border-2 border-[#F59E0B] rounded-xl p-4 flex flex-col justify-between h-full shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#D97706]">Admin Level</span>
                  <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-amber-50 border border-amber-300 text-amber-800 shadow-2xs">
                    /admin/i
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 mt-2.5 leading-relaxed">
                  Emails containing <span className="bg-amber-50 text-amber-800 font-semibold px-1.5 py-0.5 rounded border border-amber-200">'admin'</span> are granted <span className="text-slate-900 font-semibold">Full Administrator</span> authority.
                </p>
                <div className="text-[10.5px] text-slate-700 mt-3 space-y-1.5 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                    <span>prabha.admin@videepsolar.com <span className="text-slate-500 font-sans">(Admin / Prabha)</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                    <span>admin@videepsolar.com <span className="text-slate-500 font-sans">(Root Administrator)</span></span>
                  </div>
                </div>
              </div>
              <div className="text-[10.5px] text-amber-900 bg-amber-50/80 border border-amber-200 px-3 py-2 rounded-lg mt-4 font-medium">
                <span className="font-semibold text-[#D97706]">Actions:</span> Full Unrestricted Control, Users, Settings, Invoicing
              </div>
            </div>

            {/* Card 3: Technical Level */}
            <div className="bg-white border-2 border-[#7C3AED] rounded-xl p-4 flex flex-col justify-between h-full shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#7C3AED]">Technical Level</span>
                  <span className="px-2.5 py-0.5 rounded font-mono text-[10px] font-bold bg-purple-50 border border-purple-300 text-purple-800 shadow-2xs">
                    /technical/i
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 mt-2.5 leading-relaxed">
                  Emails containing <span className="bg-purple-50 text-purple-800 font-semibold px-1.5 py-0.5 rounded border border-purple-200">'technical'</span> are mapped to <span className="text-slate-900 font-semibold">Technical Level</span>.
                </p>
                <div className="text-[10.5px] text-slate-700 mt-3 space-y-1.5 font-mono">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#7C3AED] shrink-0" />
                    <span>prem.technical@videepsolar.com <span className="text-slate-500 font-sans">(Prem)</span></span>
                  </div>
                </div>
              </div>
              <div className="text-[10.5px] text-purple-900 bg-purple-50/80 border border-purple-200 px-3 py-2 rounded-lg mt-4 font-medium">
                <span className="font-semibold text-[#7C3AED]">Actions:</span> Rooftop Surveys, Feasibility Checklist, Shadow Analysis
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Search and Role Filter Toolbar */}
      <div className="p-3 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search team members by name, email, or role..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200/90 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Filter Role:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200/90 rounded-lg text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <option value="ALL">All Roles</option>
            {availableRoles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 5. Staff Directory Table */}
      <div className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="h-6 w-6 text-amber-500 animate-spin" />
            <p className="text-xs font-semibold text-slate-600">Loading organization personnel...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">
            No team members found matching search conditions.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/90 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="py-3 px-4">CONTACT NAME</th>
                  <th className="py-3 px-4">EMAIL ADDRESS</th>
                  <th className="py-3 px-4">ASSIGNED ROLE & LEVEL</th>
                  <th className="py-3 px-4">REGEX RULE APPLIED</th>
                  <th className="py-3 px-4">STATUS</th>
                  <th className="py-3 px-4">ACTIONS & PERMISSIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70 transition-colors">
                    {/* 1. Contact Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded bg-[#0f172a] text-white font-bold flex items-center justify-center text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center">
                            <span>{u.name}</span>
                            {u.isTeamMember && (
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.2 rounded ml-1.5">
                                Team
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            UID: {u.uid.length > 20 ? `${u.uid.slice(0, 19)}...` : u.uid}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Email Address */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-800 text-xs font-mono font-medium">
                        <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{u.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 text-[11px] mt-0.5">
                        <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{u.phone || '+91 98250 12345'}</span>
                      </div>
                    </td>

                    {/* 3. Assigned Role & Level */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeStyle(u.role)}`}>
                          <Shield className="h-3 w-3" />
                          <span>{u.role}</span>
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">
                          {u.levelName || (u.role === 'ADMIN' ? 'Administrator Level' : `${u.role} Level (Default)`)}
                        </div>
                      </div>
                    </td>

                    {/* 4. Regex Rule Applied */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-700 font-medium inline-block">
                        {u.regexRule || 'manual'}
                      </span>
                    </td>

                    {/* 5. Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(u)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {u.active ? <CheckCircle className="h-3 w-3 text-emerald-600" /> : <XCircle className="h-3 w-3 text-rose-600" />}
                        <span>{u.active ? 'Active' : 'Suspended'}</span>
                      </button>
                    </td>

                    {/* 6. Actions & Permissions */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setInspectUser(u)}
                          className="px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                          title="Inspect permitted actions & permissions"
                        >
                          <Eye className="h-3 w-3 text-amber-600" />
                          <span>Actions</span>
                        </button>
                        {canManageUsers && (
                          <button
                            onClick={() => {
                              setEditUser(u);
                              setEditPhone(u.phone || u.phoneNumber || '');
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                            title="Modify business role or phone number"
                          >
                            <Edit2 className="h-3 w-3 text-slate-500" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. Modal: Provision New User */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md w-full relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-bold text-base text-slate-900 mb-1 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-amber-500" />
              <span>Provision Organization User</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Add a team member to Videep Solar Systems Private Limited.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Ramesh Chandra"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mobile Phone Number (Login ID)
                </label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="9944010555 or +91 9944010555"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newTempPassword}
                  onChange={(e) => setNewTempPassword(e.target.value)}
                  placeholder="Minimum 6 characters (first-login change enforced)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned System Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as SystemRole)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
                >
                  {availableRoles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                      <span>Provisioning...</span>
                    </>
                  ) : (
                    <span>Provision User</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal: Role & Actions Inspector Modal */}
      {inspectUser && selectedUserActions && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-lg w-full relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setInspectUser(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-lg bg-[#0f172a] text-white font-bold flex items-center justify-center text-sm">
                {inspectUser.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <span>{inspectUser.name}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeStyle(inspectUser.role)}`}>
                    {inspectUser.role}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 font-mono">{inspectUser.email}</p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs mb-4">
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-semibold">Assigned Level:</span>
                <span className="font-bold text-slate-900">{selectedUserActions.levelName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600 mt-1">
                <span className="font-semibold">Regex Match:</span>
                <span className="font-mono text-slate-900">{inspectUser.regexRule || 'manual'}</span>
              </div>
              <p className="text-slate-600 mt-2 text-[11px] leading-relaxed">
                {selectedUserActions.description}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Permitted Actions & Operations ({selectedUserActions.allowedActions.length})
              </h4>
              <div className="space-y-1.5">
                {selectedUserActions.allowedActions.map((action, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{action}</span>
                  </div>
                ))}
              </div>

              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider pt-2">
                Assigned Permission Keys ({selectedUserActions.permissions.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedUserActions.permissions.map((perm) => (
                  <span key={perm} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-mono">
                    {perm}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 mt-4 flex justify-end">
              <button
                onClick={() => setInspectUser(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Modal: Edit Role */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-sm w-full relative">
            <button
              onClick={() => setEditUser(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-bold text-base text-slate-900 mb-1">
              Edit Member: {editUser.name}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Update registered mobile number or business role.
            </p>

            <div className="mb-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registered Phone Number
              </label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-2">
              {availableRoles.map((r) => (
                <button
                  key={r}
                  onClick={() => handleUpdateMember(editUser, r, editPhone)}
                  className={`w-full p-2.5 rounded-lg text-xs font-bold flex items-center justify-between border transition-all cursor-pointer ${
                    editUser.role === r
                      ? 'bg-[#0f172a] text-white border-[#0f172a] shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{r}</span>
                  {editUser.role === r && <CheckCircle className="h-4 w-4 text-amber-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
