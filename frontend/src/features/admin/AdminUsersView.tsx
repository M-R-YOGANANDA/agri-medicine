import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { DashboardSkeleton } from '../../components/ui/LoadingSkeleton';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Users, UserPlus, Search, Eye, EyeOff, X } from 'lucide-react';

export const AdminUsersView: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusConfirmTarget, setStatusConfirmTarget] = useState<{
    id: string;
    name: string;
    nextStatus: 'active' | 'suspended';
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'staff',
    password: '',
    assigned_shop_id: '',
    assigned_laboratory_id: '',
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users?page_size=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setUsers(list);
    } catch (err) {
      console.error('Failed to load user directory', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/admin/users', {
        full_name: formData.full_name,
        email: formData.email || undefined,
        phone: formData.phone || undefined,
        role: formData.role,
        password: formData.password,
        assigned_shop_id: formData.assigned_shop_id || undefined,
        assigned_laboratory_id: formData.assigned_laboratory_id || undefined,
      });
      setShowCreateModal(false);
      setFormData({
        full_name: '',
        email: '',
        phone: '',
        role: 'staff',
        password: '',
        assigned_shop_id: '',
        assigned_laboratory_id: '',
      });
      await fetchUsers();
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to create user account.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!statusConfirmTarget) return;
    setStatusUpdating(true);
    setActionError('');
    try {
      await api.patch(`/admin/users/${statusConfirmTarget.id}/status`, {
        account_status: statusConfirmTarget.nextStatus,
        reason: `Account transitioned to ${statusConfirmTarget.nextStatus} by system administrator`,
      });
      setStatusConfirmTarget(null);
      await fetchUsers();
    } catch (err: any) {
      setActionError(err.response?.data?.detail || 'Failed to update account status.');
      setStatusConfirmTarget(null);
    } finally {
      setStatusUpdating(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const matchStatus = statusFilter === 'all' || u.account_status === statusFilter;
    if (!matchRole || !matchStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(u.full_name || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.phone || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Administration', to: '/admin/dashboard' },
          { label: 'Users & Roles' },
        ]}
        title="Platform Users & Access Control"
        description="Provision accounts for agricultural officers, laboratories, shopkeepers, and monitor user access status."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowCreateModal(true);
            }}
            className="saas-btn-primary"
          >
            <UserPlus className="w-4 h-4" />
            Provision User
          </button>
        }
      />

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700">
          {actionError}
        </div>
      )}

      {/* Search & Filters */}
      <div className="saas-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by full name, email, or phone..."
            className="saas-input pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="saas-input w-auto py-2"
            aria-label="Filter by role"
          >
            <option value="all">All Roles</option>
            <option value="farmer">Farmer</option>
            <option value="staff">Agricultural Officer</option>
            <option value="laboratory">Laboratory</option>
            <option value="shopkeeper">Shopkeeper</option>
            <option value="admin">Administrator</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="saas-input w-auto py-2"
            aria-label="Filter by account status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching accounts"
          description="Try clearing your search or role filters to see platform user accounts."
        />
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="saas-table-head">
                  <th className="py-3.5 px-5">User Name</th>
                  <th className="py-3.5 px-5">Contact Info</th>
                  <th className="py-3.5 px-5">Role</th>
                  <th className="py-3.5 px-5">Verification</th>
                  <th className="py-3.5 px-5">Account Status</th>
                  <th className="py-3.5 px-5 text-right">Access Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((u) => {
                  const uid = u._id || u.id;
                  const isActive = u.account_status === 'active';
                  return (
                    <tr key={uid} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-semibold text-slate-900">
                        <div>{u.full_name}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {String(uid).slice(-8)}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600">
                        <div>{u.email || '—'}</div>
                        <div className="text-slate-400">{u.phone || 'No phone'}</div>
                      </td>
                      <td className="py-3.5 px-5 capitalize">
                        <span className="inline-flex px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={u.verification_status || 'pending'} />
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={u.account_status || 'active'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setStatusConfirmTarget({
                              id: uid,
                              name: u.full_name,
                              nextStatus: isActive ? 'suspended' : 'active',
                            })
                          }
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                            isActive
                              ? 'border-red-200 text-red-700 bg-red-50 hover:bg-red-100'
                              : 'border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Provision User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Provision Platform Account</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create credentials for an officer, laboratory technician, licensed dealer, or admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, full_name: e.target.value }))
                  }
                  placeholder="Enter full legal name"
                  className="saas-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="user@agrisafe.gov.in"
                    className="saas-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+91 98XXXXXXXX"
                    className="saas-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Role
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, role: e.target.value }))
                    }
                    className="saas-input"
                  >
                    <option value="staff">Agricultural Officer</option>
                    <option value="laboratory">Testing Laboratory</option>
                    <option value="shopkeeper">Licensed Shopkeeper</option>
                    <option value="admin">Administrator</option>
                    <option value="farmer">Farmer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Initial Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, password: e.target.value }))
                      }
                      className="saas-input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {formData.role === 'shopkeeper' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Shop ID (optional)
                  </label>
                  <input
                    type="text"
                    value={formData.assigned_shop_id}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, assigned_shop_id: e.target.value }))
                    }
                    placeholder="e.g., SHP-001"
                    className="saas-input font-mono"
                  />
                </div>
              )}

              {formData.role === 'laboratory' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Assigned Laboratory ID (optional)
                  </label>
                  <input
                    type="text"
                    value={formData.assigned_laboratory_id}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        assigned_laboratory_id: e.target.value,
                      }))
                    }
                    placeholder="e.g., LAB-001"
                    className="saas-input font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="saas-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="saas-btn-primary">
                  {submitting ? 'Provisioning...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusConfirmTarget)}
        title={
          statusConfirmTarget?.nextStatus === 'suspended'
            ? 'Suspend User Account'
            : 'Reactivate User Account'
        }
        description={
          statusConfirmTarget?.nextStatus === 'suspended'
            ? `Suspending "${statusConfirmTarget?.name}" immediately blocks portal login until reactivated by an administrator.`
            : `Reactivating "${statusConfirmTarget?.name}" restores full role-based sign-in access.`
        }
        confirmLabel={statusUpdating ? 'Updating...' : 'Confirm Change'}
        variant={statusConfirmTarget?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        loading={statusUpdating}
        onConfirm={confirmStatusChange}
        onCancel={() => setStatusConfirmTarget(null)}
      />
    </div>
  );
};
