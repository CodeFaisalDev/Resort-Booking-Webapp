'use client';
import React from 'react';
import Link from 'next/link';
import {
  Activity,
  Building,
  Calendar,
  Compass,
  DollarSign,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  Layers,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  ADMIN_TAB_META,
  AdminNavGroup,
  AdminTab,
  GuestTab,
  SessionUser,
  StaffTab,
} from './types';

export interface AdminNavCounts {
  dirtyRooms?: number;
  bookingsCount?: number;
  staffCount?: number;
  deptsCount?: number;
  rolesCount?: number;
  servicesCount?: number;
  resortsCount?: number;
}

const ADMIN_GROUPS: {
  group: AdminNavGroup;
  items: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    group: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: Activity },
      { id: 'bookings', label: 'Bookings Desk', icon: Calendar },
      { id: 'rooms', label: 'Housekeeping', icon: Building },
    ],
  },
  {
    group: 'Organization',
    items: [
      { id: 'staff', label: 'Staffing', icon: Users },
      { id: 'depts', label: 'Departments', icon: Layers },
      { id: 'roles', label: 'Roles & Access', icon: ShieldCheck },
      { id: 'services', label: 'Services Catalog', icon: Sparkles },
    ],
  },
  {
    group: 'Portfolio & Ledger',
    items: [
      { id: 'resorts', label: 'Properties', icon: Compass },
      { id: 'finance', label: 'Ledgers', icon: DollarSign },
      { id: 'audits', label: 'Audits', icon: FileSpreadsheet },
    ],
  },
];

function getCountBadge(
  tabId: AdminTab,
  counts?: AdminNavCounts
): { value: number; alert?: boolean } | null {
  if (!counts) return null;
  if (tabId === 'rooms' && counts.dirtyRooms && counts.dirtyRooms > 0) {
    return { value: counts.dirtyRooms, alert: true };
  }
  if (tabId === 'bookings' && counts.bookingsCount && counts.bookingsCount > 0) {
    return { value: counts.bookingsCount };
  }
  if (tabId === 'staff' && counts.staffCount && counts.staffCount > 0) {
    return { value: counts.staffCount };
  }
  if (tabId === 'depts' && counts.deptsCount && counts.deptsCount > 0) {
    return { value: counts.deptsCount };
  }
  if (tabId === 'roles' && counts.rolesCount && counts.rolesCount > 0) {
    return { value: counts.rolesCount };
  }
  if (tabId === 'services' && counts.servicesCount && counts.servicesCount > 0) {
    return { value: counts.servicesCount };
  }
  if (tabId === 'resorts' && counts.resortsCount && counts.resortsCount > 0) {
    return { value: counts.resortsCount };
  }
  return null;
}

export function DashboardSidebarNav({
  userRole,
  activeTab,
  guestTab,
  staffTab,
  onSelectAdmin,
  onSelectGuest,
  onSelectStaff,
  isCollapsed,
  sessionUser,
  onSignOut,
  adminCounts,
}: {
  userRole: string;
  activeTab: AdminTab;
  guestTab: GuestTab;
  staffTab: StaffTab;
  onSelectAdmin: (tab: AdminTab) => void;
  onSelectGuest: (tab: GuestTab) => void;
  onSelectStaff: (tab: StaffTab) => void;
  isCollapsed: boolean;
  sessionUser?: SessionUser;
  onSignOut: () => void;
  adminCounts?: AdminNavCounts;
}) {
  return (
    <div className="flex flex-col h-full justify-between px-3 py-4 overflow-y-auto scrollbar-none">
      <div className="space-y-5">
        {userRole === 'ADMIN' ? (
          ADMIN_GROUPS.map((section) => (
            <div key={section.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#666666]">
                    {section.group}
                  </span>
                </div>
              )}
              {isCollapsed && <div className="h-px bg-white/[0.06] mx-2 my-2" />}

              <nav className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const badge = getCountBadge(item.id, adminCounts);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => onSelectAdmin(item.id)}
                      className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer group ${
                        isCollapsed ? 'justify-center px-2' : 'justify-between'
                      } ${
                        active
                          ? 'bg-gradient-to-r from-brand-accent/18 via-brand-accent/10 to-transparent text-white border border-brand-accent/30 shadow-[0_6px_18px_rgba(185,120,79,0.12)]'
                          : 'text-[#8C8C8C] hover:text-white hover:bg-white/[0.04] border border-transparent'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-accent" />
                      )}
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            active
                              ? 'text-brand-accent'
                              : 'text-[#777777] group-hover:text-white'
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="truncate font-medium tracking-[0.01em]">
                            {item.label}
                          </span>
                        )}
                      </div>
                      {!isCollapsed && badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold shrink-0 ${
                            badge.alert
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : active
                                ? 'bg-brand-accent/25 text-white'
                                : 'bg-white/[0.06] text-[#8E8E8E]'
                          }`}
                        >
                          {badge.value}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))
        ) : (
          <nav className="space-y-1">
            {userRole === 'STAFF' && (
              <>
                <button
                  type="button"
                  title="Task Queue"
                  onClick={() => onSelectStaff('queue')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    staffTab === 'queue'
                      ? 'bg-brand-accent text-white shadow-lg'
                      : 'text-[#8A8A8A] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Layers className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span>Task Queue</span>}
                </button>
                <button
                  type="button"
                  title="Operator Profile"
                  onClick={() => onSelectStaff('profile')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    staffTab === 'profile'
                      ? 'bg-brand-accent text-white shadow-lg'
                      : 'text-[#8A8A8A] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span>Operator Profile</span>}
                </button>
              </>
            )}

            {userRole !== 'STAFF' && (
              <>
                <button
                  type="button"
                  title="My Bookings"
                  onClick={() => onSelectGuest('reservations')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    guestTab === 'reservations'
                      ? 'bg-brand-accent text-white shadow-lg'
                      : 'text-[#8A8A8A] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Calendar className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span>My Bookings</span>}
                </button>
                <button
                  type="button"
                  title="Saved Resorts"
                  onClick={() => onSelectGuest('favorites')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    guestTab === 'favorites'
                      ? 'bg-brand-accent text-white shadow-lg'
                      : 'text-[#8A8A8A] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Heart className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span>Saved Resorts</span>}
                </button>
                <button
                  type="button"
                  title="Guest Profile"
                  onClick={() => onSelectGuest('profile')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    guestTab === 'profile'
                      ? 'bg-brand-accent text-white shadow-lg'
                      : 'text-[#8A8A8A] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0" />
                  {!isCollapsed && <span>Profile & Settings</span>}
                </button>
              </>
            )}
          </nav>
        )}
      </div>

      {/* Sidebar Bottom Card */}
      <div className="pt-4 border-t border-white/[0.07] space-y-2.5 mt-4">
        <Link
          href="/resorts"
          title="Open Public Site"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-[11px] font-semibold text-[#C8C4BE] hover:text-white transition-all ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-brand-accent" />
          {!isCollapsed && <span>Explore Live Site</span>}
        </Link>

        <div
          className={`flex items-center gap-2.5 p-2 rounded-xl bg-[#101010] border border-white/[0.06] ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-accent/35 to-brand-accent/10 text-brand-accent border border-brand-accent/30 flex items-center justify-center font-bold text-xs shrink-0 uppercase">
            {sessionUser?.name?.[0] || 'U'}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <span className="text-xs font-semibold text-white truncate block leading-tight">
                {sessionUser?.name || 'Administrator'}
              </span>
              <span className="text-[9px] uppercase tracking-[0.14em] text-brand-accent font-bold">
                {userRole}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          title="Sign Out"
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 text-xs font-semibold transition-all cursor-pointer ${
            isCollapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );
}

export function DashboardTopHeader({
  isAdmin,
  activeTab,
  onOpenMobileDrawer,
  onRefresh,
  isSyncing,
}: {
  isAdmin: boolean;
  activeTab: AdminTab;
  onOpenMobileDrawer: () => void;
  onRefresh: () => void;
  isSyncing?: boolean;
}) {
  const meta = ADMIN_TAB_META[activeTab];

  return (
    <header className="h-16 shrink-0 border-b border-white/[0.08] bg-[#111111]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/[0.08] text-white cursor-pointer transition-colors"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#7A7A7A]">
            <span className="text-brand-accent">
              {isAdmin ? 'Admin Console' : 'Member Workspace'}
            </span>
            {isAdmin && (
              <>
                <span>/</span>
                <span className="text-[#9E9E9E]">{meta.group}</span>
              </>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-heading text-lg sm:text-xl text-white truncate leading-tight">
              {isAdmin ? meta.label : 'Personal Portal'}
            </h1>
            {isAdmin && (
              <span className="hidden lg:inline text-[11px] text-[#7A7A7A] truncate">
                {meta.description}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isAdmin && (
          <Link
            href="/dashboard/resorts/new"
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-brand-accent/12 hover:bg-brand-accent/22 border border-brand-accent/28 text-[#E8AD86] text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Resort</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onRefresh}
          className="h-8 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-semibold text-[#D6D3CE] hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-brand-accent' : ''}`} />
          <span className="hidden sm:inline">Sync</span>
        </button>

        <div className="hidden md:flex items-center gap-1.5 h-8 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live</span>
        </div>
      </div>
    </header>
  );
}
