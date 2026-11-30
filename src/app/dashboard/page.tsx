'use client';
import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import {
  Compass,
  Calendar,
  CheckCircle,
  Plus,
  ShieldAlert,
  ChevronLeft,
  X,
  Sparkles,
  CreditCard,
  MapPin,
  Save,
} from 'lucide-react';
import { DashboardTableSkeleton, KPIGridSkeleton } from '@/components/SkeletonLoaders';
import { dashboardCache } from '@/lib/dashboardCache';
import { StatusBadge } from '@/components/admin/AdminPrimitives';
import { DashboardSidebarNav, DashboardTopHeader } from '@/components/admin/AdminShell';
import {
  AdminBookingsTab,
  AdminOverviewTab,
} from '@/components/admin/tabs/OverviewAndBookingsTabs';
import {
  AdminDeptsTab,
  AdminHousekeepingTab,
  AdminRolesTab,
  AdminServicesTab,
  AdminStaffTab,
} from '@/components/admin/tabs/OperationsTabs';
import {
  AdminAuditsTab,
  AdminFinanceTab,
  AdminResortsTab,
} from '@/components/admin/tabs/PortfolioAndLedgerTabs';
import {
  AddServiceModal,
  AssignTaskModal,
  BookingDetailModal,
  CancellationModal,
  CreateDeptModal,
  CreateRoleModal,
  RegisterStaffModal,
} from '@/components/admin/AdminModals';
import {
  ADMIN_TABS,
  AdminOverviewData,
  AdminTab,
  AuditLogItem,
  DepartmentItem,
  GuestTab,
  ReservationItem,
  ResortSummary,
  RoleItem,
  RoomItem,
  ServiceItem,
  SessionUser,
  StaffItem,
  StaffTab,
} from '@/components/admin/types';

interface FavoriteItem {
  id: string;
  resort?: ResortSummary;
}

interface GuestProfile {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  idProofNum: string;
  isVerified?: boolean;
}

interface StaffAssignmentItem {
  id: string;
  taskType: string;
  status: string;
  room?: RoomItem;
  reservation?: {
    guest?: {
      fullName: string;
    };
  };
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const sessionUser = session?.user as SessionUser | undefined;

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const urlTab = searchParams?.get('tab') ?? null;
  const [tabOverride, setTabOverride] = useState<{
    admin?: AdminTab;
    guest?: GuestTab;
    staff?: StaffTab;
    fromUrl: string | null;
  }>({ fromUrl: null });

  const activeTab: AdminTab =
    tabOverride.admin && tabOverride.fromUrl === urlTab
      ? tabOverride.admin
      : urlTab && ADMIN_TABS.includes(urlTab as AdminTab)
        ? (urlTab as AdminTab)
        : 'overview';

  const guestTab: GuestTab =
    tabOverride.guest && tabOverride.fromUrl === urlTab
      ? tabOverride.guest
      : urlTab && ['reservations', 'favorites', 'profile'].includes(urlTab)
        ? (urlTab as GuestTab)
        : 'reservations';

  const staffTab: StaffTab =
    tabOverride.staff && tabOverride.fromUrl === urlTab
      ? tabOverride.staff
      : urlTab && ['queue', 'profile'].includes(urlTab)
        ? (urlTab as StaffTab)
        : 'queue';

  const handleTabChange = (tab: AdminTab) => {
    if (sessionUser?.role === 'ADMIN') {
      if (tab === 'overview' || tab === 'rooms') {
        const cached = dashboardCache.get<AdminOverviewData>('overview');
        if (cached) {
          setAdminData(cached);
          setHkRooms(cached.rooms || []);
          setHkStaff(cached.staffList || []);
        }
      } else if (tab === 'bookings' || tab === 'finance' || tab === 'audits') {
        const cached = dashboardCache.get<ReservationItem[]>('bookings');
        if (cached) setAdminBookings(Array.isArray(cached) ? cached : []);
        else setTabLoading(true);
      } else if (tab === 'staff') {
        const cached = dashboardCache.get<StaffItem[]>('staff');
        if (cached) setStaffsList(Array.isArray(cached) ? cached : []);
        else setTabLoading(true);
      } else if (tab === 'depts') {
        const cached = dashboardCache.get<DepartmentItem[]>('depts');
        if (cached) setDepts(Array.isArray(cached) ? cached : []);
        else setTabLoading(true);
      } else if (tab === 'resorts') {
        const cached = dashboardCache.get<ResortSummary[]>('resorts');
        if (cached) setResortsList(Array.isArray(cached) ? cached : []);
        else setTabLoading(true);
      } else {
        setTabLoading(true);
      }
    }
    setTabOverride({ admin: tab, fromUrl: urlTab });
    router.replace(`/dashboard?tab=${tab}`, { scroll: false });
  };

  const handleGuestTabChange = (tab: GuestTab) => {
    setTabOverride({ guest: tab, fromUrl: urlTab });
    router.replace(`/dashboard?tab=${tab}`, { scroll: false });
  };

  const handleStaffTabChange = (tab: StaffTab) => {
    setTabOverride({ staff: tab, fromUrl: urlTab });
    router.replace(`/dashboard?tab=${tab}`, { scroll: false });
  };

  // Core data states
  const [guestData, setGuestData] = useState<{
    reservations: ReservationItem[];
    favorites: FavoriteItem[];
    guest: GuestProfile | null;
  }>({ reservations: [], favorites: [], guest: null });
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    nationality: '',
    idProofNum: '',
    password: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [staffAssignments, setStaffAssignments] = useState<StaffAssignmentItem[]>([]);
  const [staffProfile, setStaffProfile] = useState<StaffItem | null>(null);
  const [staffTaskFilter, setStaffTaskFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);

  // Overview filters
  const [overviewRoomFilter, setOverviewRoomFilter] = useState<
    'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE'
  >('ALL');
  const [overviewRoomSearch, setOverviewRoomSearch] = useState('');
  const [overviewResortFilter, setOverviewResortFilter] = useState('ALL');
  const [overviewRoomPage, setOverviewRoomPage] = useState(1);

  // Bookings Desk
  const [adminBookings, setAdminBookings] = useState<ReservationItem[]>([]);
  const [bookingFilterStatus, setBookingFilterStatus] = useState<
    'ALL' | 'PENDING' | 'CONFIRMED' | 'CANCELED' | 'ACTIVE_STAYS'
  >('ALL');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [bookingResortFilter, setBookingResortFilter] = useState('ALL');
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingPageSize, setBookingPageSize] = useState(8);
  const [selectedDetailBooking, setSelectedDetailBooking] = useState<ReservationItem | null>(null);

  // Housekeeping
  const [hkRooms, setHkRooms] = useState<RoomItem[]>([]);
  const [hkStaff, setHkStaff] = useState<StaffItem[]>([]);
  const [hkRoomFilter, setHkRoomFilter] = useState<
    'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE'
  >('ALL');
  const [hkSearchQuery, setHkSearchQuery] = useState('');
  const [hkPage, setHkPage] = useState(1);
  const hkPageSize = 12;

  const [assignRoomId, setAssignRoomId] = useState('');
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignTaskType, setAssignTaskType] = useState('Turnover Cleaning');
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // Staffing
  const [staffsList, setStaffsList] = useState<StaffItem[]>([]);
  const [staffSearchQuery, setStaffSearchQuery] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('ALL');
  const [staffShiftFilter, setStaffShiftFilter] = useState('ALL');
  const [staffPage, setStaffPage] = useState(1);
  const staffPageSize = 8;

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('STAFF');
  const [newStaffShift, setNewStaffShift] = useState('Day');
  const [newStaffDeptId, setNewStaffDeptId] = useState('');
  const [staffLoading, setStaffLoading] = useState(false);

  // Departments
  const [depts, setDepts] = useState<DepartmentItem[]>([]);
  const [deptSearchQuery, setDeptSearchQuery] = useState('');
  const [deptPage, setDeptPage] = useState(1);
  const deptPageSize = 8;
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptManager, setNewDeptManager] = useState('');
  const [deptLoading, setDeptLoading] = useState(false);

  // Roles
  const [rolesList, setRolesList] = useState<RoleItem[]>([]);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePermissions, setNewRolePermissions] = useState<string[]>(['HOUSEKEEPING']);
  const [roleMsg, setRoleMsg] = useState('');
  const [roleLoading, setRoleLoading] = useState(false);

  // Services
  const [servicesList, setServicesList] = useState<ServiceItem[]>([]);
  const [serviceSearchQuery, setServiceSearchQuery] = useState('');
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceCategory, setNewServiceCategory] = useState('Wellness & Spa');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [serviceMsg, setServiceMsg] = useState('');
  const [serviceLoading, setServiceLoading] = useState(false);
  const [servicePage, setServicePage] = useState(1);
  const servicePageSize = 8;
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Finance
  const [financeSearchQuery, setFinanceSearchQuery] = useState('');
  const [financeStatusFilter, setFinanceStatusFilter] = useState('ALL');
  const [financePage, setFinancePage] = useState(1);
  const financePageSize = 8;

  // Audits
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);
  const auditPageSize = 10;

  // Resorts
  const [resortsList, setResortsList] = useState<ResortSummary[]>([]);
  const [resortSearchQuery, setResortSearchQuery] = useState('');
  const [resortPage, setResortPage] = useState(1);
  const resortPageSize = 6;

  // Confirmation & action states
  const [confirmCancelBooking, setConfirmCancelBooking] = useState<ReservationItem | null>(null);
  const [cancelOpenedAt, setCancelOpenedAt] = useState<number>(0);
  const [cancelAgreed, setCancelAgreed] = useState(false);
  const [deletingDeptId, setDeletingDeptId] = useState<string | null>(null);
  const [deletingStaffId, setDeletingStaffId] = useState<string | null>(null);
  const [deletingResortId, setDeletingResortId] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setTimeout(() => setToastMsg(null), 4500);
  }, []);

  // Data Fetchers (for user actions & manual refreshes)
  const fetchOverviewData = async (force = false) => {
    if (!sessionUser) return;
    if (!force && dashboardCache.has('overview') && adminData) {
      return;
    }

    try {
      const res = await fetch('/api/dashboard/admin');
      const data: AdminOverviewData = await res.json();
      setAdminData(data);
      setHkRooms(data.rooms || []);
      setHkStaff(data.staffList || []);
      if (data.rooms?.length) setAssignRoomId((prev) => prev || data.rooms![0].id);
      if (data.staffList?.length) setAssignStaffId((prev) => prev || data.staffList![0].id);
      dashboardCache.set('overview', data);
    } catch (e) {
      console.error('Error loading overview data:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookingsData = async (force = false) => {
    if (!force && dashboardCache.has('bookings')) {
      return;
    }
    try {
      const res = await fetch('/api/admin/bookings');
      const data = await res.json();
      const valid = Array.isArray(data) ? data : [];
      setAdminBookings(valid);
      if (Array.isArray(data)) dashboardCache.set('bookings', valid);
    } catch (e) {
      console.error(e);
      setAdminBookings([]);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchDeptsData = async (force = false) => {
    if (!force && dashboardCache.has('depts')) {
      return;
    }
    try {
      const res = await fetch('/api/admin/departments');
      const data = await res.json();
      const valid = Array.isArray(data) ? data : [];
      setDepts(valid);
      if (valid.length > 0) setNewStaffDeptId((prev) => prev || valid[0].id);
      if (Array.isArray(data)) dashboardCache.set('depts', valid);
    } catch (e) {
      console.error(e);
      setDepts([]);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchRolesData = async () => {
    try {
      const res = await fetch('/api/admin/roles');
      const data = await res.json();
      setRolesList(Array.isArray(data?.roles) ? data.roles : []);
    } catch (e) {
      console.error(e);
      setRolesList([]);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchServicesData = async () => {
    try {
      const res = await fetch('/api/admin/services');
      const data = await res.json();
      setServicesList(Array.isArray(data?.services) ? data.services : []);
    } catch (e) {
      console.error(e);
      setServicesList([]);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchStaffData = async (force = false) => {
    if (!force && dashboardCache.has('staff')) {
      if (depts.length === 0) await fetchDeptsData();
      return;
    }
    try {
      const [sRes, dRes] = await Promise.all([
        fetch('/api/admin/staff'),
        depts.length === 0 || force ? fetch('/api/admin/departments') : Promise.resolve(null),
      ]);
      const sData = await sRes.json();
      const validStaff = Array.isArray(sData) ? sData : [];
      setStaffsList(validStaff);
      if (Array.isArray(sData)) dashboardCache.set('staff', validStaff);
      if (dRes) {
        const dData = await dRes.json();
        const validDepts = Array.isArray(dData) ? dData : [];
        setDepts(validDepts);
        if (Array.isArray(dData)) dashboardCache.set('depts', validDepts);
        if (validDepts.length > 0) setNewStaffDeptId((prev) => prev || validDepts[0].id);
      }
    } catch (e) {
      console.error(e);
      setStaffsList([]);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchResortsData = async (force = false) => {
    if (!force && dashboardCache.has('resorts')) {
      return;
    }
    try {
      const res = await fetch('/api/resorts?limit=100');
      const data = await res.json();
      const list = data.resorts || [];
      setResortsList(list);
      dashboardCache.set('resorts', list);
    } catch (e) {
      console.error(e);
    } finally {
      setTabLoading(false);
    }
  };

  const fetchDashboardData = async (silent = false) => {
    if (!sessionUser) return;
    const userType = sessionUser.type;
    const userRole = sessionUser.role;
    try {
      if (userType === 'guest' || userRole === 'GUEST') {
        const res = await fetch('/api/dashboard/guest');
        const data = await res.json();
        setGuestData({
          reservations: data.reservations || [],
          favorites: data.favorites || [],
          guest: data.guest || null,
        });
        if (data.guest) {
          setProfileForm({
            fullName: data.guest.fullName || '',
            phone: data.guest.phone || '',
            nationality: data.guest.nationality || '',
            idProofNum: data.guest.idProofNum || '',
            password: '',
          });
        }
      } else if (userType === 'staff') {
        if (userRole === 'ADMIN') {
          await fetchOverviewData(silent);
        } else {
          const res = await fetch('/api/dashboard/staff');
          const data = await res.json();
          setStaffAssignments(data.assignments || []);
          setStaffProfile(data.staffProfile || null);
        }
      }
    } catch (e) {
      console.error('Error loading dashboard data:', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionUser?.email || sessionUser.role === 'ADMIN') return;
    let active = true;
    const loadRoleData = async () => {
      try {
        if (sessionUser.type === 'guest' || sessionUser.role === 'GUEST') {
          const res = await fetch('/api/dashboard/guest');
          const data = await res.json();
          if (!active) return;
          setGuestData({
            reservations: data.reservations || [],
            favorites: data.favorites || [],
            guest: data.guest || null,
          });
          if (data.guest) {
            setProfileForm({
              fullName: data.guest.fullName || '',
              phone: data.guest.phone || '',
              nationality: data.guest.nationality || '',
              idProofNum: data.guest.idProofNum || '',
              password: '',
            });
          }
        } else if (sessionUser.type === 'staff') {
          const res = await fetch('/api/dashboard/staff');
          const data = await res.json();
          if (!active) return;
          setStaffAssignments(data.assignments || []);
          setStaffProfile(data.staffProfile || null);
        }
      } catch (e) {
        console.error('Error loading dashboard data:', e);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRoleData();
    return () => {
      active = false;
    };
  }, [sessionUser?.email, sessionUser?.role, sessionUser?.type]);

  useEffect(() => {
    if (!sessionUser?.email || sessionUser.role !== 'ADMIN') return;
    let active = true;

    const loadAdminData = async () => {
      try {
        const tasks: Promise<void>[] = [];

        if (!dashboardCache.has('overview')) {
          tasks.push(
            fetch('/api/dashboard/admin')
              .then((res) => res.json())
              .then((data: AdminOverviewData) => {
                if (!active) return;
                setAdminData(data);
                setHkRooms(data.rooms || []);
                setHkStaff(data.staffList || []);
                if (data.rooms?.length) setAssignRoomId((prev) => prev || data.rooms![0].id);
                if (data.staffList?.length) setAssignStaffId((prev) => prev || data.staffList![0].id);
                dashboardCache.set('overview', data);
              })
          );
        }

        if (
          (activeTab === 'bookings' || activeTab === 'finance' || activeTab === 'audits') &&
          !dashboardCache.has('bookings')
        ) {
          tasks.push(
            fetch('/api/admin/bookings')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                const valid = Array.isArray(data) ? data : [];
                setAdminBookings(valid);
                if (Array.isArray(data)) dashboardCache.set('bookings', valid);
              })
          );
        }

        if (activeTab === 'staff') {
          if (!dashboardCache.has('staff')) {
            tasks.push(
              fetch('/api/admin/staff')
                .then((res) => res.json())
                .then((data) => {
                  if (!active) return;
                  const valid = Array.isArray(data) ? data : [];
                  setStaffsList(valid);
                  if (Array.isArray(data)) dashboardCache.set('staff', valid);
                })
            );
          }
          if (!dashboardCache.has('depts')) {
            tasks.push(
              fetch('/api/admin/departments')
                .then((res) => res.json())
                .then((data) => {
                  if (!active) return;
                  const valid = Array.isArray(data) ? data : [];
                  setDepts(valid);
                  if (valid.length > 0) setNewStaffDeptId((prev) => prev || valid[0].id);
                  if (Array.isArray(data)) dashboardCache.set('depts', valid);
                })
            );
          }
          tasks.push(
            fetch('/api/admin/roles')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                setRolesList(Array.isArray(data?.roles) ? data.roles : []);
              })
          );
        }

        if (activeTab === 'roles') {
          tasks.push(
            fetch('/api/admin/roles')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                setRolesList(Array.isArray(data?.roles) ? data.roles : []);
              })
          );
        }

        if (activeTab === 'depts' && !dashboardCache.has('depts')) {
          tasks.push(
            fetch('/api/admin/departments')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                const valid = Array.isArray(data) ? data : [];
                setDepts(valid);
                if (valid.length > 0) setNewStaffDeptId((prev) => prev || valid[0].id);
                if (Array.isArray(data)) dashboardCache.set('depts', valid);
              })
          );
        }

        if (activeTab === 'services') {
          tasks.push(
            fetch('/api/admin/services')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                setServicesList(Array.isArray(data?.services) ? data.services : []);
              })
          );
        }

        if (activeTab === 'resorts' && !dashboardCache.has('resorts')) {
          tasks.push(
            fetch('/api/resorts?limit=100')
              .then((res) => res.json())
              .then((data) => {
                if (!active) return;
                const list = data.resorts || [];
                setResortsList(list);
                dashboardCache.set('resorts', list);
              })
          );
        }

        await Promise.all(tasks);
      } catch (e) {
        console.error('Error syncing admin tab:', e);
      } finally {
        if (active) {
          setLoading(false);
          setTabLoading(false);
        }
      }
    };

    void loadAdminData();
    return () => {
      active = false;
    };
  }, [activeTab, sessionUser?.email, sessionUser?.role]);

  const refreshActiveTab = async () => {
    setIsSyncing(true);
    showToast('Syncing live data...', 'success');
    try {
      if (sessionUser?.role !== 'ADMIN') {
        await fetchDashboardData(true);
        return;
      }
      if (activeTab === 'overview' || activeTab === 'rooms') await fetchOverviewData(true);
      else if (activeTab === 'bookings' || activeTab === 'finance' || activeTab === 'audits')
        await fetchBookingsData(true);
      else if (activeTab === 'staff') await fetchStaffData(true);
      else if (activeTab === 'roles') await fetchRolesData();
      else if (activeTab === 'depts') await fetchDeptsData(true);
      else if (activeTab === 'services') await fetchServicesData();
      else if (activeTab === 'resorts') await fetchResortsData(true);
    } finally {
      setIsSyncing(false);
    }
  };

  // Action Handlers
  const handleGuestProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await fetch('/api/guest/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Guest profile updated successfully!', 'success');
        setProfileForm((prev) => ({ ...prev, password: '' }));
        await fetchDashboardData(true);
      } else {
        showToast(data.error || 'Failed to update profile.', 'error');
      }
    } catch {
      showToast('Error saving profile.', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignLoading(true);
    try {
      const res = await fetch('/api/housekeeping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: assignRoomId,
          staffId: assignStaffId,
          taskType: assignTaskType,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Housekeeping task dispatched.', 'success');
        setAssignModalOpen(false);
        dashboardCache.invalidate('overview');
        await fetchOverviewData(true);
      } else {
        showToast(data.error || 'Failed assigning task.', 'error');
      }
    } catch {
      showToast('Failed assigning task.', 'error');
    } finally {
      setAssignLoading(false);
    }
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeptLoading(true);
    try {
      const res = await fetch('/api/admin/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName, managerName: newDeptManager }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Department created.', 'success');
        setNewDeptName('');
        setNewDeptManager('');
        setDeptModalOpen(false);
        dashboardCache.invalidate('depts');
        await fetchDeptsData(true);
      } else {
        showToast(data.error || 'Failed to create department.', 'error');
      }
    } catch {
      showToast('Failed creating department.', 'error');
    } finally {
      setDeptLoading(false);
    }
  };

  const executeDeleteDept = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/admin/departments?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Department deleted.', 'success');
        setDeletingDeptId(null);
        dashboardCache.invalidate('depts');
        await fetchDeptsData(true);
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete department.', 'error');
      }
    } catch {
      showToast('Error deleting department.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleLoading(true);
    setRoleMsg('');
    try {
      const res = await fetch('/api/admin/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRoleName,
          description: newRoleDesc,
          permissions: newRolePermissions,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Custom role created!', 'success');
        setNewRoleName('');
        setNewRoleDesc('');
        setRoleModalOpen(false);
        await fetchRolesData();
      } else {
        setRoleMsg(data.error || 'Failed to create role.');
      }
    } catch {
      setRoleMsg('Error creating role.');
    } finally {
      setRoleLoading(false);
    }
  };

  const handleDeleteRole = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/admin/roles?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Role removed.', 'success');
        setDeletingRoleId(null);
        await fetchRolesData();
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed deleting role.', 'error');
      }
    } catch {
      showToast('Error deleting role.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setServiceLoading(true);
    setServiceMsg('');
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newServiceName,
          category: newServiceCategory,
          price: newServicePrice,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Service added to catalog!', 'success');
        setNewServiceName('');
        setNewServicePrice('');
        setServiceModalOpen(false);
        await fetchServicesData();
      } else {
        setServiceMsg(data.error || 'Failed to create service.');
      }
    } catch {
      setServiceMsg('Error creating service.');
    } finally {
      setServiceLoading(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/admin/services?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Service removed.', 'success');
        setDeletingServiceId(null);
        await fetchServicesData();
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed deleting service.', 'error');
      }
    } catch {
      showToast('Error deleting service.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRegisterStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffDeptId) {
      showToast('Please select a department first.', 'error');
      return;
    }
    setStaffLoading(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: newStaffName,
          email: newStaffEmail,
          password: newStaffPassword,
          role: newStaffRole,
          shift: newStaffShift,
          departmentId: newStaffDeptId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Staff operator registered.', 'success');
        setNewStaffName('');
        setNewStaffEmail('');
        setNewStaffPassword('');
        setStaffModalOpen(false);
        dashboardCache.invalidate('staff');
        await fetchStaffData(true);
      } else {
        showToast(data.error || 'Failed to register staff.', 'error');
      }
    } catch {
      showToast('Failed creating staff.', 'error');
    } finally {
      setStaffLoading(false);
    }
  };

  const executeDeleteStaff = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/admin/staff?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Staff member deleted.', 'success');
        setDeletingStaffId(null);
        dashboardCache.invalidate('staff');
        await fetchStaffData(true);
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete staff.', 'error');
      }
    } catch {
      showToast('Error deleting staff.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const executeDeleteResort = async (id: string) => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/resorts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Resort deleted.', 'success');
        setDeletingResortId(null);
        dashboardCache.invalidate('resorts');
        await fetchResortsData(true);
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete resort.', 'error');
      }
    } catch {
      showToast('Error deleting resort.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleBookingAction = async (
    reservationId: string,
    action: 'CHECK_IN' | 'CHECK_OUT' | 'CANCEL_MID_STAY'
  ) => {
    setActionLoadingId(reservationId);
    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId, action }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Booking updated successfully.', 'success');
        setSelectedDetailBooking(null);
        dashboardCache.invalidate('overview');
        dashboardCache.invalidate('bookings');
        await Promise.all([fetchOverviewData(true), fetchBookingsData(true)]);
      } else {
        showToast(data.error || 'Action failed.', 'error');
      }
    } catch {
      showToast('Error performing action.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelBooking = async (reservationId: string) => {
    setActionLoadingId(reservationId);
    try {
      const res = await fetch(`/api/book?id=${reservationId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Reservation canceled.', 'success');
        setSelectedDetailBooking(null);
        dashboardCache.invalidate('overview');
        dashboardCache.invalidate('bookings');
        await fetchDashboardData(true);
        if (activeTab === 'bookings') await fetchBookingsData(true);
      } else {
        showToast(data.error || 'Failed to cancel reservation.', 'error');
      }
    } catch {
      showToast('Error canceling reservation.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCompleteTask = async (assignmentId: string) => {
    setActionLoadingId(assignmentId);
    try {
      const res = await fetch('/api/housekeeping', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId }),
      });
      if (res.ok) {
        showToast('Task completed & room released.', 'success');
        await fetchDashboardData(true);
      }
    } catch {
      showToast('Error completing task.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Computed Data
  const uniqueResortsInRooms = useMemo(() => {
    const map = new Map<string, string>();
    (adminData?.rooms || []).forEach((r) => {
      if (r.resort?.id && r.resort?.name) map.set(r.resort.id, r.resort.name);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [adminData?.rooms]);

  const filteredOverviewRooms = useMemo(() => {
    const rooms = adminData?.rooms || [];
    return rooms.filter((r) => {
      const matchesStatus = overviewRoomFilter === 'ALL' || r.status === overviewRoomFilter;
      const q = overviewRoomSearch.toLowerCase();
      const matchesSearch =
        !q ||
        r.roomNum.toLowerCase().includes(q) ||
        r.roomType?.name?.toLowerCase().includes(q) ||
        r.resort?.name?.toLowerCase().includes(q);
      const matchesResort = overviewResortFilter === 'ALL' || r.resortId === overviewResortFilter;
      return matchesStatus && matchesSearch && matchesResort;
    });
  }, [adminData?.rooms, overviewRoomFilter, overviewRoomSearch, overviewResortFilter]);

  const overviewRoomPageSize = 16;
  const totalOverviewRoomPages = Math.ceil(filteredOverviewRooms.length / overviewRoomPageSize) || 1;
  const paginatedOverviewRooms = useMemo(
    () =>
      filteredOverviewRooms.slice(
        (overviewRoomPage - 1) * overviewRoomPageSize,
        overviewRoomPage * overviewRoomPageSize
      ),
    [filteredOverviewRooms, overviewRoomPage]
  );

  const filteredBookings = useMemo(() => {
    if (!Array.isArray(adminBookings)) return [];
    return adminBookings.filter((r) => {
      const matchesStatus =
        bookingFilterStatus === 'ALL'
          ? true
          : bookingFilterStatus === 'ACTIVE_STAYS'
          ? r.status === 'CONFIRMED' && r.room?.status === 'OCCUPIED'
          : r.status === bookingFilterStatus;
      const q = bookingSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        r.guest?.fullName?.toLowerCase().includes(q) ||
        r.guest?.email?.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.room?.resort?.name?.toLowerCase().includes(q);
      const matchesResort =
        bookingResortFilter === 'ALL' || r.room?.resortId === bookingResortFilter;
      return matchesStatus && matchesSearch && matchesResort;
    });
  }, [adminBookings, bookingFilterStatus, bookingSearchQuery, bookingResortFilter]);

  const totalBookingPages = Math.ceil(filteredBookings.length / bookingPageSize) || 1;
  const paginatedBookings = useMemo(
    () =>
      filteredBookings.slice((bookingPage - 1) * bookingPageSize, bookingPage * bookingPageSize),
    [filteredBookings, bookingPage, bookingPageSize]
  );

  const filteredHkRooms = useMemo(() => {
    if (!Array.isArray(hkRooms)) return [];
    return hkRooms.filter((r) => {
      const matchesStatus = hkRoomFilter === 'ALL' || r.status === hkRoomFilter;
      const q = hkSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        r.roomNum?.toLowerCase().includes(q) ||
        r.roomType?.name?.toLowerCase().includes(q) ||
        r.resort?.name?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [hkRooms, hkRoomFilter, hkSearchQuery]);

  const totalHkPages = Math.ceil(filteredHkRooms.length / hkPageSize) || 1;
  const paginatedHkRooms = useMemo(
    () => filteredHkRooms.slice((hkPage - 1) * hkPageSize, hkPage * hkPageSize),
    [filteredHkRooms, hkPage]
  );

  const filteredStaff = useMemo(() => {
    if (!Array.isArray(staffsList)) return [];
    return staffsList.filter((s) => {
      const q = staffSearchQuery.toLowerCase();
      const nameVal = (s.fullName || s.name || '').toLowerCase();
      const matchesSearch = !q || nameVal.includes(q) || s.email?.toLowerCase().includes(q);
      const matchesRole = staffRoleFilter === 'ALL' || s.role === staffRoleFilter;
      const matchesShift = staffShiftFilter === 'ALL' || s.shift === staffShiftFilter;
      return matchesSearch && matchesRole && matchesShift;
    });
  }, [staffsList, staffSearchQuery, staffRoleFilter, staffShiftFilter]);

  const totalStaffPages = Math.ceil(filteredStaff.length / staffPageSize) || 1;
  const paginatedStaff = useMemo(
    () => filteredStaff.slice((staffPage - 1) * staffPageSize, staffPage * staffPageSize),
    [filteredStaff, staffPage]
  );

  const filteredDepts = useMemo(() => {
    if (!Array.isArray(depts)) return [];
    return depts.filter((d) => {
      const q = deptSearchQuery.toLowerCase();
      return !q || d.name?.toLowerCase().includes(q) || d.managerName?.toLowerCase().includes(q);
    });
  }, [depts, deptSearchQuery]);

  const totalDeptPages = Math.ceil(filteredDepts.length / deptPageSize) || 1;
  const paginatedDepts = useMemo(
    () => filteredDepts.slice((deptPage - 1) * deptPageSize, deptPage * deptPageSize),
    [filteredDepts, deptPage]
  );

  const allPayments = useMemo(() => {
    if (!Array.isArray(adminBookings)) return [];
    return adminBookings
      .flatMap((r) => (r.payments || []).map((p) => ({ ...p, booking: r })))
      .sort((a, b) => {
        const ta = a.paidAt ? new Date(a.paidAt).getTime() : 0;
        const tb = b.paidAt ? new Date(b.paidAt).getTime() : 0;
        return tb - ta;
      });
  }, [adminBookings]);

  const filteredPayments = useMemo(() => {
    return allPayments.filter((p) => {
      const q = financeSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.method.toLowerCase().includes(q) ||
        p.booking?.guest?.fullName?.toLowerCase().includes(q);
      const matchesStatus = financeStatusFilter === 'ALL' || p.status === financeStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allPayments, financeSearchQuery, financeStatusFilter]);

  const totalFinancePages = Math.ceil(filteredPayments.length / financePageSize) || 1;
  const paginatedPayments = useMemo(
    () =>
      filteredPayments.slice((financePage - 1) * financePageSize, financePage * financePageSize),
    [filteredPayments, financePage]
  );

  const auditLogs = useMemo(() => {
    const logs: AuditLogItem[] = [];
    adminBookings.forEach((b) => {
      logs.push({
        id: `audit-${b.id}`,
        action: 'BOOKING_CREATED',
        user: b.guest?.fullName || 'Guest',
        timestamp: b.createdAt,
        details: `Reservation for Room ${b.room?.roomNum || 'N/A'} (${
          b.room?.resort?.name || 'Resort'
        })`,
        ip: '192.168.1.104',
      });
      if (b.status === 'CONFIRMED') {
        logs.push({
          id: `audit-conf-${b.id}`,
          action: 'PAYMENT_CONFIRMED',
          user: b.guest?.fullName || 'Guest',
          timestamp: b.payments?.[0]?.paidAt || b.createdAt,
          details: `Confirmed stay total $${Number(b.totalAmount).toFixed(0)}`,
          ip: '10.0.0.12',
        });
      }
      if (b.status === 'CANCELED') {
        logs.push({
          id: `audit-canc-${b.id}`,
          action: 'BOOKING_CANCELED',
          user: b.guest?.fullName || 'Guest',
          timestamp: b.createdAt,
          details: `Canceled reservation for Room ${b.room?.roomNum || 'N/A'}`,
          ip: '10.0.0.18',
        });
      }
    });
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [adminBookings]);

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      const q = auditSearchQuery.toLowerCase();
      const matchesSearch =
        !q || l.user.toLowerCase().includes(q) || l.details.toLowerCase().includes(q);
      const matchesAction = auditActionFilter === 'ALL' || l.action === auditActionFilter;
      return matchesSearch && matchesAction;
    });
  }, [auditLogs, auditSearchQuery, auditActionFilter]);

  const totalAuditPages = Math.ceil(filteredAuditLogs.length / auditPageSize) || 1;
  const paginatedAuditLogs = useMemo(
    () =>
      filteredAuditLogs.slice((auditPage - 1) * auditPageSize, auditPage * auditPageSize),
    [filteredAuditLogs, auditPage]
  );

  const filteredServices = useMemo(() => {
    return servicesList.filter((s) => {
      const q = serviceSearchQuery.toLowerCase();
      return (
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.category?.toLowerCase().includes(q) ||
        s.staffName?.toLowerCase().includes(q)
      );
    });
  }, [servicesList, serviceSearchQuery]);

  const totalServicePages = Math.ceil(filteredServices.length / servicePageSize) || 1;
  const paginatedServices = useMemo(
    () =>
      filteredServices.slice((servicePage - 1) * servicePageSize, servicePage * servicePageSize),
    [filteredServices, servicePage]
  );

  const filteredResorts = useMemo(() => {
    return resortsList.filter((resort) => {
      const q = resortSearchQuery.toLowerCase();
      return (
        !q ||
        resort.name?.toLowerCase().includes(q) ||
        resort.location?.toLowerCase().includes(q)
      );
    });
  }, [resortsList, resortSearchQuery]);

  const totalResortPages = Math.ceil(filteredResorts.length / resortPageSize) || 1;
  const paginatedResorts = useMemo(
    () => filteredResorts.slice((resortPage - 1) * resortPageSize, resortPage * resortPageSize),
    [filteredResorts, resortPage]
  );

  const filteredStaffAssignments = useMemo(() => {
    if (staffTaskFilter === 'ALL') return staffAssignments;
    return staffAssignments.filter((a) => a.status === staffTaskFilter);
  }, [staffAssignments, staffTaskFilter]);

  const exportBookingsCSV = () => {
    if (filteredBookings.length === 0) return;
    const headers = ['Booking ID', 'Guest Name', 'Resort', 'Room', 'Check In', 'Check Out', 'Status', 'Amount'];
    const rows = filteredBookings.map((b) => [
      b.id,
      `"${b.guest?.fullName || ''}"`,
      `"${b.room?.resort?.name || ''}"`,
      b.room?.roomNum || '',
      b.checkIn,
      b.checkOut,
      b.status,
      b.totalAmount,
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `bookings_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportFinanceCSV = () => {
    if (filteredPayments.length === 0) return;
    const headers = ['Payment ID', 'Reservation ID', 'Guest Name', 'Amount', 'Method', 'Status', 'Paid At'];
    const rows = filteredPayments.map((p) => [
      p.id,
      p.reservationId,
      `"${p.booking?.guest?.fullName || ''}"`,
      p.amount,
      `"${p.method}"`,
      p.status,
      p.paidAt || 'Pending',
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `finance_payments_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen bg-[#141414] flex flex-col p-6 space-y-6">
        <KPIGridSkeleton count={5} />
        <DashboardTableSkeleton rows={8} cols={6} />
      </div>
    );
  }

  const rawRole = sessionUser?.role;
  const rawType = sessionUser?.type;
  const userRole = rawRole ? String(rawRole).toUpperCase() : rawType === 'staff' ? 'STAFF' : 'GUEST';
  const isAdmin = userRole === 'ADMIN';
  const isStaff = userRole === 'STAFF';
  const isGuest = !isAdmin && !isStaff;

  const occupancyPct = adminData?.stats?.totalRooms
    ? Math.round((adminData.stats.occupiedRooms / adminData.stats.totalRooms) * 100)
    : 0;

  return (
    <div className="w-full min-h-screen md:h-screen bg-[#0D0D0D] text-[#E5E5E5] flex md:overflow-hidden">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[60] px-5 py-3.5 rounded-xl border backdrop-blur-md shadow-2xl flex items-center gap-3 animate-fade-in max-w-sm ${
            toastType === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
          }`}
        >
          {toastType === 'success' ? (
            <CheckCircle className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          )}
          <span className="text-xs font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm md:hidden flex"
          onClick={() => setIsMobileOpen(false)}
        >
          <aside
            className="w-72 bg-[#111111] border-r border-white/[0.08] flex flex-col h-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-white/[0.08] flex justify-between items-center shrink-0">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-brand-accent/15 border border-brand-accent/30 flex items-center justify-center">
                  <Compass className="h-4 w-4 text-brand-accent" />
                </div>
                <span className="font-heading text-base font-semibold tracking-wider text-white">
                  BOOKME<span className="text-brand-accent">.COM</span>
                </span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setIsMobileOpen(false)}
                className="p-1.5 rounded-lg text-[#8A8A8A] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <DashboardSidebarNav
              userRole={userRole}
              activeTab={activeTab}
              guestTab={guestTab}
              staffTab={staffTab}
              onSelectAdmin={(t) => {
                handleTabChange(t);
                setIsMobileOpen(false);
              }}
              onSelectGuest={(t) => {
                handleGuestTabChange(t);
                setIsMobileOpen(false);
              }}
              onSelectStaff={(t) => {
                handleStaffTabChange(t);
                setIsMobileOpen(false);
              }}
              isCollapsed={false}
              sessionUser={sessionUser}
              onSignOut={() => signOut({ callbackUrl: '/' })}
              adminCounts={{
                dirtyRooms: adminData?.stats?.dirtyRooms,
                bookingsCount: adminBookings.length || undefined,
                staffCount: staffsList.length || undefined,
                deptsCount: depts.length || undefined,
                rolesCount: rolesList.length || undefined,
                servicesCount: servicesList.length || undefined,
                resortsCount: resortsList.length || undefined,
              }}
            />
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex border-r border-white/[0.08] bg-[#111111] flex-col transition-all duration-300 relative select-none shrink-0 h-full ${
          isSidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-12 z-40 bg-[#1A1A1A] border border-white/15 text-[#A0A0A0] hover:text-white p-1 rounded-full shadow-lg cursor-pointer transition-colors"
          title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          <ChevronLeft
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              isSidebarCollapsed ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div
          className={`h-16 shrink-0 border-b border-white/[0.08] px-4 flex items-center ${
            isSidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-brand-accent/14 border border-brand-accent/30 flex items-center justify-center shrink-0">
              <Compass className="h-4 w-4 text-brand-accent" />
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-heading text-base font-semibold tracking-wider text-white block leading-none">
                  BOOKME<span className="text-brand-accent">.COM</span>
                </span>
                <span className="text-[9px] uppercase tracking-[0.16em] text-[#7A7A7A] block mt-0.5">
                  Hospitality OS
                </span>
              </div>
            )}
          </Link>
        </div>

        <DashboardSidebarNav
          userRole={userRole}
          activeTab={activeTab}
          guestTab={guestTab}
          staffTab={staffTab}
          onSelectAdmin={handleTabChange}
          onSelectGuest={handleGuestTabChange}
          onSelectStaff={handleStaffTabChange}
          isCollapsed={isSidebarCollapsed}
          sessionUser={sessionUser}
          onSignOut={() => signOut({ callbackUrl: '/' })}
          adminCounts={{
            dirtyRooms: adminData?.stats?.dirtyRooms,
            bookingsCount: adminBookings.length || undefined,
            staffCount: staffsList.length || undefined,
            deptsCount: depts.length || undefined,
            rolesCount: rolesList.length || undefined,
            servicesCount: servicesList.length || undefined,
            resortsCount: resortsList.length || undefined,
          }}
        />
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 md:h-screen flex flex-col min-w-0 md:overflow-hidden relative bg-[#141414]">
        <DashboardTopHeader
          isAdmin={isAdmin}
          activeTab={activeTab}
          onOpenMobileDrawer={() => setIsMobileOpen(true)}
          onRefresh={refreshActiveTab}
          isSyncing={isSyncing}
        />

        <div className="flex-1 flex flex-col min-h-0 p-4 sm:p-6 md:p-7 max-w-[1440px] w-full mx-auto space-y-6 md:overflow-hidden">
          {/* ─── GUEST PORTAL ─── */}
          {isGuest && (
            <div className="flex-1 flex flex-col min-h-0 md:overflow-hidden space-y-6">
              {guestTab === 'reservations' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-8 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">My Reservations</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Track stays, complete pending payments, or manage cancellations
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push('/resorts')}
                      className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Book New Stay
                    </button>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-5 space-y-4">
                    {guestData.reservations.length === 0 ? (
                      <div className="text-center py-16 space-y-4">
                        <Calendar className="h-12 w-12 text-[#8A8A8A] mx-auto opacity-40" />
                        <p className="text-[#8A8A8A] text-sm">
                          You have no active or past reservations yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => router.push('/resorts')}
                          className="bg-brand-accent hover:bg-brand-accent-hover text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer"
                        >
                          Explore Luxury Resorts
                        </button>
                      </div>
                    ) : (
                      guestData.reservations.map((res) => (
                        <div
                          key={res.id}
                          className="p-4 sm:p-5 rounded-2xl bg-[#141414] border border-white/8 flex flex-col lg:flex-row justify-between lg:items-center gap-4 hover:border-white/15 transition-all"
                        >
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                            {res.room?.resort?.images?.[0] && (
                              <div className="relative w-full sm:w-28 h-32 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-white/8">
                                <SafeImage
                                  src={res.room.resort.images[0]}
                                  alt={res.room.resort.name || 'Resort'}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            )}
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-heading text-lg text-white">
                                  {res.room?.resort?.name || `Room ${res.room?.roomNum}`}
                                </span>
                                <StatusBadge status={res.status} />
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A0A0A0]">
                                <span>
                                  Room {res.room?.roomNum} &bull; {res.room?.roomType?.name}
                                </span>
                                {res.room?.resort?.location && (
                                  <span className="flex items-center gap-1 text-[#8A8A8A]">
                                    <MapPin className="h-3 w-3 text-brand-accent" />
                                    {res.room.resort.location}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[#D6D3CE]">
                                {new Date(res.checkIn).toLocaleDateString()} &rarr;{' '}
                                {new Date(res.checkOut).toLocaleDateString()} &bull;{' '}
                                <span className="text-brand-accent font-bold font-mono">
                                  ${Number(res.totalAmount).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            {res.status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => router.push(`/checkout/${res.id}`)}
                                className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                              >
                                <CreditCard className="h-3.5 w-3.5" /> Complete Payment
                              </button>
                            )}
                            {res.room?.resort?.id && (
                              <button
                                type="button"
                                onClick={() => router.push(`/resorts/${res.room!.resort!.id}`)}
                                className="border border-white/12 hover:border-white/25 text-[#D6D3CE] hover:text-white px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                              >
                                View Resort
                              </button>
                            )}
                            {res.status !== 'CANCELED' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === res.id}
                                onClick={() => {
                                  setConfirmCancelBooking(res);
                                  setCancelOpenedAt(Date.now());
                                  setCancelAgreed(false);
                                }}
                                className="bg-rose-500/12 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 px-3.5 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer"
                              >
                                {actionLoadingId === res.id ? 'Canceling...' : 'Cancel'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {guestTab === 'favorites' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-8 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8">
                    <h2 className="font-heading text-2xl text-white">Saved Favorites</h2>
                    <p className="text-xs text-[#8A8A8A] mt-0.5">
                      Your shortlisted luxury sanctuaries
                    </p>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-5">
                    {guestData.favorites.length === 0 ? (
                      <div className="text-center py-16 space-y-4">
                        <Sparkles className="h-12 w-12 text-[#8A8A8A] mx-auto opacity-40" />
                        <p className="text-[#8A8A8A] text-sm">
                          You haven&apos;t saved any resorts yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => router.push('/resorts')}
                          className="bg-brand-accent hover:bg-brand-accent-hover text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer"
                        >
                          Browse Destinations
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {guestData.favorites.map((fav) => (
                          <div
                            key={fav.id}
                            className="rounded-2xl border border-white/8 bg-[#141414] overflow-hidden p-4 space-y-3.5 flex flex-col justify-between"
                          >
                            <div className="space-y-3">
                              <div className="relative h-40 w-full rounded-xl overflow-hidden">
                                <SafeImage
                                  src={fav.resort?.images?.[0]}
                                  alt={fav.resort?.name || 'Resort'}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="flex justify-between items-start gap-2">
                                <h3 className="font-heading text-lg text-white truncate">
                                  {fav.resort?.name}
                                </h3>
                                <span className="text-xs font-bold text-brand-accent font-mono shrink-0">
                                  &#9733; {fav.resort?.rating?.toFixed(1)}
                                </span>
                              </div>
                              <p className="text-xs text-[#8A8A8A] line-clamp-2">
                                {fav.resort?.description}
                              </p>
                              <span className="text-[11px] text-brand-accent font-semibold flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {fav.resort?.location}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => router.push(`/resorts/${fav.resort?.id}`)}
                              className="w-full bg-brand-accent/15 hover:bg-brand-accent text-brand-accent hover:text-white border border-brand-accent/30 font-bold uppercase text-xs py-2.5 rounded-xl transition-all cursor-pointer"
                            >
                              View &amp; Book Resort
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {guestTab === 'profile' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-8 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8">
                    <h2 className="font-heading text-2xl text-white">Guest Profile</h2>
                    <p className="text-xs text-[#8A8A8A] mt-0.5">
                      Keep arrival contact &amp; identification details up to date
                    </p>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-[#141414] p-5 rounded-xl border border-white/8 flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-brand-accent/15 border border-brand-accent/30 flex items-center justify-center text-brand-accent font-bold text-lg shrink-0">
                          {sessionUser?.name?.[0] || 'G'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-white text-sm truncate">
                            {guestData.guest?.fullName || sessionUser?.name}
                          </h3>
                          <span className="text-xs text-[#8A8A8A] block truncate">
                            {guestData.guest?.email || sessionUser?.email}
                          </span>
                        </div>
                      </div>
                      <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                        <span className="text-[10px] text-[#8A8A8A] font-bold uppercase tracking-wider">
                          Total Bookings
                        </span>
                        <span className="block text-2xl font-bold text-brand-accent font-mono mt-1">
                          {guestData.reservations.length}
                        </span>
                      </div>
                      <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                        <span className="text-[10px] text-[#8A8A8A] font-bold uppercase tracking-wider">
                          Saved Favorites
                        </span>
                        <span className="block text-2xl font-bold text-white font-mono mt-1">
                          {guestData.favorites.length}
                        </span>
                      </div>
                    </div>

                    <form
                      onSubmit={handleGuestProfileSave}
                      className="bg-[#141414] p-5 sm:p-6 rounded-2xl border border-white/8 space-y-4 max-w-2xl"
                    >
                      <h3 className="font-heading text-xl text-white">Update Account Details</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                            Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={profileForm.fullName}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                            }
                            className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, phone: e.target.value }))
                            }
                            placeholder="+1 (555) 000-0000"
                            className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                            Nationality
                          </label>
                          <input
                            type="text"
                            value={profileForm.nationality}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, nationality: e.target.value }))
                            }
                            placeholder="e.g. United States"
                            className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                            Passport / ID Number
                          </label>
                          <input
                            type="text"
                            value={profileForm.idProofNum}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, idProofNum: e.target.value }))
                            }
                            placeholder="For expedited check-in"
                            className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                            New Password (Optional, min 6 chars)
                          </label>
                          <input
                            type="password"
                            value={profileForm.password}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, password: e.target.value }))
                            }
                            placeholder="Leave blank to keep existing password"
                            className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{profileSaving ? 'Saving...' : 'Save Changes'}</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── STAFF PORTAL ─── */}
          {isStaff && (
            <div className="flex-1 flex flex-col min-h-0 md:overflow-hidden space-y-6">
              {staffTab === 'queue' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-8 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Assigned Tasks Queue</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Housekeeping &amp; engineering tasks assigned to your shift
                      </p>
                    </div>
                    <div className="flex gap-1.5 text-[10px] font-bold uppercase">
                      {(['ALL', 'PENDING', 'COMPLETED'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setStaffTaskFilter(f)}
                          className={`px-3 py-1.5 rounded-full border cursor-pointer ${
                            staffTaskFilter === f
                              ? 'bg-brand-accent text-white border-brand-accent'
                              : 'bg-white/5 text-[#8A8A8A] border-white/8 hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-5">
                    {filteredStaffAssignments.length === 0 ? (
                      <div className="text-center py-16 text-[#8A8A8A] text-sm">
                        No tasks match the selected filter.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredStaffAssignments.map((a) => (
                          <div
                            key={a.id}
                            className={`p-5 rounded-2xl border ${
                              a.status === 'COMPLETED'
                                ? 'bg-[#141414]/60 border-white/5 opacity-70'
                                : 'bg-[#141414] border-white/10'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-3">
                              <div>
                                <h3 className="font-heading text-lg text-white">
                                  Room {a.room?.roomNum}
                                </h3>
                                <span className="text-xs text-[#A0A0A0] block">
                                  {a.room?.resort?.name} &bull; {a.room?.roomType?.name} (Floor{' '}
                                  {a.room?.floor})
                                </span>
                              </div>
                              <StatusBadge status={a.status} />
                            </div>
                            <div className="mt-5 pt-4 border-t border-white/8 flex justify-between items-center text-xs">
                              <div>
                                <span className="block text-[9px] text-[#8A8A8A] uppercase font-bold">
                                  Task Type
                                </span>
                                <span className="text-white font-semibold">{a.taskType}</span>
                              </div>
                              {a.status !== 'COMPLETED' && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId === a.id}
                                  onClick={() => handleCompleteTask(a.id)}
                                  className="rounded-xl bg-brand-accent px-4 py-2 font-bold uppercase text-[10px] text-white hover:bg-brand-accent-hover transition-all cursor-pointer"
                                >
                                  {actionLoadingId === a.id ? 'Completing...' : 'Mark Done'}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {staffTab === 'profile' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-8 border border-white/8 space-y-6">
                  <div className="pb-5 border-b border-white/8">
                    <h2 className="font-heading text-2xl text-white">Operator Profile</h2>
                    <p className="text-xs text-[#8A8A8A] mt-0.5">
                      Shift credentials and department assignment
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                      <span className="text-[10px] text-[#8A8A8A] uppercase font-bold">Operator</span>
                      <span className="block text-base font-semibold text-white mt-1">
                        {staffProfile?.fullName || sessionUser?.name}
                      </span>
                      <span className="block text-xs text-[#8A8A8A] mt-0.5">
                        {staffProfile?.email || sessionUser?.email}
                      </span>
                    </div>
                    <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                      <span className="text-[10px] text-[#8A8A8A] uppercase font-bold">
                        Department
                      </span>
                      <span className="block text-base font-semibold text-brand-accent mt-1">
                        {staffProfile?.department?.name || sessionUser?.department || 'Operations'}
                      </span>
                      <span className="block text-xs text-[#8A8A8A] mt-0.5">
                        Lead: {staffProfile?.department?.managerName || 'Resort Admin'}
                      </span>
                    </div>
                    <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                      <span className="text-[10px] text-[#8A8A8A] uppercase font-bold">
                        Assigned Shift
                      </span>
                      <span className="block text-base font-semibold text-white mt-1">
                        {staffProfile?.shift || 'Day'} Shift
                      </span>
                      <span className="block text-xs text-[#8A8A8A] mt-0.5">
                        Role: {staffProfile?.role || userRole}
                      </span>
                    </div>
                    <div className="bg-[#141414] p-5 rounded-xl border border-white/8">
                      <span className="text-[10px] text-[#8A8A8A] uppercase font-bold">
                        Completed Tasks
                      </span>
                      <span className="block text-2xl font-bold text-emerald-400 font-mono mt-1">
                        {staffAssignments.filter((a) => a.status === 'COMPLETED').length} /{' '}
                        {staffAssignments.length}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── ADMIN PORTAL ─── */}
          {isAdmin && (
            <div className="flex-1 flex flex-col min-h-0 md:overflow-hidden space-y-5">
              {activeTab === 'overview' && (
                <AdminOverviewTab
                  adminData={adminData}
                  occupancyPct={occupancyPct}
                  uniqueResortsInRooms={uniqueResortsInRooms}
                  overviewResortFilter={overviewResortFilter}
                  setOverviewResortFilter={setOverviewResortFilter}
                  overviewRoomFilter={overviewRoomFilter}
                  setOverviewRoomFilter={setOverviewRoomFilter}
                  overviewRoomSearch={overviewRoomSearch}
                  setOverviewRoomSearch={setOverviewRoomSearch}
                  overviewRoomPage={overviewRoomPage}
                  setOverviewRoomPage={setOverviewRoomPage}
                  totalOverviewRoomPages={totalOverviewRoomPages}
                  paginatedOverviewRooms={paginatedOverviewRooms}
                  filteredOverviewRoomsCount={filteredOverviewRooms.length}
                  onNavigateTab={handleTabChange}
                  onDispatchRoomTask={(roomId) => {
                    setAssignRoomId(roomId);
                    setAssignModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'bookings' && (
                <AdminBookingsTab
                  adminBookings={adminBookings}
                  filteredBookingsCount={filteredBookings.length}
                  paginatedBookings={paginatedBookings}
                  tabLoading={tabLoading}
                  bookingPage={bookingPage}
                  setBookingPage={setBookingPage}
                  bookingPageSize={bookingPageSize}
                  setBookingPageSize={setBookingPageSize}
                  totalBookingPages={totalBookingPages}
                  bookingSearchQuery={bookingSearchQuery}
                  setBookingSearchQuery={setBookingSearchQuery}
                  bookingResortFilter={bookingResortFilter}
                  setBookingResortFilter={setBookingResortFilter}
                  bookingFilterStatus={bookingFilterStatus}
                  setBookingFilterStatus={setBookingFilterStatus}
                  uniqueResortsInRooms={uniqueResortsInRooms}
                  actionLoadingId={actionLoadingId}
                  onExportCSV={exportBookingsCSV}
                  onSelectDetail={setSelectedDetailBooking}
                  onBookingAction={handleBookingAction}
                  onCancelBooking={handleCancelBooking}
                />
              )}

              {activeTab === 'rooms' && (
                <AdminHousekeepingTab
                  hkRooms={hkRooms}
                  filteredHkRoomsCount={filteredHkRooms.length}
                  paginatedHkRooms={paginatedHkRooms}
                  hkRoomFilter={hkRoomFilter}
                  setHkRoomFilter={setHkRoomFilter}
                  hkSearchQuery={hkSearchQuery}
                  setHkSearchQuery={setHkSearchQuery}
                  hkPage={hkPage}
                  setHkPage={setHkPage}
                  totalHkPages={totalHkPages}
                  tabLoading={tabLoading}
                  onOpenAssignModal={(roomId) => {
                    if (roomId) setAssignRoomId(roomId);
                    setAssignModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'staff' && (
                <AdminStaffTab
                  staffsList={staffsList}
                  filteredStaffCount={filteredStaff.length}
                  paginatedStaff={paginatedStaff}
                  staffSearchQuery={staffSearchQuery}
                  setStaffSearchQuery={setStaffSearchQuery}
                  staffRoleFilter={staffRoleFilter}
                  setStaffRoleFilter={setStaffRoleFilter}
                  staffShiftFilter={staffShiftFilter}
                  setStaffShiftFilter={setStaffShiftFilter}
                  staffPage={staffPage}
                  setStaffPage={setStaffPage}
                  totalStaffPages={totalStaffPages}
                  tabLoading={tabLoading}
                  deletingStaffId={deletingStaffId}
                  setDeletingStaffId={setDeletingStaffId}
                  actionLoadingId={actionLoadingId}
                  onExecuteDeleteStaff={executeDeleteStaff}
                  onOpenStaffModal={() => setStaffModalOpen(true)}
                />
              )}

              {activeTab === 'roles' && (
                <AdminRolesTab
                  rolesList={rolesList}
                  tabLoading={tabLoading}
                  deletingRoleId={deletingRoleId}
                  setDeletingRoleId={setDeletingRoleId}
                  actionLoadingId={actionLoadingId}
                  onDeleteRole={handleDeleteRole}
                  onOpenRoleModal={() => setRoleModalOpen(true)}
                />
              )}

              {activeTab === 'depts' && (
                <AdminDeptsTab
                  depts={depts}
                  filteredDeptsCount={filteredDepts.length}
                  paginatedDepts={paginatedDepts}
                  deptSearchQuery={deptSearchQuery}
                  setDeptSearchQuery={setDeptSearchQuery}
                  deptPage={deptPage}
                  setDeptPage={setDeptPage}
                  totalDeptPages={totalDeptPages}
                  tabLoading={tabLoading}
                  deletingDeptId={deletingDeptId}
                  setDeletingDeptId={setDeletingDeptId}
                  actionLoadingId={actionLoadingId}
                  onExecuteDeleteDept={executeDeleteDept}
                  onOpenDeptModal={() => setDeptModalOpen(true)}
                />
              )}

              {activeTab === 'services' && (
                <AdminServicesTab
                  servicesList={servicesList}
                  filteredServicesCount={filteredServices.length}
                  paginatedServices={paginatedServices}
                  serviceSearchQuery={serviceSearchQuery}
                  setServiceSearchQuery={setServiceSearchQuery}
                  servicePage={servicePage}
                  setServicePage={setServicePage}
                  totalServicePages={totalServicePages}
                  tabLoading={tabLoading}
                  deletingServiceId={deletingServiceId}
                  setDeletingServiceId={setDeletingServiceId}
                  actionLoadingId={actionLoadingId}
                  onDeleteService={handleDeleteService}
                  onOpenServiceModal={() => setServiceModalOpen(true)}
                />
              )}

              {activeTab === 'finance' && (
                <AdminFinanceTab
                  allPayments={allPayments}
                  filteredPaymentsCount={filteredPayments.length}
                  paginatedPayments={paginatedPayments}
                  financeSearchQuery={financeSearchQuery}
                  setFinanceSearchQuery={setFinanceSearchQuery}
                  financeStatusFilter={financeStatusFilter}
                  setFinanceStatusFilter={setFinanceStatusFilter}
                  financePage={financePage}
                  setFinancePage={setFinancePage}
                  totalFinancePages={totalFinancePages}
                  tabLoading={tabLoading}
                  onExportCSV={exportFinanceCSV}
                />
              )}

              {activeTab === 'audits' && (
                <AdminAuditsTab
                  filteredAuditLogsCount={filteredAuditLogs.length}
                  paginatedAuditLogs={paginatedAuditLogs}
                  auditSearchQuery={auditSearchQuery}
                  setAuditSearchQuery={setAuditSearchQuery}
                  auditActionFilter={auditActionFilter}
                  setAuditActionFilter={setAuditActionFilter}
                  auditPage={auditPage}
                  setAuditPage={setAuditPage}
                  totalAuditPages={totalAuditPages}
                  tabLoading={tabLoading}
                />
              )}

              {activeTab === 'resorts' && (
                <AdminResortsTab
                  resortsList={resortsList}
                  filteredResortsCount={filteredResorts.length}
                  paginatedResorts={paginatedResorts}
                  resortSearchQuery={resortSearchQuery}
                  setResortSearchQuery={setResortSearchQuery}
                  resortPage={resortPage}
                  setResortPage={setResortPage}
                  totalResortPages={totalResortPages}
                  tabLoading={tabLoading}
                  deletingResortId={deletingResortId}
                  setDeletingResortId={setDeletingResortId}
                  actionLoadingId={actionLoadingId}
                  onExecuteDeleteResort={executeDeleteResort}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* ─── MODALS ─── */}
      <BookingDetailModal
        booking={selectedDetailBooking}
        actionLoadingId={actionLoadingId}
        onClose={() => setSelectedDetailBooking(null)}
        onBookingAction={handleBookingAction}
        onCancelBooking={handleCancelBooking}
      />

      <AssignTaskModal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        onSubmit={handleAssignTask}
        assignRoomId={assignRoomId}
        setAssignRoomId={setAssignRoomId}
        assignStaffId={assignStaffId}
        setAssignStaffId={setAssignStaffId}
        assignTaskType={assignTaskType}
        setAssignTaskType={setAssignTaskType}
        hkRooms={hkRooms}
        hkStaff={hkStaff}
        assignLoading={assignLoading}
      />

      <RegisterStaffModal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        onSubmit={handleRegisterStaff}
        newStaffName={newStaffName}
        setNewStaffName={setNewStaffName}
        newStaffEmail={newStaffEmail}
        setNewStaffEmail={setNewStaffEmail}
        newStaffPassword={newStaffPassword}
        setNewStaffPassword={setNewStaffPassword}
        newStaffRole={newStaffRole}
        setNewStaffRole={setNewStaffRole}
        newStaffShift={newStaffShift}
        setNewStaffShift={setNewStaffShift}
        newStaffDeptId={newStaffDeptId}
        setNewStaffDeptId={setNewStaffDeptId}
        rolesList={rolesList}
        depts={depts}
        staffLoading={staffLoading}
      />

      <CreateRoleModal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        onSubmit={handleCreateRole}
        newRoleName={newRoleName}
        setNewRoleName={setNewRoleName}
        newRoleDesc={newRoleDesc}
        setNewRoleDesc={setNewRoleDesc}
        newRolePermissions={newRolePermissions}
        setNewRolePermissions={setNewRolePermissions}
        roleMsg={roleMsg}
        roleLoading={roleLoading}
      />

      <AddServiceModal
        open={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        onSubmit={handleCreateService}
        newServiceName={newServiceName}
        setNewServiceName={setNewServiceName}
        newServiceCategory={newServiceCategory}
        setNewServiceCategory={setNewServiceCategory}
        newServicePrice={newServicePrice}
        setNewServicePrice={setNewServicePrice}
        serviceMsg={serviceMsg}
        serviceLoading={serviceLoading}
      />

      <CreateDeptModal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        onSubmit={handleCreateDept}
        newDeptName={newDeptName}
        setNewDeptName={setNewDeptName}
        newDeptManager={newDeptManager}
        setNewDeptManager={setNewDeptManager}
        deptLoading={deptLoading}
      />

      <CancellationModal
        booking={confirmCancelBooking}
        cancelOpenedAt={cancelOpenedAt}
        cancelAgreed={cancelAgreed}
        setCancelAgreed={setCancelAgreed}
        actionLoadingId={actionLoadingId}
        onClose={() => setConfirmCancelBooking(null)}
        onConfirm={(targetId) => {
          setConfirmCancelBooking(null);
          handleCancelBooking(targetId);
        }}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen bg-[#141414] flex flex-col p-6 space-y-6">
          <KPIGridSkeleton count={5} />
          <DashboardTableSkeleton rows={8} cols={6} />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
