'use client';
import React from 'react';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  AdminFormField,
  ModalWrapper,
  StatusBadge,
} from './AdminPrimitives';
import { DepartmentItem, ReservationItem, RoleItem, RoomItem, StaffItem } from './types';

export function BookingDetailModal({
  booking,
  actionLoadingId,
  onClose,
  onBookingAction,
  onCancelBooking,
}: {
  booking: ReservationItem | null;
  actionLoadingId: string | null;
  onClose: () => void;
  onBookingAction: (id: string, action: 'CHECK_IN' | 'CHECK_OUT' | 'CANCEL_MID_STAY') => void;
  onCancelBooking: (id: string) => void;
}) {
  if (!booking) return null;

  const isActiveStay =
    booking.status === 'CONFIRMED' && booking.room?.status === 'OCCUPIED';
  const isPendingCheckIn =
    (booking.status === 'PENDING' || booking.status === 'CONFIRMED') &&
    booking.room?.status !== 'OCCUPIED' &&
    booking.room?.status !== 'DIRTY';

  return (
    <ModalWrapper
      eyebrow="Front Desk Dossier"
      title={`Reservation #${booking.id.slice(0, 8)}`}
      subtitle={`${booking.room?.resort?.name || 'Luxury Property'} • Room ${booking.room?.roomNum || 'N/A'}`}
      size="lg"
      onClose={onClose}
    >
      <div className="space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A7A7A] block">
              Guest Profile
            </span>
            <span className="font-semibold text-white text-sm block">
              {booking.guest?.fullName}
            </span>
            <span className="text-[#8E8E8E] block truncate">{booking.guest?.email}</span>
            {booking.guest?.phone && (
              <span className="text-[#7A7A7A] font-mono text-[11px] block">
                {booking.guest.phone}
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A7A7A] block">
              Reservation Status
            </span>
            <div className="pt-0.5">
              <StatusBadge status={booking.status} />
            </div>
            <span className="text-[11px] text-[#8E8E8E] block pt-1">
              Room State:{' '}
              <strong className="text-white">{booking.room?.status || 'UNKNOWN'}</strong>
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-2.5">
          <div className="flex justify-between items-center text-[#8E8E8E]">
            <span>Suite Category</span>
            <span className="font-semibold text-white">
              {booking.room?.roomType?.name || 'Executive Suite'}
            </span>
          </div>
          <div className="flex justify-between items-center text-[#8E8E8E]">
            <span>Stay Window</span>
            <span className="font-mono text-[#D6D3CE]">
              {new Date(booking.checkIn).toLocaleDateString()} –{' '}
              {new Date(booking.checkOut).toLocaleDateString()}
            </span>
          </div>
          <div className="flex justify-between items-center text-[#8E8E8E]">
            <span>Occupancy</span>
            <span className="font-mono text-white">{booking.numGuests} Guests</span>
          </div>
          <div className="pt-2.5 border-t border-white/[0.08] flex justify-between items-center font-bold text-sm">
            <span className="text-white">Gross Total</span>
            <span className="text-brand-accent font-mono">
              ${Number(booking.totalAmount).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-white/[0.07]">
          {isPendingCheckIn && (
            <button
              type="button"
              disabled={actionLoadingId !== null}
              onClick={() => onBookingAction(booking.id, 'CHECK_IN')}
              className="h-9 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 text-emerald-300 font-bold uppercase text-[11px] tracking-wider cursor-pointer transition-colors"
            >
              Confirm Check In
            </button>
          )}
          {booking.status === 'CONFIRMED' && (
            <>
              {isActiveStay && (
                <button
                  type="button"
                  disabled={actionLoadingId !== null}
                  onClick={() => onBookingAction(booking.id, 'CHECK_OUT')}
                  className="h-9 px-4 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase text-[11px] tracking-wider cursor-pointer transition-colors"
                >
                  Process Check Out
                </button>
              )}
              <button
                type="button"
                disabled={actionLoadingId !== null}
                onClick={() => onBookingAction(booking.id, 'CANCEL_MID_STAY')}
                className="h-9 px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold uppercase text-[11px] tracking-wider cursor-pointer transition-colors"
              >
                Mid-Stay Truncate &amp; Prorate
              </button>
            </>
          )}
          {booking.status !== 'CANCELED' && booking.status !== 'CONFIRMED' && (
            <button
              type="button"
              disabled={actionLoadingId !== null}
              onClick={() => onCancelBooking(booking.id)}
              className="h-9 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 text-rose-300 font-bold uppercase text-[11px] tracking-wider cursor-pointer transition-colors"
            >
              Cancel Booking
            </button>
          )}
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Close
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
}

export function AssignTaskModal({
  open,
  onClose,
  onSubmit,
  assignRoomId,
  setAssignRoomId,
  assignStaffId,
  setAssignStaffId,
  assignTaskType,
  setAssignTaskType,
  hkRooms,
  hkStaff,
  assignLoading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  assignRoomId: string;
  setAssignRoomId: (id: string) => void;
  assignStaffId: string;
  setAssignStaffId: (id: string) => void;
  assignTaskType: string;
  setAssignTaskType: (t: string) => void;
  hkRooms: RoomItem[];
  hkStaff: StaffItem[];
  assignLoading: boolean;
}) {
  if (!open) return null;

  return (
    <ModalWrapper
      eyebrow="Housekeeping Dispatch"
      title="Dispatch Room Assignment"
      subtitle="Assign cleaning, deep sanitation, or inspection directly to an operator"
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <AdminFormField label="Target Suite / Room" required>
          <select
            aria-label="Target Room"
            value={assignRoomId}
            onChange={(e) => setAssignRoomId(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            {hkRooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.roomNum} — {r.resort?.name || 'Resort'} ({r.status})
              </option>
            ))}
          </select>
        </AdminFormField>

        <AdminFormField label="Assigned Operator" required>
          <select
            aria-label="Staff Operator"
            value={assignStaffId}
            onChange={(e) => setAssignStaffId(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            {hkStaff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName || s.name} ({s.shift} Shift)
              </option>
            ))}
          </select>
        </AdminFormField>

        <AdminFormField label="Assignment Scope" required>
          <select
            aria-label="Task Type"
            value={assignTaskType}
            onChange={(e) => setAssignTaskType(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="Turnover Cleaning">Turnover Cleaning</option>
            <option value="Deep Sweep">Deep Sweep</option>
            <option value="Repair">Maintenance Repair</option>
          </select>
        </AdminFormField>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={assignLoading} className={ADMIN_BTN_PRIMARY}>
            {assignLoading ? 'Dispatching...' : 'Confirm Dispatch'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}

export function RegisterStaffModal({
  open,
  onClose,
  onSubmit,
  newStaffName,
  setNewStaffName,
  newStaffEmail,
  setNewStaffEmail,
  newStaffPassword,
  setNewStaffPassword,
  newStaffRole,
  setNewStaffRole,
  newStaffShift,
  setNewStaffShift,
  newStaffDeptId,
  setNewStaffDeptId,
  rolesList,
  depts,
  staffLoading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newStaffName: string;
  setNewStaffName: (v: string) => void;
  newStaffEmail: string;
  setNewStaffEmail: (v: string) => void;
  newStaffPassword: string;
  setNewStaffPassword: (v: string) => void;
  newStaffRole: string;
  setNewStaffRole: (v: string) => void;
  newStaffShift: string;
  setNewStaffShift: (v: string) => void;
  newStaffDeptId: string;
  setNewStaffDeptId: (v: string) => void;
  rolesList: RoleItem[];
  depts: DepartmentItem[];
  staffLoading: boolean;
}) {
  if (!open) return null;

  return (
    <ModalWrapper
      eyebrow="Workforce Onboarding"
      title="Register New Operator"
      subtitle="Provision console credentials and assign shift & department scope"
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <AdminFormField label="Full Name" required>
          <input
            type="text"
            placeholder="e.g. Elena Rostova"
            required
            value={newStaffName}
            onChange={(e) => setNewStaffName(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <AdminFormField label="Work Email Address" required>
          <input
            type="email"
            placeholder="elena@bookme.com"
            required
            value={newStaffEmail}
            onChange={(e) => setNewStaffEmail(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <AdminFormField label="Initial Password" required hint="Operators can rotate password later">
          <input
            type="password"
            placeholder="Minimum 6 characters"
            required
            value={newStaffPassword}
            onChange={(e) => setNewStaffPassword(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <div className="grid grid-cols-2 gap-3">
          <AdminFormField label="Access Role">
            <select
              aria-label="Operator Role"
              value={newStaffRole}
              onChange={(e) => setNewStaffRole(e.target.value)}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="STAFF">STAFF</option>
              <option value="ADMIN">ADMIN</option>
              {rolesList
                .filter((r) => r.name !== 'STAFF' && r.name !== 'ADMIN')
                .map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
            </select>
          </AdminFormField>

          <AdminFormField label="Shift Rotation">
            <select
              aria-label="Shift"
              value={newStaffShift}
              onChange={(e) => setNewStaffShift(e.target.value)}
              className={ADMIN_INPUT_CLASS}
            >
              <option value="Day">Day Shift</option>
              <option value="Night">Night Shift</option>
              <option value="Swing">Swing Shift</option>
            </select>
          </AdminFormField>
        </div>

        <AdminFormField label="Department Assignment" required>
          <select
            aria-label="Department"
            value={newStaffDeptId}
            onChange={(e) => setNewStaffDeptId(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            {depts.length === 0 ? (
              <option value="">No departments available — create one first</option>
            ) : (
              depts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))
            )}
          </select>
        </AdminFormField>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={staffLoading || depts.length === 0}
            className={ADMIN_BTN_PRIMARY}
          >
            {staffLoading ? 'Creating...' : 'Create Operator'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}

const ROLE_PERMISSION_CHOICES = [
  'MANAGE_BOOKINGS',
  'HOUSEKEEPING',
  'FINANCE_ACCESS',
  'STAFF_MANAGEMENT',
  'DEPT_MANAGEMENT',
  'MANAGE_SERVICES',
  'PROPERTIES_MANAGEMENT',
];

export function CreateRoleModal({
  open,
  onClose,
  onSubmit,
  newRoleName,
  setNewRoleName,
  newRoleDesc,
  setNewRoleDesc,
  newRolePermissions,
  setNewRolePermissions,
  roleMsg,
  roleLoading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newRoleName: string;
  setNewRoleName: (v: string) => void;
  newRoleDesc: string;
  setNewRoleDesc: (v: string) => void;
  newRolePermissions: string[];
  setNewRolePermissions: React.Dispatch<React.SetStateAction<string[]>>;
  roleMsg: string;
  roleLoading: boolean;
}) {
  if (!open) return null;

  return (
    <ModalWrapper
      eyebrow="Security Scopes"
      title="Create Access Role"
      subtitle="Define a reusable capability role for resort operators"
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        {roleMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold">
            {roleMsg}
          </div>
        )}

        <AdminFormField label="Role Title" required>
          <input
            type="text"
            placeholder="e.g. CONCIERGE_LEAD"
            required
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value.toUpperCase())}
            className={`${ADMIN_INPUT_CLASS} font-mono`}
          />
        </AdminFormField>

        <AdminFormField label="Policy Description">
          <input
            type="text"
            placeholder="Summary of responsibilities and access"
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <AdminFormField label="Module Capabilities">
          <div className="flex flex-wrap gap-2 pt-1">
            {ROLE_PERMISSION_CHOICES.map((perm) => {
              const selected = newRolePermissions.includes(perm);
              return (
                <button
                  key={perm}
                  type="button"
                  onClick={() =>
                    setNewRolePermissions((prev) =>
                      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold border uppercase cursor-pointer transition-all ${
                    selected
                      ? 'bg-brand-accent border-brand-accent text-white shadow-[0_4px_12px_rgba(185,120,79,0.28)]'
                      : 'bg-[#121212] border-white/10 text-[#8A8A8A] hover:text-white'
                  }`}
                >
                  {perm.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </AdminFormField>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={roleLoading} className={ADMIN_BTN_PRIMARY}>
            {roleLoading ? 'Saving...' : 'Create Role'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}

export function AddServiceModal({
  open,
  onClose,
  onSubmit,
  newServiceName,
  setNewServiceName,
  newServiceCategory,
  setNewServiceCategory,
  newServicePrice,
  setNewServicePrice,
  serviceMsg,
  serviceLoading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newServiceName: string;
  setNewServiceName: (v: string) => void;
  newServiceCategory: string;
  setNewServiceCategory: (v: string) => void;
  newServicePrice: string;
  setNewServicePrice: (v: string) => void;
  serviceMsg: string;
  serviceLoading: boolean;
}) {
  if (!open) return null;

  return (
    <ModalWrapper
      eyebrow="Concierge Matrix"
      title="Add Luxury Service"
      subtitle="Publish a new billable guest experience to the catalog"
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        {serviceMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold">
            {serviceMsg}
          </div>
        )}

        <AdminFormField label="Service Title" required>
          <input
            type="text"
            placeholder="e.g. Private Lagoon Helicopter Transfer"
            required
            value={newServiceName}
            onChange={(e) => setNewServiceName(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <AdminFormField label="Experience Category">
          <select
            aria-label="Category"
            value={newServiceCategory}
            onChange={(e) => setNewServiceCategory(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          >
            <option value="Wellness & Spa">Wellness &amp; Spa</option>
            <option value="Dining & Culinary">Dining &amp; Culinary</option>
            <option value="Excursions & Water Sports">Excursions &amp; Water Sports</option>
            <option value="VIP Logistics">VIP Logistics</option>
          </select>
        </AdminFormField>

        <AdminFormField label="Unit Price (USD)" required>
          <input
            type="number"
            min="1"
            step="0.01"
            placeholder="250.00"
            required
            value={newServicePrice}
            onChange={(e) => setNewServicePrice(e.target.value)}
            className={`${ADMIN_INPUT_CLASS} font-mono`}
          />
        </AdminFormField>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={serviceLoading} className={ADMIN_BTN_PRIMARY}>
            {serviceLoading ? 'Adding...' : 'Add Service'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}

export function CreateDeptModal({
  open,
  onClose,
  onSubmit,
  newDeptName,
  setNewDeptName,
  newDeptManager,
  setNewDeptManager,
  deptLoading,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newDeptName: string;
  setNewDeptName: (v: string) => void;
  newDeptManager: string;
  setNewDeptManager: (v: string) => void;
  deptLoading: boolean;
}) {
  if (!open) return null;

  return (
    <ModalWrapper
      eyebrow="Organization Structure"
      title="Create Department"
      subtitle="Establish a new functional hospitality unit and assign its manager"
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <AdminFormField label="Department Title" required>
          <input
            type="text"
            placeholder="e.g. Culinary & Sommelier"
            required
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <AdminFormField label="Department Manager / Lead" required>
          <input
            type="text"
            placeholder="e.g. Chef Alain Moreau"
            required
            value={newDeptManager}
            onChange={(e) => setNewDeptManager(e.target.value)}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={deptLoading} className={ADMIN_BTN_PRIMARY}>
            {deptLoading ? 'Creating...' : 'Create Department'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}

export function CancellationModal({
  booking,
  cancelOpenedAt,
  cancelAgreed,
  setCancelAgreed,
  actionLoadingId,
  onClose,
  onConfirm,
}: {
  booking: ReservationItem | null;
  cancelOpenedAt: number;
  cancelAgreed: boolean;
  setCancelAgreed: (v: boolean) => void;
  actionLoadingId: string | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}) {
  if (!booking) return null;

  const checkInTime = new Date(booking.checkIn).getTime();
  const daysRemaining = Math.max(
    0,
    Math.ceil((checkInTime - (cancelOpenedAt || checkInTime)) / (1000 * 60 * 60 * 24))
  );

  let refundPct = 100;
  let badgeColor = 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300';
  let badgeText = '100% Full Refund Eligible';

  if (booking.status === 'CONFIRMED') {
    if (daysRemaining >= 7) {
      refundPct = 100;
      badgeText = '100% Full Refund Eligible (>= 7 Days Notice)';
    } else if (daysRemaining >= 3) {
      refundPct = 95;
      badgeColor = 'bg-brand-accent/15 border-brand-accent/35 text-[#E8AD86]';
      badgeText = '95% Refund (5% Fee, 3–7 Days Notice)';
    } else {
      refundPct = 90;
      badgeColor = 'bg-brand-accent/15 border-brand-accent/35 text-[#E8AD86]';
      badgeText = '90% Refund (10% Fee, < 72h Notice)';
    }
  }

  const totalPaid = Number(booking.totalAmount);
  const refundAmt = (totalPaid * refundPct) / 100;
  const retentionFee = totalPaid - refundAmt;

  return (
    <ModalWrapper
      eyebrow="Refund Policy Verification"
      title="Confirm Reservation Cancellation"
      onClose={onClose}
    >
      <div className="space-y-4 text-xs">
        <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-1">
          <span className="block font-semibold text-white text-sm">
            Room {booking.room?.roomNum} &bull; {booking.room?.roomType?.name}
          </span>
          <span className="block text-[#8E8E8E]">
            {new Date(booking.checkIn).toLocaleDateString()} –{' '}
            {new Date(booking.checkOut).toLocaleDateString()}
          </span>
          <span className="block text-[10px] text-brand-accent font-bold pt-0.5">
            {daysRemaining} days remaining until check-in
          </span>
        </div>

        <div
          className={`p-3 rounded-xl border text-center font-bold uppercase tracking-wider text-[10px] ${badgeColor}`}
        >
          {badgeText}
        </div>

        <div className="p-4 rounded-xl bg-[#121212] border border-white/[0.08] space-y-2">
          <div className="flex justify-between text-[#8E8E8E]">
            <span>Total Settled</span>
            <span className="font-bold text-white font-mono">${totalPaid.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-rose-400">
            <span>Retention Fee ({100 - refundPct}%)</span>
            <span className="font-bold font-mono">-${retentionFee.toFixed(2)}</span>
          </div>
          <div className="pt-2 border-t border-white/[0.08] flex justify-between font-bold text-sm text-emerald-400">
            <span>Net Refund ({refundPct}%)</span>
            <span className="font-mono">${refundAmt.toFixed(2)}</span>
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={cancelAgreed}
            onChange={(e) => setCancelAgreed(e.target.checked)}
            className="mt-0.5 accent-[#B9784F]"
          />
          <span className="text-[11px] text-[#D6D3CE]">
            I accept the cancellation refund policy terms.
          </span>
        </label>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
          <button type="button" onClick={onClose} className={ADMIN_BTN_SECONDARY}>
            Keep Stay
          </button>
          <button
            type="button"
            disabled={!cancelAgreed || actionLoadingId !== null}
            onClick={() => onConfirm(booking.id)}
            className="h-9 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Confirm Cancellation
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
}
