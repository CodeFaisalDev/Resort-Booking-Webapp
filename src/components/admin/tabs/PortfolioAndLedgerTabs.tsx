'use client';
import React from 'react';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import {
  Compass,
  CreditCard,
  DollarSign,
  Edit,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  Plus,
  ShieldAlert,
  Star,
} from 'lucide-react';
import {
  AuditLogsSkeleton,
  DashboardTableSkeleton,
  ResortGridSkeleton,
} from '@/components/SkeletonLoaders';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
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
import { AuditLogItem, PaymentLedgerItem, ResortSummary } from '../types';

export function AdminFinanceTab({
  allPayments,
  filteredPaymentsCount,
  paginatedPayments,
  financeSearchQuery,
  setFinanceSearchQuery,
  financeStatusFilter,
  setFinanceStatusFilter,
  financePage,
  setFinancePage,
  totalFinancePages,
  tabLoading,
  onExportCSV,
}: {
  allPayments: PaymentLedgerItem[];
  filteredPaymentsCount: number;
  paginatedPayments: PaymentLedgerItem[];
  financeSearchQuery: string;
  setFinanceSearchQuery: (q: string) => void;
  financeStatusFilter: string;
  setFinanceStatusFilter: (s: string) => void;
  financePage: number;
  setFinancePage: (p: number) => void;
  totalFinancePages: number;
  tabLoading: boolean;
  onExportCSV: () => void;
}) {
  const settledVol = allPayments
    .filter((p) => p.status === 'COMPLETED' || p.status === 'PAID')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const refundedVol = allPayments
    .filter((p) => p.status === 'REFUNDED')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const pendingVol = allPayments
    .filter((p) => p.status === 'PENDING')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-5">
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatCard
          label="Settled Revenue"
          value={`$${settledVol.toLocaleString()}`}
          hint="Completed payments"
          icon={<DollarSign className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStatCard
          label="Net Retained"
          value={`$${Math.max(0, settledVol - refundedVol).toLocaleString()}`}
          hint="After refunds"
          icon={<CreditCard className="h-4 w-4" />}
          tone="accent"
        />
        <AdminStatCard
          label="Refunds Issued"
          value={`$${refundedVol.toLocaleString()}`}
          hint="Canceled stays"
          icon={<ShieldAlert className="h-4 w-4" />}
          tone="rose"
        />
        <AdminStatCard
          label="Pending Clearance"
          value={`$${pendingVol.toLocaleString()}`}
          hint={`${allPayments.length} total transactions`}
          icon={<FileSpreadsheet className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
        <AdminSectionHeader
          eyebrow="Treasury & Settlement"
          title="Financial Ledgers"
          subtitle="Monitor guest settlements, payment channels, refunds, and export accounting CSV"
          count={filteredPaymentsCount}
          actions={
            <button type="button" onClick={onExportCSV} className={ADMIN_BTN_SECONDARY}>
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
              <span>Export Ledger CSV</span>
            </button>
          }
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <AdminSearchInput
              value={financeSearchQuery}
              onChange={(val) => {
                setFinanceSearchQuery(val);
                setFinancePage(1);
              }}
              placeholder="Search payment ID, guest name, method..."
              className="max-w-sm"
            />
            <AdminFilterPills
              value={financeStatusFilter}
              onChange={(val) => {
                setFinanceStatusFilter(val);
                setFinancePage(1);
              }}
              options={[
                { value: 'ALL', label: 'All' },
                { value: 'COMPLETED', label: 'Completed' },
                { value: 'PENDING', label: 'Pending' },
                { value: 'REFUNDED', label: 'Refunded' },
              ]}
            />
          </div>
        </AdminSectionHeader>

        <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
          {tabLoading ? (
            <DashboardTableSkeleton rows={8} cols={6} />
          ) : paginatedPayments.length === 0 ? (
            <AdminEmptyState
              icon={<DollarSign className="h-5 w-5" />}
              title="No ledger entries match"
              description="Try clearing your settlement status pill or search query."
              onReset={() => {
                setFinanceSearchQuery('');
                setFinanceStatusFilter('ALL');
                setFinancePage(1);
              }}
            />
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {paginatedPayments.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-xl bg-[#121212] border border-white/[0.07] space-y-2.5 text-xs"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <span className="font-semibold text-white block">
                          {p.booking?.guest?.fullName || 'Guest'}
                        </span>
                        <span className="font-mono text-[10px] text-[#7A7A7A]">
                          #{p.id.slice(0, 8)}
                        </span>
                      </div>
                      <StatusBadge status={p.status} size="xs" />
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-white/[0.06] text-[#A0A0A0]">
                      <span>{p.method}</span>
                      <span className="font-bold text-white font-mono">
                        ${Number(p.amount).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#7F7F7F] text-[10px] uppercase tracking-[0.14em] font-bold sticky top-0 bg-[#181818] z-10">
                      <th className="pb-3.5">Payment Ref</th>
                      <th className="pb-3.5 px-3">Guest Profile</th>
                      <th className="pb-3.5 px-3">Channel</th>
                      <th className="pb-3.5 px-3">Settled Date</th>
                      <th className="pb-3.5 px-3">Status</th>
                      <th className="pb-3.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="text-[#A0A0A0] divide-y divide-white/[0.06]">
                    {paginatedPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 font-mono text-[11px] text-[#8E8E8E]">
                          #{p.id.slice(0, 8)}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-white">
                          {p.booking?.guest?.fullName || 'Guest'}
                        </td>
                        <td className="py-3.5 px-3 text-[#D6D3CE]">{p.method}</td>
                        <td className="py-3.5 px-3 font-mono text-[11px] text-[#8E8E8E]">
                          {p.paidAt ? new Date(p.paidAt).toLocaleDateString() : 'Pending'}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={p.status} size="xs" />
                        </td>
                        <td className="py-3.5 text-right font-bold text-white font-mono tabular-nums">
                          ${Number(p.amount).toFixed(2)}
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
            currentPage={financePage}
            totalPages={totalFinancePages}
            onPageChange={setFinancePage}
            totalItems={filteredPaymentsCount}
            pageSize={8}
          />
        </div>
      </AdminPanel>
    </div>
  );
}

export function AdminAuditsTab({
  filteredAuditLogsCount,
  paginatedAuditLogs,
  auditSearchQuery,
  setAuditSearchQuery,
  auditActionFilter,
  setAuditActionFilter,
  auditPage,
  setAuditPage,
  totalAuditPages,
  tabLoading,
}: {
  filteredAuditLogsCount: number;
  paginatedAuditLogs: AuditLogItem[];
  auditSearchQuery: string;
  setAuditSearchQuery: (q: string) => void;
  auditActionFilter: string;
  setAuditActionFilter: (a: string) => void;
  auditPage: number;
  setAuditPage: (p: number) => void;
  totalAuditPages: number;
  tabLoading: boolean;
}) {
  return (
    <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
      <AdminSectionHeader
        eyebrow="Security & Activity Ledger"
        title="System Security Audits"
        subtitle="Chronological immutable log of reservations, settlements, and cancellations"
        count={filteredAuditLogsCount}
      >
        <div className="flex flex-wrap items-center gap-3">
          <AdminSearchInput
            value={auditSearchQuery}
            onChange={(val) => {
              setAuditSearchQuery(val);
              setAuditPage(1);
            }}
            placeholder="Filter logs by actor, suite, or event description..."
            className="max-w-sm"
          />
          <select
            aria-label="Filter by audit event"
            value={auditActionFilter}
            onChange={(e) => {
              setAuditActionFilter(e.target.value);
              setAuditPage(1);
            }}
            className={ADMIN_SELECT_CLASS}
          >
            <option value="ALL">All Event Types</option>
            <option value="BOOKING_CREATED">Bookings Created</option>
            <option value="PAYMENT_CONFIRMED">Payments Confirmed</option>
            <option value="BOOKING_CANCELED">Cancellations</option>
          </select>
        </div>
      </AdminSectionHeader>

      <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-4">
        {tabLoading ? (
          <AuditLogsSkeleton rows={8} />
        ) : paginatedAuditLogs.length === 0 ? (
          <AdminEmptyState
            icon={<FileSpreadsheet className="h-5 w-5" />}
            title="No audit events matched"
            description="Adjust the event category filter or keyword search."
            onReset={() => {
              setAuditSearchQuery('');
              setAuditActionFilter('ALL');
              setAuditPage(1);
            }}
          />
        ) : (
          <div className="space-y-2.5">
            {paginatedAuditLogs.map((log) => {
              const badgeClass =
                log.action === 'PAYMENT_CONFIRMED'
                  ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25'
                  : log.action === 'BOOKING_CANCELED'
                    ? 'bg-rose-500/12 text-rose-300 border-rose-500/25'
                    : 'bg-brand-accent/15 text-[#E8AD86] border-brand-accent/30';

              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-[#121212] border border-white/[0.07] hover:border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border w-fit shrink-0 ${badgeClass}`}
                    >
                      {log.action.replace('_', ' ')}
                    </span>
                    <div className="min-w-0">
                      <span className="text-white font-semibold">{log.user}</span>{' '}
                      <span className="text-[#8E8E8E]">— {log.details}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 font-mono text-[10px] text-[#7E7E7E] shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                      {log.ip}
                    </span>
                    <span>{new Date(log.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-5 sm:px-6 pb-4">
        <PaginationFooter
          currentPage={auditPage}
          totalPages={totalAuditPages}
          onPageChange={setAuditPage}
          totalItems={filteredAuditLogsCount}
          pageSize={10}
        />
      </div>
    </AdminPanel>
  );
}

export function AdminResortsTab({
  resortsList,
  filteredResortsCount,
  paginatedResorts,
  resortSearchQuery,
  setResortSearchQuery,
  resortPage,
  setResortPage,
  totalResortPages,
  tabLoading,
  deletingResortId,
  setDeletingResortId,
  actionLoadingId,
  onExecuteDeleteResort,
}: {
  resortsList: ResortSummary[];
  filteredResortsCount: number;
  paginatedResorts: ResortSummary[];
  resortSearchQuery: string;
  setResortSearchQuery: (q: string) => void;
  resortPage: number;
  setResortPage: (p: number) => void;
  totalResortPages: number;
  tabLoading: boolean;
  deletingResortId: string | null;
  setDeletingResortId: (id: string | null) => void;
  actionLoadingId: string | null;
  onExecuteDeleteResort: (id: string) => void;
}) {
  return (
    <AdminPanel className="flex flex-col flex-1 min-h-0 md:overflow-hidden">
      <AdminSectionHeader
        eyebrow="Destination Portfolio"
        title="Resort Properties"
        subtitle="Curate sanctuary listings, coordinates, architectural media, and luxury ratings"
        count={filteredResortsCount}
        actions={
          <Link href="/dashboard/resorts/new" className={ADMIN_BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Property</span>
          </Link>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminSearchInput
            value={resortSearchQuery}
            onChange={(val) => {
              setResortSearchQuery(val);
              setResortPage(1);
            }}
            placeholder="Search resort title or destination city/region..."
            className="max-w-xs"
          />
          <Link href="/resorts?view=map" className={ADMIN_BTN_SECONDARY}>
            <Compass className="h-3.5 w-3.5 text-brand-accent" />
            <span>View Atlas Map</span>
          </Link>
        </div>
      </AdminSectionHeader>

      <div className="flex-1 md:overflow-y-auto min-h-0 px-5 sm:px-6 py-5">
        {tabLoading ? (
          <ResortGridSkeleton count={6} />
        ) : paginatedResorts.length === 0 ? (
          <AdminEmptyState
            icon={<Compass className="h-5 w-5" />}
            title="No resort properties matched"
            description="Reset your destination search or register a new luxury destination."
            onReset={
              resortSearchQuery
                ? () => {
                    setResortSearchQuery('');
                    setResortPage(1);
                  }
                : undefined
            }
            action={
              <Link href="/dashboard/resorts/new" className={ADMIN_BTN_PRIMARY}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add New Resort</span>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedResorts.map((resort) => {
              const roomCount = resort._count?.rooms;
              return (
                <div
                  key={resort.id}
                  className="bg-[#121212] rounded-2xl border border-white/[0.08] overflow-hidden flex flex-col justify-between group hover:border-brand-accent/40 transition-all"
                >
                  <div>
                    <div className="relative h-44 bg-[#0D0D0D] overflow-hidden">
                      <SafeImage
                        src={
                          resort.images?.[0] ||
                          'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
                        }
                        alt={resort.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        {typeof roomCount === 'number' ? (
                          <span className="px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-mono font-bold text-[#E5E5E5] border border-white/10">
                            {roomCount} Suites
                          </span>
                        ) : (
                          <span />
                        )}
                        <div className="px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-[11px] font-bold text-white flex items-center gap-1 border border-white/10">
                          <Star className="h-3 w-3 text-brand-accent fill-brand-accent" />
                          <span className="font-mono">{Number(resort.rating || 5).toFixed(1)}</span>
                        </div>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3">
                        <h3 className="font-heading text-base font-medium text-white truncate drop-shadow">
                          {resort.name}
                        </h3>
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <p className="text-[11px] text-[#9A9A9A] flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                        <span className="truncate">{resort.location || 'Global Sanctuary'}</span>
                      </p>
                      <p className="text-xs text-[#7E7E7E] line-clamp-2 leading-relaxed min-h-[34px]">
                        {resort.description ||
                          'Architectural coastal & alpine sanctuary curated for serene hospitality.'}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-[#0E0E0E] border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/dashboard/resorts/${resort.id}`}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/[0.08] text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
                      >
                        <Edit className="h-3 w-3 text-brand-accent" />
                        <span>Edit</span>
                      </Link>
                      <Link
                        href={`/resorts/${resort.id}`}
                        className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/[0.06] text-[#A0A0A0] hover:text-white transition-colors"
                        title="Preview Public Page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <AdminDeleteConfirm
                      isConfirming={deletingResortId === resort.id}
                      loading={actionLoadingId === resort.id}
                      onRequestConfirm={() => setDeletingResortId(resort.id)}
                      onConfirm={() => onExecuteDeleteResort(resort.id)}
                      onCancel={() => setDeletingResortId(null)}
                      size="xs"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {resortsList.length > 0 && (
        <div className="px-5 sm:px-6 pb-4">
          <PaginationFooter
            currentPage={resortPage}
            totalPages={totalResortPages}
            onPageChange={setResortPage}
            totalItems={filteredResortsCount}
            pageSize={6}
          />
        </div>
      )}
    </AdminPanel>
  );
}
