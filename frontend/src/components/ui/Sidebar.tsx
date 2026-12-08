import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import {
  LayoutDashboard,
  Sprout,
  MapPin,
  AlertTriangle,
  ShoppingBag,
  FlaskConical,
  Calendar,
  Store,
  Users,
  ShieldCheck,
  FileCheck,
  ClipboardList,
  BookOpen,
  History,
  TrendingUp,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  LucideIcon,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItem {
  name: string;
  to: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const ROLE_LABELS: Record<string, string> = {
  farmer: 'Farmer Workspace',
  laboratory: 'Laboratory Workspace',
  admin: 'Admin Workspace',
  staff: 'Officer Workspace',
  shopkeeper: 'Retail Workspace',
};

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { user, role, logout } = useAuth();

  const farmerGroups: NavGroup[] = [
    {
      label: 'Workspace',
      items: [{ name: 'Overview', to: '/farmer/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Farm & Crops',
      items: [
        { name: 'Land Details', to: '/farmer/fields', icon: MapPin },
        { name: 'Crop Details', to: '/farmer/crops', icon: Sprout },
        { name: 'Crop Loss', to: '/farmer/area-change', icon: AlertTriangle },
      ],
    },
    {
      label: 'Timing & Inputs',
      items: [
        { name: 'Application Timing', to: '/farmer/applications', icon: ClipboardList },
        { name: 'Purchase Verification', to: '/farmer/purchases', icon: ShoppingBag },
      ],
    },
    {
      label: 'Testing & Harvest',
      items: [
        { name: 'Lab Reports', to: '/farmer/lab-requests', icon: FlaskConical },
        { name: 'Harvest Safety', to: '/farmer/harvest', icon: Calendar },
        { name: 'Crop Listings', to: '/farmer/listings', icon: TrendingUp },
      ],
    },
  ];

  const labGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ name: 'Dashboard', to: '/laboratory/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Laboratory Workflow',
      items: [
        { name: 'Test Requests', to: '/laboratory/requests', icon: FlaskConical },
        { name: 'Sample Custody', to: '/laboratory/samples', icon: ClipboardList },
        { name: 'Residue Reports', to: '/laboratory/reports', icon: FileCheck },
      ],
    },
  ];

  const adminGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ name: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Governance & Approvals',
      items: [
        { name: 'Users', to: '/admin/users', icon: Users },
        { name: 'Farmer Approvals', to: '/admin/verifications', icon: ShieldCheck },
        { name: 'Area Approvals', to: '/admin/area-approvals', icon: AlertTriangle },
      ],
    },
    {
      label: 'Registry & Audit',
      items: [
        { name: 'Product Catalogue', to: '/admin/products', icon: Store },
        { name: 'Safety Standards', to: '/admin/standards', icon: BookOpen },
        { name: 'Activity History', to: '/admin/audit-logs', icon: History },
      ],
    },
  ];

  const staffGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ name: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Field Operations',
      items: [
        { name: 'Field Verification', to: '/staff/inspections', icon: MapPin },
        { name: 'Crop Loss Reviews', to: '/staff/failure-reviews', icon: AlertTriangle },
        { name: 'Spray Advisory', to: '/staff/advice', icon: BookOpen },
      ],
    },
  ];

  const shopGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [{ name: 'Dashboard', to: '/shopkeeper/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Retail & Verification',
      items: [
        { name: 'Purchase Verification', to: '/shopkeeper/sales', icon: ShoppingBag },
        { name: 'Farmer Lookup', to: '/shopkeeper/farmer-lookup', icon: Users },
        { name: 'Inventory & Stock', to: '/shopkeeper/inventory', icon: Store },
      ],
    },
  ];

  let groups = farmerGroups;
  if (role === 'laboratory') groups = labGroups;
  else if (role === 'admin') groups = adminGroups;
  else if (role === 'staff') groups = staffGroups;
  else if (role === 'shopkeeper') groups = shopGroups;

  const initials = (user?.full_name || role || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderContent = (isCompact: boolean) => (
    <div
      className={`${
        isCompact ? 'w-[76px]' : 'w-64'
      } bg-[#0F3D19] text-white flex flex-col h-full transition-all duration-200 border-r border-emerald-950/60`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <Link
          to="/"
          onClick={onCloseMobile}
          className={`flex items-center ${isCompact ? 'justify-center w-full' : 'space-x-2.5 min-w-0'}`}
          title="AgriSafe Home"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-700/80 border border-white/15 flex items-center justify-center shrink-0">
            <Sprout className="w-5 h-5 text-emerald-200" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <span className="font-bold text-base tracking-tight block leading-none">AgriSafe</span>
              <span className="text-[11px] text-emerald-200/75 font-medium block mt-0.5 truncate">
                {ROLE_LABELS[role || ''] || 'Portal'}
              </span>
            </div>
          )}
        </Link>

        {!isCompact && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-emerald-200/75 hover:text-white hover:bg-white/10"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-emerald-200 hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {isCompact && onToggleCollapse && (
        <div className="hidden lg:flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-2 rounded-lg text-emerald-200/80 hover:text-white hover:bg-white/10"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grouped Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.label} className="space-y-1">
            {!isCompact && (
              <div className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-emerald-200/60">
                {group.label}
              </div>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={isCompact ? item.name : undefined}
                className={({ isActive }) =>
                  `flex items-center ${
                    isCompact ? 'justify-center px-2 py-2.5' : 'space-x-3 px-3 py-2.5'
                  } rounded-xl text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-700 text-white font-semibold shadow-sm border border-white/15'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-[18px] h-[18px] shrink-0" />
                {!isCompact && <span className="truncate">{item.name}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="p-3 border-t border-white/10 bg-black/15 shrink-0">
        {isCompact ? (
          <button
            type="button"
            onClick={() => logout()}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-full flex justify-center p-2.5 rounded-xl text-emerald-100/80 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {user?.full_name || 'Signed User'}
                </p>
                <p className="text-[11px] text-emerald-200/75 capitalize truncate">
                  {role === 'staff' ? 'Agricultural Officer' : role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-lg text-emerald-200/80 hover:text-white hover:bg-white/10 shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex shrink-0 sticky top-0 h-screen">
        {renderContent(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex h-full shadow-2xl">
            {renderContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
