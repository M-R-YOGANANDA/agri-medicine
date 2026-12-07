import React from 'react';
import { NavLink } from 'react-router-dom';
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
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { role } = useAuth();

  const farmerNav = [
    { name: 'Dashboard', to: '/farmer/dashboard', icon: LayoutDashboard },
    { name: 'Farms & Fields', to: '/farmer/fields', icon: MapPin },
    { name: 'Crop Cycles', to: '/farmer/crops', icon: Sprout },
    { name: 'Report Crop Failure', to: '/farmer/area-change', icon: AlertTriangle },
    { name: 'Application Plans', to: '/farmer/applications', icon: ClipboardList },
    { name: 'Product Purchases', to: '/farmer/purchases', icon: ShoppingBag },
    { name: 'Lab Requests', to: '/farmer/lab-requests', icon: FlaskConical },
    { name: 'Harvest Tracking', to: '/farmer/harvest', icon: Calendar },
    { name: 'Crop Sale Listings', to: '/farmer/listings', icon: TrendingUp },
  ];

  const labNav = [
    { name: 'Dashboard', to: '/laboratory/dashboard', icon: LayoutDashboard },
    { name: 'Testing Requests', to: '/laboratory/requests', icon: FlaskConical },
    { name: 'Samples & Custody', to: '/laboratory/samples', icon: ClipboardList },
    { name: 'Reports & Advice', to: '/laboratory/reports', icon: FileCheck },
  ];

  const adminNav = [
    { name: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'User Management', to: '/admin/users', icon: Users },
    { name: 'Farmer Verifications', to: '/admin/verifications', icon: ShieldCheck },
    { name: 'Area Change Approvals', to: '/admin/area-approvals', icon: AlertTriangle },
    { name: 'Product Catalogue', to: '/admin/products', icon: Store },
    { name: 'Agri Standards', to: '/admin/standards', icon: BookOpen },
    { name: 'Audit Logs', to: '/admin/audit-logs', icon: History },
  ];

  const staffNav = [
    { name: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
    { name: 'Field Inspections', to: '/staff/inspections', icon: MapPin },
    { name: 'Failure Verification', to: '/staff/failure-reviews', icon: AlertTriangle },
    { name: 'Agricultural Advice', to: '/staff/advice', icon: BookOpen },
  ];

  const shopNav = [
    { name: 'Dashboard', to: '/shopkeeper/dashboard', icon: LayoutDashboard },
    { name: 'Inventory & Stock', to: '/shopkeeper/inventory', icon: Store },
    { name: 'Farmer Lookup', to: '/shopkeeper/farmer-lookup', icon: Users },
    { name: 'Register Sale', to: '/shopkeeper/sales', icon: ShoppingBag },
  ];

  let items = farmerNav;
  if (role === 'laboratory') items = labNav;
  else if (role === 'admin') items = adminNav;
  else if (role === 'staff') items = staffNav;
  else if (role === 'shopkeeper') items = shopNav;

  return (
    <aside className="w-64 bg-agri-dark text-white flex flex-col shrink-0 min-h-screen">
      <div className="p-5 border-b border-emerald-900/40 flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-agri-primary flex items-center justify-center font-bold text-white shadow-inner">
          <Sprout className="w-5 h-5 text-emerald-200" />
        </div>
        <div>
          <span className="font-bold text-base tracking-tight block leading-tight">AgriSmart</span>
          <span className="text-[10px] text-emerald-300 uppercase tracking-widest font-semibold">{role} Portal</span>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-agri-primary text-white font-semibold shadow-sm'
                  : 'text-emerald-100/80 hover:bg-emerald-900/40 hover:text-white'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-emerald-900/40 bg-emerald-950/40">
        <div className="text-xs text-emerald-300/70 text-center">
          Smart Pesticide & Fertilizer Management System v1.0
        </div>
      </div>
    </aside>
  );
};

