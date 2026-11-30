'use client';
import React from 'react';
import {
  Building,
  CheckCircle,
  Layers,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { DashboardTableSkeleton, RoomsBoardSkeleton } from '@/components/SkeletonLoaders';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_SELECT_CLASS,
  AdminDeleteConfirm,
  AdminEmptyState,
  AdminFilterPills,
  AdminPanel,
  AdminSearchInput,
  AdminSectionHeader,
  AdminStatCard,
  PaginationFooter,
  StatusBadge,
} from '../AdminPrimitives';
import { DepartmentItem, RoleItem, RoomItem, ServiceItem, StaffItem } from '../types';

export function AdminHousekeepingTab({
  hkRooms,
  filteredHkRoomsCount,
  paginatedHkRooms,
  hkRoomFilter,
  setHkRoomFilter,
  hkSearchQuery,
  setHkSearchQuery,
  hkPage,
  setHkPage,
  totalHkPages,
  tabLoading,
  onOpenAssignModal,
}: {
  hkRooms: RoomItem[];
  filteredHkRoomsCount: number;
  paginatedHkRooms: RoomItem[];
  hkRoomFilter: 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE';
  setHkRoomFilter: (v: 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE') => void;
  hkSearchQuery: string;
  setHkSearchQuery: (q: string) => void;
  hkPage: number;
  setHkPage: (p: number) => void;
  totalHkPages: number;
  tabLoading: boolean;
  onOpenAssignModal: (roomId?: string) => void;
}) {
  const dirtyCount = hkRooms.filter((r) => r.status === 'DIRTY').length;
  const occCount = hkRooms.filter((r) => r.status === 'OCCUPIED').length;
  const availCount = hkRooms.filter((r) => r.status === 'AVAILABLE').length;
  const maintCount = hkRooms.filter((r) => r.status === 'MAINTENANCE').length;

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-5">
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatCard
          label="Ready Suites"
          value={availCount}
          hint="Inspected and bookable"
          icon={<CheckCircle className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStatCard
          label="Occupied"
          value={occCount}
          hint="Active guest stays"
          icon={<Building className="h-4 w-4" />}
          tone="accent"
        />
        <AdminStatCard
          label="Dirty / Turnover"
          value={dirtyCount}
          hint={dirtyCount > 0 ? 'Requires housekeeping dispatch' : 'Zero backlog'}
          icon={<Sparkles className="h-4 w-4" />}
          tone="rose"
        />
        <AdminStatCard
          label="Maintenance"
          value={maintCount}
          hint="Engineering review"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
        <AdminSectionHeader
          eyebrow="Room Readiness & Turnarounds"
          title="Housekeeping & Operations"
          subtitle="Track live room cleanliness and assign staff members to specific suites"
          count={filteredHkRoomsCount}
          actions={
            <button
              type="button"
              onClick={() => onOpenAssignModal()}
              className={ADMIN_BTN_PRIMARY}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Dispatch Task</span>
            </button>
          }
        >
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <AdminSearchInput
              value={hkSearchQuery}
              onChange={(val) => {
                setHkSearchQuery(val);
                setHkPage(1);
              }}
              placeholder="Search room #, floor, category, or resort..."
              className="max-w-sm"
            />
            <AdminFilterPills
              value={hkRoomFilter}
              onChange={(val) => {
                setHkRoomFilter(val);
                setHkPage(1);
              }}
              options={[
                { value: 'ALL', label: 'All', count: hkRooms.length },
                { value: 'DIRTY', label: 'Dirty', count: dirtyCount },
                { value: 'OCCUPIED', label: 'Occupied', count: occCount },
                { value: 'MAINTENANCE', label: 'Maint', count: maintCount },
                { value: 'AVAILABLE', label: 'Ready', count: availCount },
              ]}
            />
          </div>
        </AdminSectionHeader>

        <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
          {tabLoading ? (
            <RoomsBoardSkeleton />
          ) : paginatedHkRooms.length === 0 ? (
            <AdminEmptyState
              icon={<Building className="h-5 w-5" />}
              title="No rooms match criteria"
              description="Clear the room status filter or search query to inspect the full inventory."
              onReset={() => {
                setHkSearchQuery('');
                setHkRoomFilter('ALL');
                setHkPage(1);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedHkRooms.map((r) => {
                const barAccent =
                  r.status === 'DIRTY'
                    ? 'bg-rose-400'
                    : r.status === 'MAINTENANCE'
                      ? 'bg-sky-400'
                      : r.status === 'OCCUPIED'
                        ? 'bg-brand-accent'
                        : 'bg-emerald-400';
                return (
                  <div
                    key={r.id}
                    className="relative p-4 rounded-xl bg-[#121212] border border-white/[0.08] hover:border-white/20 flex flex-col justify-between gap-4 overflow-hidden transition-all"
                  >
                    <span className={`absolute left-0 top-0 bottom-0 w-1 ${barAccent}`} />
                    <div className="pl-2 space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A7A7A] block">
                            Floor {r.floor}
                          </span>
                          <span className="font-heading text-lg text-white block truncate">
                            Room {r.roomNum}
                          </span>
                        </div>
                        <StatusBadge status={r.status} size="xs" />
                      </div>
                      <div className="pt-2 border-t border-white/[0.06] space-y-0.5 text-xs">
                        <span className="text-[#D6D3CE] font-medium block truncate">
                          {r.roomType?.name || 'Luxury Suite'}
                        </span>
                        <span className="text-[11px] text-[#7A7A7A] block truncate">
                          {r.resort?.name || 'Portfolio Property'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAssignModal(r.id)}
                      className="ml-2 h-8 px-3 rounded-lg bg-white/[0.05] hover:bg-brand-accent hover:text-white border border-white/[0.08] hover:border-brand-accent text-[#D6D3CE] text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all"
                    >
                      Assign Task
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 pb-4">
          <PaginationFooter
            currentPage={hkPage}
            totalPages={totalHkPages}
            onPageChange={setHkPage}
            totalItems={filteredHkRoomsCount}
            pageSize={12}
          />
        </div>
      </AdminPanel>
    </div>
  );
}

export function AdminStaffTab({
  staffsList,
  filteredStaffCount,
  paginatedStaff,
  staffSearchQuery,
  setStaffSearchQuery,
  staffRoleFilter,
  setStaffRoleFilter,
  staffShiftFilter,
  setStaffShiftFilter,
  staffPage,
  setStaffPage,
  totalStaffPages,
  tabLoading,
  deletingStaffId,
  setDeletingStaffId,
  actionLoadingId,
  onExecuteDeleteStaff,
  onOpenStaffModal,
}: {
  staffsList: StaffItem[];
  filteredStaffCount: number;
  paginatedStaff: StaffItem[];
  staffSearchQuery: string;
  setStaffSearchQuery: (q: string) => void;
  staffRoleFilter: string;
  setStaffRoleFilter: (r: string) => void;
  staffShiftFilter: string;
  setStaffShiftFilter: (s: string) => void;
  staffPage: number;
  setStaffPage: (p: number) => void;
  totalStaffPages: number;
  tabLoading: boolean;
  deletingStaffId: string | null;
  setDeletingStaffId: (id: string | null) => void;
  actionLoadingId: string | null;
  onExecuteDeleteStaff: (id: string) => void;
  onOpenStaffModal: () => void;
}) {
  const adminCount = staffsList.filter((s) => s.role === 'ADMIN').length;
  const dayCount = staffsList.filter((s) => s.shift === 'Day').length;
  const eveningCount = staffsList.filter((s) => s.shift !== 'Day').length;

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-5">
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatCard
          label="Active Operators"
          value={staffsList.length}
          hint="Registered staff accounts"
          icon={<Users className="h-4 w-4" />}
          tone="default"
        />
        <AdminStatCard
          label="Administrators"
          value={adminCount}
          hint="Full console access"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="accent"
        />
        <AdminStatCard
          label="Day Shift"
          value={dayCount}
          hint="07:00 – 19:00 roster"
          icon={<CheckCircle className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStatCard
          label="Night / Swing"
          value={eveningCount}
          hint="Overnight coverage"
          icon={<Building className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
        <AdminSectionHeader
          eyebrow="Workforce Directory"
          title="Staff Management"
          subtitle="Manage system operators, role authorizations, shifts, and departments"
          count={filteredStaffCount}
          actions={
            <button type="button" onClick={onOpenStaffModal} className={ADMIN_BTN_PRIMARY}>
              <Plus className="h-3.5 w-3.5" />
              <span>Register Operator</span>
            </button>
          }
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminSearchInput
              value={staffSearchQuery}
              onChange={(val) => {
                setStaffSearchQuery(val);
                setStaffPage(1);
              }}
              placeholder="Search staff name or email..."
              className="max-w-xs"
            />
            <select
              aria-label="Filter by role"
              value={staffRoleFilter}
              onChange={(e) => {
                setStaffRoleFilter(e.target.value);
                setStaffPage(1);
              }}
              className={ADMIN_SELECT_CLASS}
            >
              <option value="ALL">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="STAFF">Staff</option>
            </select>
            <select
              aria-label="Filter by shift"
              value={staffShiftFilter}
              onChange={(e) => {
                setStaffShiftFilter(e.target.value);
                setStaffPage(1);
              }}
              className={ADMIN_SELECT_CLASS}
            >
              <option value="ALL">All Shifts</option>
              <option value="Day">Day Shift</option>
              <option value="Night">Night Shift</option>
              <option value="Swing">Swing Shift</option>
            </select>
          </div>
        </AdminSectionHeader>

        <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
          {tabLoading ? (
            <DashboardTableSkeleton rows={8} cols={5} />
          ) : paginatedStaff.length === 0 ? (
            <AdminEmptyState
              icon={<Users className="h-5 w-5" />}
              title="No operators matched"
              description="Reset your staff search query, role, or shift dropdown filters."
              onReset={() => {
                setStaffSearchQuery('');
                setStaffRoleFilter('ALL');
                setStaffShiftFilter('ALL');
                setStaffPage(1);
              }}
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {paginatedStaff.map((s) => {
                  const displayName = s.fullName || s.name || 'Operator';
                  return (
                    <div
                      key={s.id}
                      className="p-4 rounded-xl bg-[#121212] border border-white/[0.07] space-y-3 text-xs"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-brand-accent/15 text-brand-accent flex items-center justify-center font-bold uppercase shrink-0">
                            {displayName[0]}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-white block truncate">
                              {displayName}
                            </span>
                            <span className="text-[11px] text-[#7E7E7E] block truncate">
                              {s.email}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={s.role} size="xs" />
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/[0.06] text-[#A0A0A0]">
                        <span>
                          {s.department?.name || 'Operations'} &bull;{' '}
                          <span className="text-white">{s.shift}</span>
                        </span>
                        <AdminDeleteConfirm
                          isConfirming={deletingStaffId === s.id}
                          loading={actionLoadingId === s.id}
                          onRequestConfirm={() => setDeletingStaffId(s.id)}
                          onConfirm={() => onExecuteDeleteStaff(s.id)}
                          onCancel={() => setDeletingStaffId(null)}
                          size="xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[660px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#7F7F7F] text-[10px] uppercase tracking-[0.14em] font-bold sticky top-0 bg-[#181818] z-10">
                      <th className="pb-3.5">Operator Profile</th>
                      <th className="pb-3.5 px-3">Department</th>
                      <th className="pb-3.5 px-3">Shift Schedule</th>
                      <th className="pb-3.5 px-3">Role</th>
                      <th className="pb-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#A0A0A0] divide-y divide-white/[0.06]">
                    {paginatedStaff.map((s) => {
                      const displayName = s.fullName || s.name || 'Operator';
                      return (
                        <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-brand-accent/12 border border-brand-accent/20 text-brand-accent flex items-center justify-center font-bold uppercase shrink-0">
                                {displayName[0]}
                              </div>
                              <div>
                                <span className="font-semibold text-white block">{displayName}</span>
                                <span className="text-[11px] text-[#7E7E7E] block">{s.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-white font-medium">
                            {s.department?.name || 'Operations'}
                          </td>
                          <td className="py-3.5 px-3">
                            <StatusBadge status={s.shift} size="xs" />
                          </td>
                          <td className="py-3.5 px-3">
                            <StatusBadge status={s.role} size="xs" />
                          </td>
                          <td className="py-3.5 text-right">
                            <AdminDeleteConfirm
                              isConfirming={deletingStaffId === s.id}
                              loading={actionLoadingId === s.id}
                              onRequestConfirm={() => setDeletingStaffId(s.id)}
                              onConfirm={() => onExecuteDeleteStaff(s.id)}
                              onCancel={() => setDeletingStaffId(null)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="px-5 sm:px-6 pb-4">
          <PaginationFooter
            currentPage={staffPage}
            totalPages={totalStaffPages}
            onPageChange={setStaffPage}
            totalItems={filteredStaffCount}
            pageSize={8}
          />
        </div>
      </AdminPanel>
    </div>
  );
}

export function AdminRolesTab({
  rolesList,
  tabLoading,
  deletingRoleId,
  setDeletingRoleId,
  actionLoadingId,
  onDeleteRole,
  onOpenRoleModal,
}: {
  rolesList: RoleItem[];
  tabLoading: boolean;
  deletingRoleId: string | null;
  setDeletingRoleId: (id: string | null) => void;
  actionLoadingId: string | null;
  onDeleteRole: (id: string) => void;
  onOpenRoleModal: () => void;
}) {
  return (
    <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
      <AdminSectionHeader
        eyebrow="Security & RBAC Matrix"
        title="Roles & Access Control"
        subtitle="Manage permission tiers for administrative directors and operational staff"
        count={rolesList.length}
        actions={
          <button type="button" onClick={onOpenRoleModal} className={ADMIN_BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Create Role</span>
          </button>
        }
      />

      <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-5">
        {tabLoading ? (
          <DashboardTableSkeleton rows={6} cols={3} />
        ) : rolesList.length === 0 ? (
          <AdminEmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title="No roles configured"
            description="Create a custom role to define granular workspace permissions."
            action={
              <button type="button" onClick={onOpenRoleModal} className={ADMIN_BTN_PRIMARY}>
                <Plus className="h-3.5 w-3.5" />
                <span>Create First Role</span>
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rolesList.map((role) => {
              const isCore = role.name === 'ADMIN' || role.name === 'STAFF';
              return (
                <div
                  key={role.id}
                  className="p-5 rounded-xl bg-[#121212] border border-white/[0.08] hover:border-white/15 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                            isCore
                              ? 'bg-brand-accent/15 border-brand-accent/30 text-brand-accent'
                              : 'bg-white/[0.04] border-white/10 text-[#D6D3CE]'
                          }`}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-heading text-base font-bold text-white block truncate">
                            {role.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#7A7A7A]">
                            {role.staffCount || 0} assigned staff
                          </span>
                        </div>
                      </div>
                      {isCore && (
                        <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[9px] font-bold uppercase tracking-wider text-[#A0A0A0] shrink-0">
                          System
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#9A9A9A] leading-relaxed">
                      {role.description || 'Custom access profile with scoped modules.'}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(role.permissions || []).map((perm) => (
                        <span
                          key={perm}
                          className="text-[9px] font-mono font-semibold uppercase tracking-wider px-2 py-1 rounded-md bg-brand-accent/10 border border-brand-accent/20 text-[#E8AD86]"
                        >
                          {perm.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex justify-between items-center text-[11px] min-h-[34px]">
                    <span className="text-[#7A7A7A]">
                      {isCore ? 'Protected system policy' : 'Custom policy'}
                    </span>
                    {!isCore && (
                      <AdminDeleteConfirm
                        isConfirming={deletingRoleId === role.id}
                        loading={actionLoadingId === role.id}
                        onRequestConfirm={() => setDeletingRoleId(role.id)}
                        onConfirm={() => onDeleteRole(role.id)}
                        onCancel={() => setDeletingRoleId(null)}
                        size="xs"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminPanel>
  );
}

export function AdminDeptsTab({
  depts,
  filteredDeptsCount,
  paginatedDepts,
  deptSearchQuery,
  setDeptSearchQuery,
  deptPage,
  setDeptPage,
  totalDeptPages,
  tabLoading,
  deletingDeptId,
  setDeletingDeptId,
  actionLoadingId,
  onExecuteDeleteDept,
  onOpenDeptModal,
}: {
  depts: DepartmentItem[];
  filteredDeptsCount: number;
  paginatedDepts: DepartmentItem[];
  deptSearchQuery: string;
  setDeptSearchQuery: (q: string) => void;
  deptPage: number;
  setDeptPage: (p: number) => void;
  totalDeptPages: number;
  tabLoading: boolean;
  deletingDeptId: string | null;
  setDeletingDeptId: (id: string | null) => void;
  actionLoadingId: string | null;
  onExecuteDeleteDept: (id: string) => void;
  onOpenDeptModal: () => void;
}) {
  return (
    <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
      <AdminSectionHeader
        eyebrow="Organizational Units"
        title="Departments"
        subtitle="Supervise functional hospitalities, leads, and departmental staff capacity"
        count={filteredDeptsCount}
        actions={
          <button type="button" onClick={onOpenDeptModal} className={ADMIN_BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Create Department</span>
          </button>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminSearchInput
            value={deptSearchQuery}
            onChange={(val) => {
              setDeptSearchQuery(val);
              setDeptPage(1);
            }}
            placeholder="Search department title or lead..."
            className="max-w-xs"
          />
          <span className="text-[11px] font-mono text-[#7E7E7E]">
            {depts.length} active unit{depts.length === 1 ? '' : 's'}
          </span>
        </div>
      </AdminSectionHeader>

      <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
        {tabLoading ? (
          <DashboardTableSkeleton rows={6} cols={4} />
        ) : paginatedDepts.length === 0 ? (
          <AdminEmptyState
            icon={<Layers className="h-5 w-5" />}
            title="No departments found"
            description="Adjust your department search query or establish a new department unit."
            onReset={
              deptSearchQuery
                ? () => {
                    setDeptSearchQuery('');
                    setDeptPage(1);
                  }
                : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {paginatedDepts.map((d) => {
                const count = d._count?.staff ?? d.staffs?.length ?? 0;
                return (
                  <div
                    key={d.id}
                    className="p-4 rounded-xl bg-[#121212] border border-white/[0.07] space-y-2.5 text-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-semibold text-white block">{d.name}</span>
                        <span className="text-[11px] text-[#7E7E7E]">Lead: {d.managerName}</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-accent/12 border border-brand-accent/25 text-[#E8AD86] font-mono text-[10px] font-bold">
                        {count} staff
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/[0.06] flex justify-end">
                      <AdminDeleteConfirm
                        isConfirming={deletingDeptId === d.id}
                        loading={actionLoadingId === d.id}
                        onRequestConfirm={() => setDeletingDeptId(d.id)}
                        onConfirm={() => onExecuteDeleteDept(d.id)}
                        onCancel={() => setDeletingDeptId(null)}
                        size="xs"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#7F7F7F] text-[10px] uppercase tracking-[0.14em] font-bold sticky top-0 bg-[#181818] z-10">
                    <th className="pb-3.5">Department</th>
                    <th className="pb-3.5 px-3">Department Lead</th>
                    <th className="pb-3.5 px-3">Active Roster</th>
                    <th className="pb-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-[#A0A0A0] divide-y divide-white/[0.06]">
                  {paginatedDepts.map((d) => {
                    const count = d._count?.staff ?? d.staffs?.length ?? 0;
                    return (
                      <tr key={d.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 font-semibold text-white">{d.name}</td>
                        <td className="py-3.5 px-3 text-[#D6D3CE]">{d.managerName}</td>
                        <td className="py-3.5 px-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-accent/12 border border-brand-accent/20 text-[#E8AD86] font-mono text-[11px] font-bold">
                            {count} Active
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <AdminDeleteConfirm
                            isConfirming={deletingDeptId === d.id}
                            loading={actionLoadingId === d.id}
                            onRequestConfirm={() => setDeletingDeptId(d.id)}
                            onConfirm={() => onExecuteDeleteDept(d.id)}
                            onCancel={() => setDeletingDeptId(null)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="px-5 sm:px-6 pb-4">
        <PaginationFooter
          currentPage={deptPage}
          totalPages={totalDeptPages}
          onPageChange={setDeptPage}
          totalItems={filteredDeptsCount}
          pageSize={8}
        />
      </div>
    </AdminPanel>
  );
}

export function AdminServicesTab({
  servicesList,
  filteredServicesCount,
  paginatedServices,
  serviceSearchQuery,
  setServiceSearchQuery,
  servicePage,
  setServicePage,
  totalServicePages,
  tabLoading,
  deletingServiceId,
  setDeletingServiceId,
  actionLoadingId,
  onDeleteService,
  onOpenServiceModal,
}: {
  servicesList: ServiceItem[];
  filteredServicesCount: number;
  paginatedServices: ServiceItem[];
  serviceSearchQuery: string;
  setServiceSearchQuery: (q: string) => void;
  servicePage: number;
  setServicePage: (p: number) => void;
  totalServicePages: number;
  tabLoading: boolean;
  deletingServiceId: string | null;
  setDeletingServiceId: (id: string | null) => void;
  actionLoadingId: string | null;
  onDeleteService: (id: string) => void;
  onOpenServiceModal: () => void;
}) {
  const avgPrice = servicesList.length
    ? servicesList.reduce((acc, s) => acc + Number(s.price || 0), 0) / servicesList.length
    : 0;

  return (
    <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
      <AdminSectionHeader
        eyebrow="Guest Experiences & Concierge"
        title="Services Catalog"
        subtitle="Manage luxury add-ons, wellness rituals, airport transfers, and bespoke pricing"
        count={filteredServicesCount}
        actions={
          <button type="button" onClick={onOpenServiceModal} className={ADMIN_BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Service</span>
          </button>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminSearchInput
            value={serviceSearchQuery}
            onChange={(val) => {
              setServiceSearchQuery(val);
              setServicePage(1);
            }}
            placeholder="Search service name, category, or specialist..."
            className="max-w-xs"
          />
          <span className="text-[11px] font-mono text-[#7E7E7E]">
            Catalog Avg: <strong className="text-brand-accent">${avgPrice.toFixed(0)}</strong>
          </span>
        </div>
      </AdminSectionHeader>

      <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
        {tabLoading ? (
          <DashboardTableSkeleton rows={8} cols={5} />
        ) : paginatedServices.length === 0 ? (
          <AdminEmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="No services matched"
            description="Clear your filter term or add a new luxury concierge offering."
            onReset={
              serviceSearchQuery
                ? () => {
                    setServiceSearchQuery('');
                    setServicePage(1);
                  }
                : undefined
            }
          />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {paginatedServices.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl bg-[#121212] border border-white/[0.07] space-y-2.5 text-xs"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-semibold text-white block">{s.name}</span>
                      <span className="text-[11px] text-[#7E7E7E]">{s.category}</span>
                    </div>
                    <span className="font-bold text-brand-accent font-mono">
                      ${Number(s.price).toFixed(0)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/[0.06] flex justify-between items-center text-[11px] text-[#8A8A8A]">
                    <span>Specialist: {s.staffName || 'Concierge'}</span>
                    <AdminDeleteConfirm
                      isConfirming={deletingServiceId === s.id}
                      loading={actionLoadingId === s.id}
                      onRequestConfirm={() => setDeletingServiceId(s.id)}
                      onConfirm={() => onDeleteService(s.id)}
                      onCancel={() => setDeletingServiceId(null)}
                      size="xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#7F7F7F] text-[10px] uppercase tracking-[0.14em] font-bold sticky top-0 bg-[#181818] z-10">
                    <th className="pb-3.5">Service Name</th>
                    <th className="pb-3.5 px-3">Category</th>
                    <th className="pb-3.5 px-3">Unit Rate</th>
                    <th className="pb-3.5 px-3">Lead Specialist</th>
                    <th className="pb-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-[#A0A0A0] divide-y divide-white/[0.06]">
                  {paginatedServices.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 font-semibold text-white">{s.name}</td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10px] font-semibold text-[#D6D3CE]">
                          {s.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-brand-accent font-mono tabular-nums">
                        ${Number(s.price).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-[#8E8E8E]">
                        {s.staffName || 'Concierge Desk'}
                      </td>
                      <td className="py-3.5 text-right">
                        <AdminDeleteConfirm
                          isConfirming={deletingServiceId === s.id}
                          loading={actionLoadingId === s.id}
                          onRequestConfirm={() => setDeletingServiceId(s.id)}
                          onConfirm={() => onDeleteService(s.id)}
                          onCancel={() => setDeletingServiceId(null)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="px-5 sm:px-6 pb-4">
        <PaginationFooter
          currentPage={servicePage}
          totalPages={totalServicePages}
          onPageChange={setServicePage}
          totalItems={filteredServicesCount}
          pageSize={8}
        />
      </div>
    </AdminPanel>
  );
}
