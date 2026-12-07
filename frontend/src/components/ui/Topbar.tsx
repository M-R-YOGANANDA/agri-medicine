import React, { useState, useEffect } from 'react';
import { useAuth } from '../../features/auth/AuthContext';
import { LanguageSelector } from '../../features/i18n/LanguageContext';
import { api } from '../../services/api';
import { Bell, LogOut, User as UserIcon, Check } from 'lucide-react';

export const Topbar: React.FC = () => {
  const { user, role, logout } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showNotifs, setShowNotifs] = useState<boolean>(false);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications?page_size=5');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (e) {
      // Ignore notification fetch errors
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // 1 min poll
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    try {
      await api.post('/notifications/mark-all-read');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read_at: new Date().toISOString() })));
    } catch (e) {
      // Ignore
    }
  };

  return (
    <header className="h-16 bg-white border-b border-agri-border px-6 flex items-center justify-between shadow-xs sticky top-0 z-20">
      <div className="flex items-center space-x-3">
        <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-agri-primary border border-emerald-200">
          {role}
        </span>
        <span className="text-sm font-medium text-agri-muted hidden sm:inline">
          {user?.full_name}
        </span>
      </div>

      <div className="flex items-center space-x-4">
        {/* Language Selector */}
        <LanguageSelector variant="outline" />

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="p-2 rounded-lg text-agri-muted hover:text-agri-dark hover:bg-agri-bg relative transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-agri-error text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-agri-border p-3 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-agri-border">
                <span className="font-semibold text-sm text-agri-dark">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-agri-primary hover:underline flex items-center space-x-1"
                  >
                    <Check className="w-3 h-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-xs text-agri-muted text-center py-4">No recent notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-lg text-xs border ${
                        n.read_at ? 'bg-white border-transparent' : 'bg-agri-surface border-agri-border'
                      }`}
                    >
                      <p className="font-semibold text-agri-text">{n.title}</p>
                      <p className="text-agri-muted mt-0.5">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User profile & Logout */}
        <div className="flex items-center space-x-3 border-l border-agri-border pl-4">
          <div className="w-8 h-8 rounded-full bg-agri-bg border border-emerald-300 flex items-center justify-center text-agri-primary font-bold text-xs">
            <UserIcon className="w-4 h-4" />
          </div>
          <button
            onClick={() => logout()}
            className="flex items-center space-x-1.5 text-xs font-medium text-agri-muted hover:text-agri-error p-1.5 rounded-lg transition-colors"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

