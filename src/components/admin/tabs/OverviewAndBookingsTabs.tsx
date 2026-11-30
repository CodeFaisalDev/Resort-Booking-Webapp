'use client';
import React from 'react';
import Link from 'next/link';
import {
  Activity,
  Building,
  Calendar,
  CheckCircle,
  Compass,
  DollarSign,
  Eye,
  FileSpreadsheet,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DashboardTableSkeleton } from '@/components/SkeletonLoaders';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_SELECT_CLASS,
  AdminEmptyState,
  AdminFilterPills,
  AdminPanel,
  AdminSearchInput,
  AdminSectionHeader,
  AdminStatCard,
  PaginationFooter,
  StatusBadge,
} from '../AdminPrimitives';
import { AdminOverviewData, AdminTab, ReservationItem, RoomItem } from '../types';

export function AdminOverviewTab({
  adminData,
  occupancyPct,
  uniqueResortsInRooms,
  overviewResortFilter,
  setOverviewResortFilter,
  overviewRoomFilter,
  setOverviewRoomFilter,
  overviewRoomSearch,
  setOverviewRoomSearch,
  overviewRoomPage,
  setOverviewRoomPage,
  totalOverviewRoomPages,
  paginatedOverviewRooms,
  filteredOverviewRoomsCount,
  onNavigateTab,
  onDispatchRoomTask,
}: {
  adminData: AdminOverviewData | null;
  occupancyPct: number;
  uniqueResortsInRooms: { id: string; name: string }[];
  overviewResortFilter: string;
  setOverviewResortFilter: (v: string) => void;
  overviewRoomFilter: 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE';
  setOverviewRoomFilter: (
    v: 'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE'
  ) => void;
  overviewRoomSearch: string;
  setOverviewRoomSearch: (v: string) => void;
  overviewRoomPage: number;
  setOverviewRoomPage: (p: number) => void;
  totalOverviewRoomPages: number;
  paginatedOverviewRooms: RoomItem[];
  filteredOverviewRoomsCount: number;
  onNavigateTab: (tab: AdminTab) => void;
  onDispatchRoomTask: (roomId: string) => void;
}) {
  const stats = adminData?.stats;
  const totalRooms = stats?.totalRooms || 0;
  const availCount = stats?.availableRooms || 0;
  const occCount = stats?.occupiedRooms || 0;
  const dirtyCount = stats?.dirtyRooms || 0;
  const maintCount = stats?.maintenanceRooms || 0;

  const pctOf = (n: number) => (totalRooms > 0 ? Math.round((n / totalRooms) * 100) : 0);

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-5">
      {/* KPI Stat Strip */}
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <AdminStatCard
          label="Total Inventory"
          value={totalRooms}
          hint={`${availCount} ready for check-in`}
          icon={<Building className="h-4 w-4" />}
          tone="default"
        />
        <AdminStatCard
          label="Occupied Suites"
          value={occCount}
          hint={`${occupancyPct}% live occupancy`}
          icon={<CheckCircle className="h-4 w-4" />}
          tone="accent"
          barPct={occupancyPct}
        />
        <AdminStatCard
          label="Needs Turnover"
          value={dirtyCount}
          hint={dirtyCount > 0 ? 'Dispatch housekeeping' : 'All suites clean'}
          icon={<Sparkles className="h-4 w-4" />}
          tone="rose"
        />
        <AdminStatCard
          label="Maintenance"
          value={maintCount}
          hint="Engineering hold"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStatCard
          label="Gross Revenue"
          value={`$${Number(stats?.totalRevenue || 0).toLocaleString()}`}
          hint="Settled portfolio total"
          icon={<DollarSign className="h-4 w-4" />}
          tone="emerald"
        />
      </div>

      {/* Portfolio Pulse Strip */}
      <AdminPanel className="shrink-0 px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em] text-[#8A8A8A]">
              Suite Status Distribution
            </span>
            <div className="hidden sm:flex items-center gap-3 text-[10px] font-mono text-[#A0A0A0]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Ready {pctOf(availCount)}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-brand-accent" />
                Occupied {pctOf(occCount)}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                Dirty {pctOf(dirtyCount)}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                Maint {pctOf(maintCount)}%
              </span>
            </div>
          </div>
          <div className="h-2 w-full rounded-full bg-[#101010] border border-white/[0.06] overflow-hidden flex">
            {availCount > 0 && (
              <div
                style={{ width: `${(availCount / Math.max(1, totalRooms)) * 100}%` }}
                className="bg-emerald-400/90 h-full transition-all duration-500"
              />
            )}
            {occCount > 0 && (
              <div
                style={{ width: `${(occCount / Math.max(1, totalRooms)) * 100}%` }}
                className="bg-brand-accent h-full transition-all duration-500"
              />
            )}
            {dirtyCount > 0 && (
              <div
                style={{ width: `${(dirtyCount / Math.max(1, totalRooms)) * 100}%` }}
                className="bg-rose-400/90 h-full transition-all duration-500"
              />
            )}
            {maintCount > 0 && (
              <div
                style={{ width: `${(maintCount / Math.max(1, totalRooms)) * 100}%` }}
                className="bg-sky-400/90 h-full transition-all duration-500"
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className={ADMIN_BTN_SECONDARY}
          >
            <Calendar className="h-3.5 w-3.5 text-brand-accent" />
            <span>Bookings Desk</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('rooms')}
            className={ADMIN_BTN_SECONDARY}
          >
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span>Housekeeping</span>
          </button>
          <Link href="/dashboard/resorts/new" className={ADMIN_BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Resort</span>
          </Link>
        </div>
      </AdminPanel>

      {/* Interactive Rooms Board */}
      <AdminPanel className="p-5 sm:p-6 flex flex-col flex-1 min-h-0 md:overflow-hidden">
        <div className="shrink-0 pb-4 border-b border-white/[0.07] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-accent block">
                Live Telemetry
              </span>
              <h2 className="font-heading text-xl text-white">Interactive Rooms Board</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AdminSearchInput
                value={overviewRoomSearch}
                onChange={(val) => {
                  setOverviewRoomSearch(val);
                  setOverviewRoomPage(1);
                }}
                placeholder="Search suite #, type, resort..."
                className="w-full sm:w-52 min-w-[180px]"
              />
              <select
                aria-label="Filter by resort"
                value={overviewResortFilter}
                onChange={(e) => {
                  setOverviewResortFilter(e.target.value);
                  setOverviewRoomPage(1);
                }}
                className={`${ADMIN_SELECT_CLASS} max-w-[180px]`}
              >
                <option value="ALL">All Resorts</option>
                {uniqueResortsInRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AdminFilterPills
            value={overviewRoomFilter}
            onChange={(val) => {
              setOverviewRoomFilter(val);
              setOverviewRoomPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Rooms', count: totalRooms },
              { value: 'AVAILABLE', label: 'Available', count: availCount },
              { value: 'OCCUPIED', label: 'Occupied', count: occCount },
              { value: 'DIRTY', label: 'Dirty', count: dirtyCount },
              { value: 'MAINTENANCE', label: 'Maintenance', count: maintCount },
            ]}
          />
        </div>

        <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
          {paginatedOverviewRooms.length === 0 ? (
            <AdminEmptyState
              icon={<Building className="h-5 w-5" />}
              title="No matching rooms"
              description="No rooms match your active search term, resort selection, or status filter."
              onReset={() => {
                setOverviewRoomSearch('');
                setOverviewResortFilter('ALL');
                setOverviewRoomFilter('ALL');
                setOverviewRoomPage(1);
              }}
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {paginatedOverviewRooms.map((r) => {
                const statusBar =
                  r.status === 'AVAILABLE'
                    ? 'bg-emerald-400'
                    : r.status === 'OCCUPIED'
                      ? 'bg-brand-accent'
                      : r.status === 'DIRTY'
                        ? 'bg-rose-400'
                        : 'bg-sky-400';

                const cardBorder =
                  r.status === 'AVAILABLE'
                    ? 'border-emerald-500/25 hover:border-emerald-500/50'
                    : r.status === 'OCCUPIED'
                      ? 'border-brand-accent/30 hover:border-brand-accent/60'
                      : r.status === 'DIRTY'
                        ? 'border-rose-500/35 hover:border-rose-500/60'
                        : 'border-sky-500/30 hover:border-sky-500/55';

                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onDispatchRoomTask(r.id)}
                    title={`Dispatch task for Room ${r.roomNum} (${r.status})`}
                    className={`relative text-left p-3.5 rounded-xl bg-[#121212] border transition-all hover:-translate-y-0.5 cursor-pointer group overflow-hidden ${cardBorder}`}
                  >
                    <span className={`absolute left-0 top-0 bottom-0 w-1 ${statusBar}`} />
                    <div className="pl-1.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-[#7A7A7A]">
                          F-{r.floor}
                        </span>
                        <span className="text-[8px] font-bold uppercase tracking-wider text-[#A0A0A0] group-hover:text-brand-accent transition-colors">
                          {r.status === 'AVAILABLE' ? 'READY' : r.status.slice(0, 5)}
                        </span>
                      </div>
                      <span className="text-lg font-bold text-white block font-mono leading-none">
                        {r.roomNum}
                      </span>
                      <span className="text-[10px] text-[#A0A0A0] block truncate">
                        {r.roomType?.name || 'Suite'}
                      </span>
                      <span className="text-[9px] text-[#666666] block truncate">
                        {r.resort?.name || 'Destination'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <PaginationFooter
          currentPage={overviewRoomPage}
          totalPages={totalOverviewRoomPages}
          onPageChange={setOverviewRoomPage}
          totalItems={filteredOverviewRoomsCount}
          pageSize={16}
        />
      </AdminPanel>
    </div>
  );
}

export function AdminBookingsTab({
  adminBookings,
  filteredBookingsCount,
  paginatedBookings,
  tabLoading,
  bookingPage,
  setBookingPage,
  bookingPageSize,
  setBookingPageSize,
  totalBookingPages,
  bookingSearchQuery,
  setBookingSearchQuery,
  bookingResortFilter,
  setBookingResortFilter,
  bookingFilterStatus,
  setBookingFilterStatus,
  uniqueResortsInRooms,
  actionLoadingId,
  onExportCSV,
  onSelectDetail,
  onBookingAction,
  onCancelBooking,
}: {
  adminBookings: ReservationItem[];
  filteredBookingsCount: number;
  paginatedBookings: ReservationItem[];
  tabLoading: boolean;
  bookingPage: number;
  setBookingPage: (p: number) => void;
  bookingPageSize: number;
  setBookingPageSize: (s: number) => void;
  totalBookingPages: number;
  bookingSearchQuery: string;
  setBookingSearchQuery: (q: string) => void;
  bookingResortFilter: string;
  setBookingResortFilter: (r: string) => void;
  bookingFilterStatus: 'ALL' | 'PENDING' | 'CONFIRMED' | 'CANCELED' | 'ACTIVE_STAYS';
  setBookingFilterStatus: (
    s: 'ALL' | 'PENDING' | 'CONFIRMED' | 'CANCELED' | 'ACTIVE_STAYS'
  ) => void;
  uniqueResortsInRooms: { id: string; name: string }[];
  actionLoadingId: string | null;
  onExportCSV: () => void;
  onSelectDetail: (booking: ReservationItem) => void;
  onBookingAction: (id: string, action: 'CHECK_IN' | 'CHECK_OUT' | 'CANCEL_MID_STAY') => void;
  onCancelBooking: (id: string) => void;
}) {
  const confirmedCount = adminBookings.filter((b) => b.status === 'CONFIRMED').length;
  const pendingCount = adminBookings.filter((b) => b.status === 'PENDING').length;
  const activeStayCount = adminBookings.filter(
    (b) => b.status === 'CONFIRMED' && b.room?.status === 'OCCUPIED'
  ).length;
  const canceledCount = adminBookings.filter((b) => b.status === 'CANCELED').length;
  const portfolioVolume = adminBookings
    .filter((b) => b.status !== 'CANCELED')
    .reduce((acc, b) => acc + Number(b.totalAmount || 0), 0);

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-5">
      {/* Desk KPI Strip */}
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatCard
          label="Total Bookings"
          value={adminBookings.length}
          hint={`${confirmedCount} confirmed stays`}
          icon={<Calendar className="h-4 w-4" />}
          tone="default"
        />
        <AdminStatCard
          label="Active In-House"
          value={activeStayCount}
          hint="Currently checked in"
          icon={<CheckCircle className="h-4 w-4" />}
          tone="accent"
        />
        <AdminStatCard
          label="Pending Arrivals"
          value={pendingCount}
          hint="Awaiting settlement / check-in"
          icon={<Compass className="h-4 w-4" />}
          tone="sky"
        />
        <AdminStatCard
          label="Booking Volume"
          value={`$${portfolioVolume.toLocaleString()}`}
          hint={`${canceledCount} canceled records`}
          icon={<DollarSign className="h-4 w-4" />}
          tone="emerald"
        />
      </div>

      {/* Main Bookings Panel */}
      <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
        <AdminSectionHeader
          eyebrow="Front Desk Operations"
          title="Bookings Desk"
          subtitle="Manage guest check-ins, check-outs, stay modifications, and cancellations"
          count={filteredBookingsCount}
          actions={
            <>
              <button type="button" onClick={onExportCSV} className={ADMIN_BTN_SECONDARY}>
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                <span>Export CSV</span>
              </button>
              <select
                aria-label="Rows per page"
                value={bookingPageSize}
                onChange={(e) => {
                  setBookingPageSize(Number(e.target.value));
                  setBookingPage(1);
                }}
                className={ADMIN_SELECT_CLASS}
              >
                <option value={8}>8 / page</option>
                <option value={15}>15 / page</option>
                <option value={25}>25 / page</option>
              </select>
            </>
          }
        >
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2.5 flex-1">
              <AdminSearchInput
                value={bookingSearchQuery}
                onChange={(val) => {
                  setBookingSearchQuery(val);
                  setBookingPage(1);
                }}
                placeholder="Search guest name, email, booking ID, resort..."
                className="max-w-sm"
              />
              <select
                aria-label="Filter bookings by resort"
                value={bookingResortFilter}
                onChange={(e) => {
                  setBookingResortFilter(e.target.value);
                  setBookingPage(1);
                }}
                className={`${ADMIN_SELECT_CLASS} max-w-[190px]`}
              >
                <option value="ALL">All Resorts</option>
                {uniqueResortsInRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <AdminFilterPills
              value={bookingFilterStatus}
              onChange={(val) => {
                setBookingFilterStatus(val);
                setBookingPage(1);
              }}
              options={[
                { value: 'ALL', label: 'All', count: adminBookings.length },
                { value: 'ACTIVE_STAYS', label: 'In-House', count: activeStayCount },
                { value: 'PENDING', label: 'Pending', count: pendingCount },
                { value: 'CONFIRMED', label: 'Confirmed', count: confirmedCount },
                { value: 'CANCELED', label: 'Canceled', count: canceledCount },
              ]}
            />
          </div>
        </AdminSectionHeader>

        <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
          {tabLoading ? (
            <DashboardTableSkeleton rows={bookingPageSize} cols={6} />
          ) : paginatedBookings.length === 0 ? (
            <AdminEmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No reservations found"
              description="Try clearing your active status pill, resort dropdown, or search keyword."
              onReset={() => {
                setBookingSearchQuery('');
                setBookingResortFilter('ALL');
                setBookingFilterStatus('ALL');
                setBookingPage(1);
              }}
            />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {paginatedBookings.map((r) => {
                  const isActiveStay =
                    r.status === 'CONFIRMED' && r.room?.status === 'OCCUPIED';
                  const isPendingCheckIn =
                    (r.status === 'PENDING' || r.status === 'CONFIRMED') &&
                    r.room?.status !== 'OCCUPIED' &&
                    r.room?.status !== 'DIRTY';
                  return (
                    <div
                      key={r.id}
                      className="p-4 rounded-xl bg-[#121212] border border-white/[0.07] space-y-3 text-xs"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-white block truncate">
                            {r.guest?.fullName}
                          </span>
                          <span className="text-[11px] text-[#8A8A8A] block truncate">
                            {r.room?.resort?.name} &bull; Room {r.room?.roomNum}
                          </span>
                        </div>
                        <StatusBadge status={r.status} size="xs" />
                      </div>
                      <div className="flex justify-between items-center text-[#A0A0A0] pt-1">
                        <span className="font-mono text-[11px]">
                          {new Date(r.checkIn).toLocaleDateString()} –{' '}
                          {new Date(r.checkOut).toLocaleDateString()}
                        </span>
                        <span className="font-bold text-brand-accent font-mono">
                          ${Number(r.totalAmount).toFixed(0)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2.5 border-t border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => onSelectDetail(r)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-white text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Details
                        </button>
                        {isPendingCheckIn && (
                          <button
                            type="button"
                            disabled={actionLoadingId !== null}
                            onClick={() => onBookingAction(r.id, 'CHECK_IN')}
                            className="bg-emerald-500/15 text-emerald-300 px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold cursor-pointer"
                          >
                            Check In
                          </button>
                        )}
                        {isActiveStay && (
                          <button
                            type="button"
                            disabled={actionLoadingId !== null}
                            onClick={() => onBookingAction(r.id, 'CHECK_OUT')}
                            className="bg-brand-accent/18 text-[#E8AD86] px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold cursor-pointer"
                          >
                            Check Out
                          </button>
                        )}
                        {r.status !== 'CANCELED' && (
                          <button
                            type="button"
                            disabled={actionLoadingId !== null}
                            onClick={() => onCancelBooking(r.id)}
                            className="bg-rose-500/12 text-rose-300 px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold cursor-pointer ml-auto"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#7F7F7F] text-[10px] uppercase tracking-[0.14em] font-bold sticky top-0 bg-[#181818] z-10">
                      <th className="pb-3.5 font-bold">Guest Profile</th>
                      <th className="pb-3.5 px-3 font-bold">Suite / Destination</th>
                      <th className="pb-3.5 px-3 font-bold">Stay Dates</th>
                      <th className="pb-3.5 px-3 font-bold">Total</th>
                      <th className="pb-3.5 px-3 font-bold">Status</th>
                      <th className="pb-3.5 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#A0A0A0] divide-y divide-white/[0.06]">
                    {paginatedBookings.map((r) => {
                      const isActiveStay =
                        r.status === 'CONFIRMED' && r.room?.status === 'OCCUPIED';
                      const isPendingCheckIn =
                        (r.status === 'PENDING' || r.status === 'CONFIRMED') &&
                        r.room?.status !== 'OCCUPIED' &&
                        r.room?.status !== 'DIRTY';
                      return (
                        <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-brand-accent/12 border border-brand-accent/20 text-brand-accent flex items-center justify-center font-bold text-xs shrink-0 uppercase">
                                {r.guest?.fullName?.[0] || 'G'}
                              </div>
                              <div className="min-w-0">
                                <span className="font-semibold text-white block truncate max-w-[180px]">
                                  {r.guest?.fullName}
                                </span>
                                <span className="text-[11px] text-[#7E7E7E] block truncate max-w-[180px]">
                                  {r.guest?.email}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-semibold text-white block">
                              Room {r.room?.roomNum}
                            </span>
                            <span className="text-[11px] text-[#7E7E7E] block truncate max-w-[170px]">
                              {r.room?.resort?.name}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[11px] text-[#D6D3CE] whitespace-nowrap">
                            {new Date(r.checkIn).toLocaleDateString()} –{' '}
                            {new Date(r.checkOut).toLocaleDateString()}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-white font-mono tabular-nums">
                            ${Number(r.totalAmount).toFixed(0)}
                          </td>
                          <td className="py-3.5 px-3">
                            <StatusBadge status={r.status} size="xs" />
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="flex justify-end items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onSelectDetail(r)}
                                className="bg-white/[0.05] hover:bg-white/10 text-white p-1.5 rounded-lg border border-white/[0.06] cursor-pointer transition-colors"
                                title="View booking details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {isPendingCheckIn && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId !== null}
                                  onClick={() => onBookingAction(r.id, 'CHECK_IN')}
                                  className="bg-emerald-500/12 text-emerald-300 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-emerald-500/22 cursor-pointer transition-colors"
                                >
                                  Check In
                                </button>
                              )}
                              {isActiveStay && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId !== null}
                                  onClick={() => onBookingAction(r.id, 'CHECK_OUT')}
                                  className="bg-brand-accent/15 text-[#E8AD86] border border-brand-accent/25 px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-brand-accent/25 cursor-pointer transition-colors"
                                >
                                  Check Out
                                </button>
                              )}
                              {r.status !== 'CANCELED' && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId !== null}
                                  onClick={() => onCancelBooking(r.id)}
                                  className="bg-rose-500/12 text-rose-300 border border-rose-500/20 px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-rose-500/22 cursor-pointer transition-colors"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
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
            currentPage={bookingPage}
            totalPages={totalBookingPages}
            onPageChange={setBookingPage}
            totalItems={filteredBookingsCount}
            pageSize={bookingPageSize}
          />
        </div>
      </AdminPanel>
    </div>
  );
}
