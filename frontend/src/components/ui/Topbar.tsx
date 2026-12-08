import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { LanguageSelector } from '../../features/i18n/LanguageContext';
import { api } from '../../services/api';
import { Bell, LogOut, Check, Menu } from 'lucide-react';

interface TopbarProps {
  onOpenMobileMenu?: () => void;
}

const ROLE_DISPLAY: Record<string, string> = {
  farmer: 'Farmer',
  laboratory: 'Testing Laboratory',
  admin: 'Administrator',
  staff: 'Agricultural Officer',
  shopkeeper: 'Shopkeeper',
};

const ROUTE_TITLES: Record<string, string> = {
  '/farmer/dashboard': 'Farmer Dashboard',
  '/farmer/fields': 'Land & Field Management',
  '/farmer/crops': 'Crop Cycles',
  '/farmer/area-change': 'Crop Loss & Active Area',
  '/farmer/applications': 'Application Timing',
  '/farmer/purchases': 'Purchase Verification',
  '/farmer/lab-requests': 'Laboratory Requests & Reports',
  '/farmer/harvest': 'Harvest Safety & PHI',
  '/farmer/listings': 'Crop Sale Listings',
  '/laboratory/dashboard': 'Laboratory Dashboard',
  '/laboratory/requests': 'Test Requests',
  '/laboratory/samples': 'Sample Custody',
  '/laboratory/reports': 'Residue Reports',
  '/staff/dashboard': 'Agricultural Officer Dashboard',
  '/staff/inspections': 'Field Verification',
  '/staff/failure-reviews': 'Crop Loss Reviews',
  '/staff/advice': 'Spray Advisory',
  '/shopkeeper/dashboard': 'Shopkeeper Dashboard',
  '/shopkeeper/inventory': 'Inventory & Stock',
  '/shopkeeper/farmer-lookup': 'Farmer Lookup',
  '/shopkeeper/sales': 'Purchase Verification & Dispatch',
  '/admin/dashboard': 'Administrator Dashboard',
  '/admin/users': 'User & Role Management',
  '/admin/verifications': 'Farmer Approvals',
  '/admin/area-approvals': 'Area Change Approvals',
  '/admin/products': 'Product Catalogue',
  '/admin/standards': 'Safety Standards',
  '/admin/audit-logs': 'Activity History',
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotifs, setShowNotifs] = useState<boolean>(false);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications?page_size=8');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (e) {
      // Ignore notification fetch errors
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const markSingleRead = async (notificationId: string) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (e) {
      // Ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/mark-all-read');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read_at: new Date().toISOString() })));
    } catch (e) {
      // Ignore
    }
  };

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  return (
    <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center space-x-3 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 shrink-0">
            {ROLE_DISPLAY[role || ''] || role}
          </span>
          <span className="text-sm font-semibold text-slate-800 truncate hidden md:inline">
            {pageTitle}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        <LanguageSelector variant="outline" />

        {/* Notification Drawer */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 relative border border-transparent hover:border-slate-200"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifs(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                  <div>
                    <span className="font-bold text-sm text-slate-900">Notifications</span>
                    <span className="ml-2 text-xs text-slate-500">({unreadCount} unread)</span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-emerald-800 hover:underline flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">No notifications right now.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.read_at && n.id) markSingleRead(n.id);
                        }}
                        className={`w-full text-left p-3 rounded-xl text-xs border transition-colors ${
                          n.read_at
                            ? 'bg-white border-slate-100 text-slate-600'
                            : 'bg-emerald-50/70 border-emerald-200/80 text-slate-900 hover:bg-emerald-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          {!n.read_at && (
                            <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="hidden sm:flex items-center space-x-2.5 border-l border-slate-200 pl-3">
          <div className="text-right hidden xl:block">
            <p className="text-xs font-semibold text-slate-800 leading-tight truncate max-w-[140px]">
              {user?.full_name}
            </p>
            <p className="text-[11px] text-slate-500 leading-tight">{user?.email || user?.phone}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-2 rounded-xl border border-slate-200 hover:border-red-200"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
