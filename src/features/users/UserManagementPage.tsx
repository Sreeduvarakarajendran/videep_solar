import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { UserProfile, SystemRole } from '@/types';
import { 
  Users, 
  UserPlus, 
  Search, 
  Shield, 
  CheckCircle, 
  XCircle, 
  Mail, 
  Phone, 
  Building2,
  Loader2,
  X,
  Edit2
} from 'lucide-react';

export const UserManagementPage: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserProfile | null>(null);
  
  // Add User Form State
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<SystemRole>('SALES');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const availableRoles: SystemRole[] = ['ADMIN', 'MANAGER', 'SALES', 'ACCOUNTS', 'INVENTORY', 'TECHNICAL'];

  const loadUsers = async () => {
    if (!profile?.organizationId) return;
    setLoading(true);
    try {
      const data = await authService.getOrganizationUsers(profile.organizationId);
      if (data.length === 0 && profile) {
        setUsers([profile]);
      } else {
        setUsers(data);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [profile?.organizationId]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.organizationId) return;
    setIsSubmitting(true);
    setFeedbackMsg(null);

    try {
      const pseudoUid = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const created = await authService.createUserProfile({
        uid: pseudoUid,
        id: pseudoUid,
        organizationId: profile.organizationId,
        name: newName.trim(),
        displayName: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        phoneNumber: newPhone.trim(),
        roleId: `role_${newRole.toLowerCase()}`,
        role: newRole,
        active: true,
        status: 'ACTIVE',
      });

      setUsers((prev) => [...prev, created]);
      setFeedbackMsg({ type: 'success', text: `User ${newName} provisioned successfully in organization.` });
      setIsAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewRole('SALES');
    } catch (err: unknown) {
      console.error('Error creating user:', err);
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to provision user.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRole = async (targetUser: UserProfile, updatedRole: SystemRole) => {
    try {
      await authService.updateUserProfile(targetUser.uid, {
        role: updatedRole,
        roleId: `role_${updatedRole.toLowerCase()}`,
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === targetUser.uid ? { ...u, role: updatedRole, roleId: `role_${updatedRole.toLowerCase()}` } : u
        )
      );
      setEditUser(null);
      setFeedbackMsg({ type: 'success', text: `Role for ${targetUser.name} updated to ${updatedRole}.` });
    } catch (err: unknown) {
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update role.' });
    }
  };

  const handleToggleActive = async (targetUser: UserProfile) => {
    const updatedStatus = !targetUser.active;
    try {
      await authService.updateUserProfile(targetUser.uid, {
        active: updatedStatus,
        status: updatedStatus ? 'ACTIVE' : 'SUSPENDED',
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, active: updatedStatus } : u))
      );
      setFeedbackMsg({ 
        type: 'success', 
        text: `User ${targetUser.name} is now ${updatedStatus ? 'Active' : 'Deactivated'}.` 
      });
    } catch (err: unknown) {
      setFeedbackMsg({ type: 'error', text: err instanceof Error ? err.message : 'Failed to toggle status.' });
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.phone.includes(searchTerm);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 select-none">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 flex items-center gap-2">
            <Users className="h-7 w-7 text-solar-500" />
            User Management & IAM
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Provision users, assign business roles, and manage active status across {organization?.name || 'Videep Solar Systems'}.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
        >
          <UserPlus className="h-4 w-4 text-solar-400" />
          <span>Provision New User</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs font-medium ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search team members by name, email, or phone..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Filter Role:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
          >
            <option value="ALL">All Roles</option>
            {availableRoles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-solar-500" />
            <span className="text-xs font-medium">Loading organization users...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No users found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">User / Name</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Tenant Scope</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-navy-900 flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-navy-900 text-solar-400 font-bold flex items-center justify-center text-xs">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{u.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">UID: {u.uid.slice(0, 14)}...</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Mail className="h-3 w-3 text-slate-400" />
                        <span>{u.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 text-[11px] mt-0.5">
                        <Phone className="h-3 w-3 text-slate-400" />
                        <span>{u.phone || 'No phone set'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        u.role === 'ADMIN'
                          ? 'bg-navy-900 text-solar-400'
                          : u.role === 'MANAGER'
                          ? 'bg-indigo-100 text-indigo-800'
                          : u.role === 'SALES'
                          ? 'bg-emerald-100 text-emerald-800'
                          : u.role === 'ACCOUNTS'
                          ? 'bg-amber-100 text-amber-800'
                          : u.role === 'INVENTORY'
                          ? 'bg-cyan-100 text-cyan-800'
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        <Shield className="h-3 w-3" />
                        <span>{u.role}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-slate-600 font-medium">
                        <Building2 className="h-3 w-3 text-solar-500" />
                        <span>{organization?.name || 'Videep Solar'}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{u.organizationId}</span>
                    </td>

                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleActive(u)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {u.active ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        <span>{u.active ? 'Active' : 'Deactivated'}</span>
                      </button>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setEditUser(u)}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-navy-900 hover:text-white text-navy-900 font-semibold text-xs transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="h-3 w-3" />
                        <span>Role</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md w-full relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-bold text-base text-navy-900 mb-1 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-solar-500" />
              <span>Provision Organization User</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Add a team member to {organization?.name || 'Videep Solar Systems'}.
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
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Corporate Email
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="rahul@videepsolar.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned System Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as SystemRole)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-solar-500"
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
                  className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-solar-400" />
                      <span>Provisioning...</span>
                    </>
                  ) : (
                    <span>Create User</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-sm w-full relative">
            <button
              onClick={() => setEditUser(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-bold text-base text-navy-900 mb-1">
              Change Role: {editUser.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Select the new business role for this user.
            </p>

            <div className="space-y-2">
              {availableRoles.map((r) => (
                <button
                  key={r}
                  onClick={() => handleUpdateRole(editUser, r)}
                  className={`w-full p-2.5 rounded-lg text-xs font-bold flex items-center justify-between border transition-all cursor-pointer ${
                    editUser.role === r
                      ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{r}</span>
                  {editUser.role === r && <CheckCircle className="h-4 w-4 text-solar-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
