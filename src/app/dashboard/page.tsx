'use client';
import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import {
  Compass,
  Calendar,
  User,
  DollarSign,
  Layers,
  CheckCircle,
  Activity,
  Plus,
  Building,
  Users,
  FileSpreadsheet,
  Trash2,
  ShieldAlert,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Search,
  X,
  Menu,
  Sparkles,
  RefreshCw,
  Edit,
  ShieldCheck,
  ExternalLink,
  Eye,
  CreditCard,
  MapPin,
  Save,
} from 'lucide-react';
import {
  DashboardTableSkeleton,
  KPIGridSkeleton,
  RoomsBoardSkeleton,
  ResortGridSkeleton,
  AuditLogsSkeleton,
} from '@/components/SkeletonLoaders';
import { dashboardCache } from '@/lib/dashboardCache';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'rooms'
  | 'depts'
  | 'staff'
  | 'roles'
  | 'services'
  | 'finance'
  | 'audits'
  | 'resorts';
type GuestTab = 'reservations' | 'favorites' | 'profile';
type StaffTab = 'queue' | 'profile';

interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
  type?: string;
  department?: string;
}

interface RoomTypeItem {
  id: string;
  name: string;
  basePrice?: number | string;
}

interface ResortSummary {
  id: string;
  name: string;
  location?: string;
  rating?: number;
  description?: string;
  images?: string[];
}

interface RoomItem {
  id: string;
  roomNum: string;
  floor: string;
  status: string;
  resortId?: string;
  resort?: ResortSummary;
  roomType?: RoomTypeItem;
}

interface PaymentItem {
  id: string;
  reservationId: string;
  amount: number | string;
  method: string;
  status: string;
  paidAt: string | null;
}

interface ReservationItem {
  id: string;
  checkIn: string;
  checkOut: string;
  numGuests: number;
  status: string;
  totalAmount: number | string;
  createdAt: string;
  guest?: {
    id: string;
    fullName: string;
    email: string;
    phone?: string;
  };
  room?: RoomItem;
  payments?: PaymentItem[];
}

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

interface StaffItem {
  id: string;
  fullName?: string;
  name?: string;
  email: string;
  role: string;
  shift: string;
  departmentId: string;
  department?: {
    id: string;
    name: string;
    managerName?: string;
  };
}

interface DepartmentItem {
  id: string;
  name: string;
  managerName: string;
  staffs?: StaffItem[];
  _count?: { staff?: number };
}

interface RoleItem {
  id: string;
  name: string;
  description?: string;
  permissions?: string[];
  staffCount?: number;
}

interface ServiceItem {
  id: string;
  name: string;
  category: string;
  price: number | string;
  staffName?: string;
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

interface AdminOverviewData {
  stats?: {
    totalRooms: number;
    occupiedRooms: number;
    dirtyRooms: number;
    maintenanceRooms: number;
    availableRooms: number;
    totalRevenue: number;
  };
  payments?: PaymentItem[];
  rooms?: RoomItem[];
  staffList?: StaffItem[];
  reservations?: ReservationItem[];
}

const ADMIN_TABS: AdminTab[] = [
  'overview',
  'bookings',
  'rooms',
  'depts',
  'staff',
  'roles',
  'services',
  'finance',
  'audits',
  'resorts',
];

function getPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  const styles =
    s === 'CONFIRMED' || s === 'COMPLETED' || s === 'AVAILABLE'
      ? 'bg-emerald-500/12 text-emerald-400 border-emerald-500/25'
      : s === 'PENDING' || s === 'OCCUPIED'
      ? 'bg-brand-accent/15 text-brand-accent border-brand-accent/30'
      : s === 'MAINTENANCE'
      ? 'bg-sky-500/12 text-sky-400 border-sky-500/25'
      : 'bg-rose-500/12 text-rose-400 border-rose-500/25';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${styles}`}
    >
      {status}
    </span>
  );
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
    showToast('Syncing live data...', 'success');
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
    try {
      const res = await fetch(`/api/admin/roles?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Role removed.', 'success');
        await fetchRolesData();
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed deleting role.', 'error');
      }
    } catch {
      showToast('Error deleting role.', 'error');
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
    try {
      const res = await fetch(`/api/admin/services?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Service removed.', 'success');
        await fetchServicesData();
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed deleting service.', 'error');
      }
    } catch {
      showToast('Error deleting service.', 'error');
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
    const logs: {
      id: string;
      action: string;
      user: string;
      timestamp: string;
      details: string;
      ip: string;
    }[] = [];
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
            className="w-72 bg-[#141414] border-r border-white/10 p-5 flex flex-col justify-between h-full overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <Link href="/" className="font-heading text-lg font-semibold text-white">
                  BOOKME<span className="text-brand-accent">.COM</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsMobileOpen(false)}
                  className="p-1.5 rounded-lg text-[#8A8A8A] hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarNav
                activeTab={activeTab}
                setActiveTab={(t) => {
                  handleTabChange(t);
                  setIsMobileOpen(false);
                }}
                guestTab={guestTab}
                setGuestTab={(t) => {
                  handleGuestTabChange(t);
                  setIsMobileOpen(false);
                }}
                staffTab={staffTab}
                setStaffTab={(t) => {
                  handleStaffTabChange(t);
                  setIsMobileOpen(false);
                }}
                userRole={userRole}
                collapsed={false}
              />
            </div>

            <div className="space-y-2 pt-4 border-t border-white/8">
              <Link
                href="/"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs uppercase font-bold text-[#A0A0A0] hover:text-white hover:bg-white/5"
              >
                <ExternalLink className="h-4 w-4" /> Public Site
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: '/' })}
                className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-xs uppercase font-bold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex border-r border-white/8 bg-[#141414] flex-col justify-between transition-all duration-300 relative select-none shrink-0 h-full ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-7 z-40 bg-[#1A1A1A] border border-white/12 text-[#A0A0A0] hover:text-white p-1 rounded-full shadow-lg cursor-pointer"
          title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform duration-300 ${
              isSidebarCollapsed ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div className="p-4 space-y-5 overflow-y-auto scrollbar-none">
          <Link href="/" className="flex items-center gap-3 px-1">
            <div className="h-10 w-10 rounded-xl bg-brand-accent/12 border border-brand-accent/30 flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5 text-brand-accent" />
            </div>
            {!isSidebarCollapsed && (
              <span className="font-heading text-base font-semibold tracking-wider text-white truncate">
                BOOKME<span className="text-brand-accent">.COM</span>
              </span>
            )}
          </Link>

          {!isSidebarCollapsed ? (
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8">
              <span className="block text-[#8A8A8A] text-[9px] uppercase font-bold tracking-widest">
                Signed In As
              </span>
              <span className="block text-white text-xs font-semibold truncate mt-0.5">
                {sessionUser?.name}
              </span>
              <span className="block text-brand-accent text-[9px] uppercase font-bold tracking-widest mt-1">
                {userRole}
              </span>
            </div>
          ) : (
            <div className="flex justify-center">
              <div
                className="h-9 w-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-brand-accent font-bold text-xs"
                title={sessionUser?.name || ''}
              >
                {sessionUser?.name?.[0] || 'U'}
              </div>
            </div>
          )}

          <SidebarNav
            activeTab={activeTab}
            setActiveTab={handleTabChange}
            guestTab={guestTab}
            setGuestTab={handleGuestTabChange}
            staffTab={staffTab}
            setStaffTab={handleStaffTabChange}
            userRole={userRole}
            collapsed={isSidebarCollapsed}
          />
        </div>

        <div className="p-4 border-t border-white/8 space-y-1">
          <Link
            href="/"
            className={`flex items-center gap-3 w-full p-3 rounded-xl text-xs uppercase font-bold text-[#A0A0A0] hover:text-white hover:bg-white/5 transition-all ${
              isSidebarCollapsed ? 'justify-center' : ''
            }`}
            title="View Public Site"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!isSidebarCollapsed && <span>Public Site</span>}
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: '/' })}
            className={`flex items-center gap-3 w-full p-3 rounded-xl text-xs uppercase font-bold text-rose-400 hover:text-white hover:bg-rose-500/10 transition-all cursor-pointer ${
              isSidebarCollapsed ? 'justify-center' : ''
            }`}
            title="Sign Out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isSidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 md:h-screen flex flex-col min-w-0 md:overflow-hidden relative">
        <header className="h-16 shrink-0 border-b border-white/8 bg-[#141414]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open dashboard menu"
              onClick={() => setIsMobileOpen(true)}
              className="md:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-white cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-xs font-bold uppercase tracking-wider text-brand-accent flex items-center gap-2 truncate">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {isAdmin
                  ? `${activeTab.toUpperCase()} CONSOLE`
                  : isStaff
                  ? staffTab === 'queue'
                    ? 'STAFF TASK QUEUE'
                    : 'OPERATOR PROFILE'
                  : `${guestTab.toUpperCase()} PORTAL`}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={refreshActiveTab}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3 text-brand-accent" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <span className="text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full uppercase tracking-wider text-[9px] flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="hidden sm:inline">Live Sync</span>
            </span>
          </div>
        </header>

        <div className="flex-1 flex flex-col min-h-0 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6 md:overflow-hidden">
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
            <div className="flex-1 flex flex-col min-h-0 md:overflow-hidden space-y-6">
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="flex-1 flex flex-col min-h-0 md:overflow-hidden space-y-6">
                  <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/8">
                      <span className="text-[#8A8A8A] text-[10px] uppercase font-bold tracking-wider">
                        Available
                      </span>
                      <span className="block text-xl sm:text-2xl font-bold text-emerald-400 font-mono mt-1">
                        {adminData?.stats?.availableRooms ?? 0}
                      </span>
                    </div>
                    <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/8">
                      <span className="text-[#8A8A8A] text-[10px] uppercase font-bold tracking-wider">
                        Occupied ({occupancyPct}%)
                      </span>
                      <span className="block text-xl sm:text-2xl font-bold text-brand-accent font-mono mt-1">
                        {adminData?.stats?.occupiedRooms ?? 0}
                      </span>
                    </div>
                    <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/8">
                      <span className="text-[#8A8A8A] text-[10px] uppercase font-bold tracking-wider">
                        Dirty Turnover
                      </span>
                      <span className="block text-xl sm:text-2xl font-bold text-rose-400 font-mono mt-1">
                        {adminData?.stats?.dirtyRooms ?? 0}
                      </span>
                    </div>
                    <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/8">
                      <span className="text-[#8A8A8A] text-[10px] uppercase font-bold tracking-wider">
                        Maintenance
                      </span>
                      <span className="block text-xl sm:text-2xl font-bold text-sky-400 font-mono mt-1">
                        {adminData?.stats?.maintenanceRooms ?? 0}
                      </span>
                    </div>
                    <div className="bg-[#1A1A1A] p-4 rounded-2xl border border-white/8 col-span-2 sm:col-span-1">
                      <span className="text-[#8A8A8A] text-[10px] uppercase font-bold tracking-wider">
                        Total Revenue
                      </span>
                      <span className="block text-xl sm:text-2xl font-bold text-white font-mono mt-1">
                        ${(adminData?.stats?.totalRevenue ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                    <div className="shrink-0 pb-4 border-b border-white/8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                      <div>
                        <h2 className="font-heading text-xl text-white">Interactive Rooms Board</h2>
                        <p className="text-xs text-[#8A8A8A]">
                          Live operational status across all resort units
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                        <div className="relative flex-1 sm:flex-initial">
                          <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                          <input
                            type="text"
                            placeholder="Filter room or resort..."
                            value={overviewRoomSearch}
                            onChange={(e) => {
                              setOverviewRoomSearch(e.target.value);
                              setOverviewRoomPage(1);
                            }}
                            className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-brand-accent w-full sm:w-44"
                          />
                        </div>
                        <select
                          aria-label="Filter by resort"
                          value={overviewResortFilter}
                          onChange={(e) => {
                            setOverviewResortFilter(e.target.value);
                            setOverviewRoomPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs max-w-[180px]"
                        >
                          <option value="ALL">All Resorts</option>
                          {uniqueResortsInRooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Filter by room status"
                          value={overviewRoomFilter}
                          onChange={(e) => {
                            setOverviewRoomFilter(
                              e.target.value as
                                | 'ALL'
                                | 'AVAILABLE'
                                | 'OCCUPIED'
                                | 'DIRTY'
                                | 'MAINTENANCE'
                            );
                            setOverviewRoomPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                        >
                          <option value="ALL">All Statuses</option>
                          <option value="AVAILABLE">Available</option>
                          <option value="OCCUPIED">Occupied</option>
                          <option value="DIRTY">Dirty</option>
                          <option value="MAINTENANCE">Maintenance</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                      {paginatedOverviewRooms.length === 0 ? (
                        <div className="text-center py-12 text-[#8A8A8A] text-sm">
                          No rooms match filter settings.
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                          {paginatedOverviewRooms.map((r) => {
                            const statusColor =
                              r.status === 'AVAILABLE'
                                ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400'
                                : r.status === 'OCCUPIED'
                                ? 'border-brand-accent/45 bg-brand-accent/10 text-brand-accent'
                                : r.status === 'DIRTY'
                                ? 'border-rose-500/40 bg-rose-500/5 text-rose-400'
                                : 'border-sky-500/40 bg-sky-500/5 text-sky-400';
                            return (
                              <div
                                key={r.id}
                                className={`p-3.5 rounded-xl border text-center space-y-1 transition-transform hover:scale-[1.03] ${statusColor}`}
                              >
                                <span className="block text-[9px] uppercase text-[#8A8A8A] font-bold">
                                  Room
                                </span>
                                <span className="text-base font-bold text-white block font-mono">
                                  {r.roomNum}
                                </span>
                                <span className="text-[9px] uppercase block tracking-wider truncate text-[#A0A0A0]">
                                  {r.roomType?.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <PaginationFooter
                      currentPage={overviewRoomPage}
                      totalPages={totalOverviewRoomPages}
                      onPageChange={setOverviewRoomPage}
                      totalItems={filteredOverviewRooms.length}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: BOOKINGS DESK */}
              {activeTab === 'bookings' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h2 className="font-heading text-2xl text-white">Bookings Desk</h2>
                        <p className="text-xs text-[#8A8A8A] mt-0.5">
                          Manage guest check-ins, check-outs, and stay modifications
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={exportBookingsCSV}
                          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Export CSV
                        </button>
                        <select
                          aria-label="Rows per page"
                          value={bookingPageSize}
                          onChange={(e) => {
                            setBookingPageSize(Number(e.target.value));
                            setBookingPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                        >
                          <option value={8}>8 / page</option>
                          <option value={15}>15 / page</option>
                          <option value={25}>25 / page</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2.5 flex-1">
                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[#8A8A8A]" />
                          <input
                            type="text"
                            placeholder="Search guest, email, resort..."
                            value={bookingSearchQuery}
                            onChange={(e) => {
                              setBookingSearchQuery(e.target.value);
                              setBookingPage(1);
                            }}
                            className="w-full bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-brand-accent"
                          />
                        </div>
                        <select
                          aria-label="Filter bookings by resort"
                          value={bookingResortFilter}
                          onChange={(e) => {
                            setBookingResortFilter(e.target.value);
                            setBookingPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-2 text-xs max-w-[180px]"
                        >
                          <option value="ALL">All Resorts</option>
                          {uniqueResortsInRooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELED', 'ACTIVE_STAYS'] as const).map(
                          (filter) => (
                            <button
                              key={filter}
                              type="button"
                              onClick={() => {
                                setBookingFilterStatus(filter);
                                setBookingPage(1);
                              }}
                              className={`px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                                bookingFilterStatus === filter
                                  ? 'bg-brand-accent text-white border-brand-accent'
                                  : 'bg-white/5 text-[#8A8A8A] border-white/8 hover:text-white'
                              }`}
                            >
                              {filter.replace('_', ' ')}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <DashboardTableSkeleton rows={bookingPageSize} cols={6} />
                    ) : paginatedBookings.length === 0 ? (
                      <div className="text-center py-12 text-[#8A8A8A] text-sm">
                        No bookings match filter.
                      </div>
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
                                className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-3 text-xs"
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <span className="font-bold text-white block">
                                      {r.guest?.fullName}
                                    </span>
                                    <span className="text-[11px] text-[#8A8A8A]">
                                      {r.room?.resort?.name} &bull; Room {r.room?.roomNum}
                                    </span>
                                  </div>
                                  <StatusBadge status={r.status} />
                                </div>
                                <div className="flex justify-between text-[#A0A0A0]">
                                  <span>
                                    {new Date(r.checkIn).toLocaleDateString()} –{' '}
                                    {new Date(r.checkOut).toLocaleDateString()}
                                  </span>
                                  <span className="font-bold text-brand-accent font-mono">
                                    ${Number(r.totalAmount).toFixed(0)}
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/6">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailBooking(r)}
                                    className="px-2.5 py-1.5 rounded-lg bg-white/5 text-white text-[10px] font-bold uppercase cursor-pointer"
                                  >
                                    Details
                                  </button>
                                  {isPendingCheckIn && (
                                    <button
                                      type="button"
                                      disabled={actionLoadingId !== null}
                                      onClick={() => handleBookingAction(r.id, 'CHECK_IN')}
                                      className="bg-emerald-500/15 text-emerald-400 px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold cursor-pointer"
                                    >
                                      Check In
                                    </button>
                                  )}
                                  {isActiveStay && (
                                    <button
                                      type="button"
                                      disabled={actionLoadingId !== null}
                                      onClick={() => handleBookingAction(r.id, 'CHECK_OUT')}
                                      className="bg-brand-accent/15 text-brand-accent px-2.5 py-1.5 rounded-lg text-[10px] uppercase font-bold cursor-pointer"
                                    >
                                      Check Out
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[740px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A] z-10">
                                <th className="pb-3">Guest Profile</th>
                                <th className="pb-3 px-3">Room / Resort</th>
                                <th className="pb-3 px-3">Stay Dates</th>
                                <th className="pb-3 px-3">Total</th>
                                <th className="pb-3 px-3">Status</th>
                                <th className="pb-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedBookings.map((r) => {
                                const isActiveStay =
                                  r.status === 'CONFIRMED' && r.room?.status === 'OCCUPIED';
                                const isPendingCheckIn =
                                  (r.status === 'PENDING' || r.status === 'CONFIRMED') &&
                                  r.room?.status !== 'OCCUPIED' &&
                                  r.room?.status !== 'DIRTY';
                                return (
                                  <tr key={r.id} className="hover:bg-white/[0.02]">
                                    <td className="py-3.5">
                                      <span className="font-semibold text-white block">
                                        {r.guest?.fullName}
                                      </span>
                                      <span className="text-[11px] text-[#8A8A8A] block">
                                        {r.guest?.email}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-3">
                                      <span className="font-semibold text-white block">
                                        Room {r.room?.roomNum}
                                      </span>
                                      <span className="text-[11px] text-[#8A8A8A] block truncate max-w-[160px]">
                                        {r.room?.resort?.name}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-3 font-mono text-[11px] text-[#D6D3CE]">
                                      {new Date(r.checkIn).toLocaleDateString()} –{' '}
                                      {new Date(r.checkOut).toLocaleDateString()}
                                    </td>
                                    <td className="py-3.5 px-3 font-bold text-white font-mono">
                                      ${Number(r.totalAmount).toFixed(0)}
                                    </td>
                                    <td className="py-3.5 px-3">
                                      <StatusBadge status={r.status} />
                                    </td>
                                    <td className="py-3.5 text-right">
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setSelectedDetailBooking(r)}
                                          className="bg-white/5 hover:bg-white/10 text-white p-1.5 rounded-lg cursor-pointer"
                                          title="View booking details"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                        </button>
                                        {isPendingCheckIn && (
                                          <button
                                            type="button"
                                            disabled={actionLoadingId !== null}
                                            onClick={() => handleBookingAction(r.id, 'CHECK_IN')}
                                            className="bg-emerald-500/12 text-emerald-400 px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-emerald-500/20 cursor-pointer"
                                          >
                                            Check In
                                          </button>
                                        )}
                                        {isActiveStay && (
                                          <button
                                            type="button"
                                            disabled={actionLoadingId !== null}
                                            onClick={() => handleBookingAction(r.id, 'CHECK_OUT')}
                                            className="bg-brand-accent/15 text-brand-accent px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-brand-accent/25 cursor-pointer"
                                          >
                                            Check Out
                                          </button>
                                        )}
                                        {r.status !== 'CANCELED' && (
                                          <button
                                            type="button"
                                            disabled={actionLoadingId !== null}
                                            onClick={() => handleCancelBooking(r.id)}
                                            className="bg-rose-500/12 text-rose-400 px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-rose-500/20 cursor-pointer"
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

                  <PaginationFooter
                    currentPage={bookingPage}
                    totalPages={totalBookingPages}
                    onPageChange={setBookingPage}
                    totalItems={filteredBookings.length}
                  />
                </div>
              )}

              {/* TAB 3: HOUSEKEEPING */}
              {activeTab === 'rooms' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Housekeeping &amp; Operations</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Dispatch turnover cleaning and maintenance tasks
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search room or resort..."
                          value={hkSearchQuery}
                          onChange={(e) => {
                            setHkSearchQuery(e.target.value);
                            setHkPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <select
                        aria-label="Filter rooms by status"
                        value={hkRoomFilter}
                        onChange={(e) => {
                          setHkRoomFilter(
                            e.target.value as
                              | 'ALL'
                              | 'AVAILABLE'
                              | 'OCCUPIED'
                              | 'DIRTY'
                              | 'MAINTENANCE'
                          );
                          setHkPage(1);
                        }}
                        className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="OCCUPIED">Occupied</option>
                        <option value="DIRTY">Dirty</option>
                        <option value="MAINTENANCE">Maintenance</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setAssignModalOpen(true)}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Assign Task
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <RoomsBoardSkeleton />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {paginatedHkRooms.map((r) => (
                          <div
                            key={r.id}
                            className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="flex justify-between items-center gap-2">
                              <span className="font-bold text-white text-sm font-mono">
                                Room {r.roomNum}
                              </span>
                              <StatusBadge status={r.status} />
                            </div>
                            <div className="text-xs text-[#A0A0A0]">
                              <span className="block truncate text-white font-medium">
                                {r.resort?.name}
                              </span>
                              <span className="text-[11px] text-[#8A8A8A]">
                                {r.roomType?.name} &bull; Floor {r.floor}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAssignRoomId(r.id);
                                setAssignModalOpen(true);
                              }}
                              className="w-full py-2 rounded-lg bg-white/[0.04] hover:bg-brand-accent/15 hover:text-brand-accent border border-white/8 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                            >
                              Dispatch Task
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={hkPage}
                    totalPages={totalHkPages}
                    onPageChange={setHkPage}
                    totalItems={filteredHkRooms.length}
                  />
                </div>
              )}

              {/* TAB 4: STAFFING */}
              {activeTab === 'staff' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Staff Management</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Directory of registered operators and department assignments
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search staff..."
                          value={staffSearchQuery}
                          onChange={(e) => {
                            setStaffSearchQuery(e.target.value);
                            setStaffPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <select
                        aria-label="Filter staff by role"
                        value={staffRoleFilter}
                        onChange={(e) => {
                          setStaffRoleFilter(e.target.value);
                          setStaffPage(1);
                        }}
                        className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Roles</option>
                        <option value="STAFF">Staff</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <select
                        aria-label="Filter staff by shift"
                        value={staffShiftFilter}
                        onChange={(e) => {
                          setStaffShiftFilter(e.target.value);
                          setStaffPage(1);
                        }}
                        className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Shifts</option>
                        <option value="Day">Day Shift</option>
                        <option value="Night">Night Shift</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setStaffModalOpen(true)}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Add Staff
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <DashboardTableSkeleton rows={staffPageSize} cols={5} />
                    ) : (
                      <>
                        <div className="space-y-3 md:hidden">
                          {paginatedStaff.map((s) => (
                            <div
                              key={s.id}
                              className="p-4 rounded-xl bg-[#141414] border border-white/8 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-white block truncate">
                                  {s.fullName || s.name}
                                </span>
                                <span className="text-[11px] text-[#8A8A8A] block truncate">
                                  {s.email}
                                </span>
                                <span className="text-[10px] text-brand-accent mt-1 block">
                                  {s.role} &bull; {s.shift} Shift &bull; {s.department?.name || 'General'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setDeletingStaffId(s.id)}
                                className="text-rose-400 p-2 rounded-lg bg-rose-500/10 shrink-0 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A]">
                                <th className="pb-3">Name / Email</th>
                                <th className="pb-3 px-3">Role</th>
                                <th className="pb-3 px-3">Shift</th>
                                <th className="pb-3 px-3">Department</th>
                                <th className="pb-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedStaff.map((s) => (
                                <tr key={s.id} className="hover:bg-white/[0.02]">
                                  <td className="py-3.5">
                                    <span className="font-semibold text-white block">
                                      {s.fullName || s.name}
                                    </span>
                                    <span className="text-[11px] text-[#8A8A8A]">{s.email}</span>
                                  </td>
                                  <td className="py-3.5 px-3">
                                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold border uppercase bg-white/5 text-white border-white/10">
                                      {s.role}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 font-medium text-white">
                                    {s.shift || 'Day'}
                                  </td>
                                  <td className="py-3.5 px-3 text-[#A0A0A0]">
                                    {s.department?.name || 'General'}
                                  </td>
                                  <td className="py-3.5 text-right">
                                    {deletingStaffId === s.id ? (
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          disabled={actionLoadingId === s.id}
                                          onClick={() => executeDeleteStaff(s.id)}
                                          className="bg-rose-500 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeletingStaffId(null)}
                                          className="bg-white/10 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setDeletingStaffId(s.id)}
                                        className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={staffPage}
                    totalPages={totalStaffPages}
                    onPageChange={setStaffPage}
                    totalItems={filteredStaff.length}
                  />
                </div>
              )}

              {/* TAB 5: ROLES */}
              {activeTab === 'roles' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Roles &amp; Access Control</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Create custom staff roles and permission flags
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoleModalOpen(true)}
                      className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Create Role
                    </button>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {rolesList.map((r) => (
                      <div
                        key={r.id}
                        className="bg-[#141414] border border-white/10 rounded-2xl p-5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="px-3 py-1 bg-brand-accent/15 border border-brand-accent/25 text-brand-accent font-mono font-bold text-xs rounded-lg uppercase">
                              {r.name}
                            </span>
                            <span className="text-[10px] text-[#A0A0A0] font-semibold bg-white/5 px-2.5 py-1 rounded-full">
                              {r.staffCount || 0} Staff
                            </span>
                          </div>
                          <p className="text-[#A0A0A0] text-xs leading-relaxed mb-4">
                            {r.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mb-4">
                            {r.permissions?.map((p) => (
                              <span
                                key={p}
                                className="bg-white/5 border border-white/8 text-[#D6D3CE] text-[9px] font-mono px-2 py-0.5 rounded"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-white/8 flex justify-end">
                          {r.name !== 'ADMIN' && r.name !== 'STAFF' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRole(r.id)}
                              className="text-rose-400 hover:text-rose-300 text-xs font-bold uppercase flex items-center gap-1 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: DEPARTMENTS */}
              {activeTab === 'depts' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Departments</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Organize resort operational divisions and team leads
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search dept..."
                          value={deptSearchQuery}
                          onChange={(e) => {
                            setDeptSearchQuery(e.target.value);
                            setDeptPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeptModalOpen(true)}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Add Department
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <DashboardTableSkeleton rows={deptPageSize} cols={4} />
                    ) : (
                      <>
                        <div className="space-y-3 md:hidden">
                          {paginatedDepts.map((d) => (
                            <div
                              key={d.id}
                              className="p-4 rounded-xl bg-[#141414] border border-white/8 flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-bold text-white block">{d.name}</span>
                                <span className="text-[11px] text-[#8A8A8A]">
                                  Lead: {d.managerName || 'Unassigned'} &bull;{' '}
                                  <strong className="text-brand-accent">
                                    {d.staffs?.length ?? d._count?.staff ?? 0} Members
                                  </strong>
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => executeDeleteDept(d.id)}
                                className="text-rose-400 p-2 rounded-lg bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A]">
                                <th className="pb-3">Department Name</th>
                                <th className="pb-3 px-3">Manager / Head</th>
                                <th className="pb-3 px-3">Active Staff</th>
                                <th className="pb-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedDepts.map((d) => (
                                <tr key={d.id} className="hover:bg-white/[0.02]">
                                  <td className="py-3.5 font-semibold text-white">{d.name}</td>
                                  <td className="py-3.5 px-3 text-white">
                                    {d.managerName || 'Unassigned'}
                                  </td>
                                  <td className="py-3.5 px-3 font-bold text-brand-accent font-mono">
                                    {d.staffs?.length ?? d._count?.staff ?? 0} Members
                                  </td>
                                  <td className="py-3.5 text-right">
                                    {deletingDeptId === d.id ? (
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          disabled={actionLoadingId === d.id}
                                          onClick={() => executeDeleteDept(d.id)}
                                          className="bg-rose-500 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeletingDeptId(null)}
                                          className="bg-white/10 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setDeletingDeptId(d.id)}
                                        className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={deptPage}
                    totalPages={totalDeptPages}
                    onPageChange={setDeptPage}
                    totalItems={filteredDepts.length}
                  />
                </div>
              )}

              {/* TAB 7: SERVICES */}
              {activeTab === 'services' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Services Catalog</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Spa rituals, dining packages, and guest excursion add-ons
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search service..."
                          value={serviceSearchQuery}
                          onChange={(e) => {
                            setServiceSearchQuery(e.target.value);
                            setServicePage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setServiceModalOpen(true)}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Add Service
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <DashboardTableSkeleton rows={servicePageSize} cols={5} />
                    ) : (
                      <>
                        <div className="space-y-3 md:hidden">
                          {paginatedServices.map((s) => (
                            <div
                              key={s.id}
                              className="p-4 rounded-xl bg-[#141414] border border-white/8 flex items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <span className="font-bold text-white block">{s.name}</span>
                                <span className="text-[11px] text-[#8A8A8A]">{s.category}</span>
                                <span className="text-emerald-400 font-bold font-mono block mt-1">
                                  ${Number(s.price).toFixed(2)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteService(s.id)}
                                className="text-rose-400 p-2 rounded-lg bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A]">
                                <th className="pb-3">Service Name</th>
                                <th className="pb-3 px-3">Category</th>
                                <th className="pb-3 px-3">Price</th>
                                <th className="pb-3 px-3">Assigned Host</th>
                                <th className="pb-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedServices.map((s) => (
                                <tr key={s.id} className="hover:bg-white/[0.02]">
                                  <td className="py-3.5 font-semibold text-white">{s.name}</td>
                                  <td className="py-3.5 px-3">
                                    <span className="bg-brand-accent/12 text-brand-accent border border-brand-accent/25 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase">
                                      {s.category}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 font-bold text-emerald-400 font-mono">
                                    ${Number(s.price).toFixed(2)}
                                  </td>
                                  <td className="py-3.5 px-3 text-white">
                                    {s.staffName || 'Unassigned'}
                                  </td>
                                  <td className="py-3.5 text-right">
                                    {deletingServiceId === s.id ? (
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            handleDeleteService(s.id);
                                            setDeletingServiceId(null);
                                          }}
                                          className="bg-rose-500 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeletingServiceId(null)}
                                          className="bg-white/10 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setDeletingServiceId(s.id)}
                                        className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={servicePage}
                    totalPages={totalServicePages}
                    onPageChange={setServicePage}
                    totalItems={filteredServices.length}
                  />
                </div>
              )}

              {/* TAB 8: LEDGERS */}
              {activeTab === 'finance' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Financial Ledgers</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Payment settlements, refunds, and revenue tracking
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                      <button
                        type="button"
                        onClick={exportFinanceCSV}
                        className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Export CSV
                      </button>
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search guest or ID..."
                          value={financeSearchQuery}
                          onChange={(e) => {
                            setFinanceSearchQuery(e.target.value);
                            setFinancePage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <select
                        aria-label="Filter payments by status"
                        value={financeStatusFilter}
                        onChange={(e) => {
                          setFinanceStatusFilter(e.target.value);
                          setFinancePage(1);
                        }}
                        className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="PENDING">Pending</option>
                        <option value="REFUNDED">Refunded</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <DashboardTableSkeleton rows={financePageSize} cols={5} />
                    ) : (
                      <>
                        <div className="space-y-3 md:hidden">
                          {paginatedPayments.map((p) => (
                            <div
                              key={p.id}
                              className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-2 text-xs"
                            >
                              <div className="flex justify-between items-center">
                                <span className="font-semibold text-white">
                                  {p.booking?.guest?.fullName}
                                </span>
                                <StatusBadge status={p.status} />
                              </div>
                              <div className="flex justify-between text-[#8A8A8A]">
                                <span>{p.method}</span>
                                <span className="font-bold text-emerald-400 font-mono">
                                  ${Number(p.amount).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A]">
                                <th className="pb-3">Method / Reference</th>
                                <th className="pb-3 px-3">Guest</th>
                                <th className="pb-3 px-3">Amount</th>
                                <th className="pb-3 px-3">Settlement Date</th>
                                <th className="pb-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedPayments.map((p) => (
                                <tr key={p.id} className="hover:bg-white/[0.02]">
                                  <td className="py-3.5">
                                    <span className="font-semibold text-white block">
                                      {p.method}
                                    </span>
                                    <span className="font-mono text-[10px] text-[#73706B]">
                                      {p.id.slice(0, 14)}&hellip;
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 font-medium text-white">
                                    {p.booking?.guest?.fullName}
                                  </td>
                                  <td className="py-3.5 px-3 font-bold text-emerald-400 font-mono">
                                    ${Number(p.amount).toFixed(2)}
                                  </td>
                                  <td className="py-3.5 px-3 text-[#8A8A8A]">
                                    {p.paidAt
                                      ? new Date(p.paidAt).toLocaleDateString()
                                      : 'Pending'}
                                  </td>
                                  <td className="py-3.5 text-right">
                                    <StatusBadge status={p.status} />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={financePage}
                    totalPages={totalFinancePages}
                    onPageChange={setFinancePage}
                    totalItems={filteredPayments.length}
                  />
                </div>
              )}

              {/* TAB 9: AUDITS */}
              {activeTab === 'audits' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">System Security Audits</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Chronological operational trail across bookings and settlements
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search audit trail..."
                          value={auditSearchQuery}
                          onChange={(e) => {
                            setAuditSearchQuery(e.target.value);
                            setAuditPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <select
                        aria-label="Filter audit events"
                        value={auditActionFilter}
                        onChange={(e) => {
                          setAuditActionFilter(e.target.value);
                          setAuditPage(1);
                        }}
                        className="bg-[#141414] border border-white/10 text-white rounded-xl px-3 py-1.5 text-xs"
                      >
                        <option value="ALL">All Events</option>
                        <option value="BOOKING_CREATED">Booking Created</option>
                        <option value="PAYMENT_CONFIRMED">Payment Confirmed</option>
                        <option value="BOOKING_CANCELED">Booking Canceled</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <AuditLogsSkeleton rows={auditPageSize} />
                    ) : (
                      <>
                        <div className="space-y-3 md:hidden">
                          {paginatedAuditLogs.map((l) => (
                            <div
                              key={l.id}
                              className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-1.5 text-xs"
                            >
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-white font-mono text-[11px]">
                                  {l.action}
                                </span>
                                <span className="text-[10px] text-brand-accent font-mono">
                                  {l.ip}
                                </span>
                              </div>
                              <p className="text-[#A0A0A0]">{l.details}</p>
                              <span className="text-[10px] text-[#73706B] block">
                                {l.user} &bull; {new Date(l.timestamp).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                            <thead>
                              <tr className="border-b border-white/8 text-[#8A8A8A] uppercase tracking-widest font-bold sticky top-0 bg-[#1A1A1A]">
                                <th className="pb-3">Event</th>
                                <th className="pb-3 px-3">Actor</th>
                                <th className="pb-3 px-3">Details</th>
                                <th className="pb-3 px-3">Timestamp</th>
                                <th className="pb-3 text-right">IP</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#A0A0A0] divide-y divide-white/6">
                              {paginatedAuditLogs.map((l) => (
                                <tr key={l.id} className="hover:bg-white/[0.02]">
                                  <td className="py-3.5 font-mono font-bold text-white text-[11px]">
                                    {l.action}
                                  </td>
                                  <td className="py-3.5 px-3 text-white font-medium">{l.user}</td>
                                  <td className="py-3.5 px-3 text-[#8A8A8A]">{l.details}</td>
                                  <td className="py-3.5 px-3 text-[#8A8A8A] font-mono text-[11px]">
                                    {new Date(l.timestamp).toLocaleString()}
                                  </td>
                                  <td className="py-3.5 text-right font-mono text-[10px] text-brand-accent">
                                    {l.ip}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={auditPage}
                    totalPages={totalAuditPages}
                    onPageChange={setAuditPage}
                    totalItems={filteredAuditLogs.length}
                  />
                </div>
              )}

              {/* TAB 10: PROPERTIES */}
              {activeTab === 'resorts' && (
                <div className="bg-[#1A1A1A] rounded-2xl p-5 sm:p-6 border border-white/8 flex flex-col flex-1 min-h-0 md:overflow-hidden">
                  <div className="shrink-0 pb-5 border-b border-white/8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="font-heading text-2xl text-white">Resort Properties</h2>
                      <p className="text-xs text-[#8A8A8A] mt-0.5">
                        Manage portfolio sanctuaries and coordinates
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                      <div className="relative flex-1 sm:flex-initial">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#8A8A8A]" />
                        <input
                          type="text"
                          placeholder="Search resort..."
                          value={resortSearchQuery}
                          onChange={(e) => {
                            setResortSearchQuery(e.target.value);
                            setResortPage(1);
                          }}
                          className="bg-[#141414] border border-white/10 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs w-full sm:w-44"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => router.push('/dashboard/resorts/new')}
                        className="bg-brand-accent hover:bg-brand-accent-hover text-white px-4 py-2 rounded-xl text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Add Resort
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 md:overflow-y-auto min-h-0 py-4">
                    {tabLoading ? (
                      <ResortGridSkeleton count={resortPageSize} />
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {paginatedResorts.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-2xl border border-white/8 bg-[#141414] overflow-hidden p-4 space-y-3.5 flex flex-col justify-between"
                          >
                            <div className="space-y-3">
                              <div className="relative h-40 w-full rounded-xl overflow-hidden">
                                <SafeImage
                                  src={r.images?.[0]}
                                  alt={r.name}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="flex justify-between items-start gap-2">
                                <h3 className="font-heading text-lg text-white truncate">
                                  {r.name}
                                </h3>
                                <span className="text-xs font-bold text-brand-accent font-mono shrink-0">
                                  &#9733; {Number(r.rating || 5).toFixed(1)}
                                </span>
                              </div>
                              <p className="text-xs text-[#8A8A8A] line-clamp-2">{r.description}</p>
                              <span className="text-[11px] text-brand-accent font-semibold flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {r.location}
                              </span>
                            </div>

                            <div className="pt-3 border-t border-white/8 flex justify-between items-center">
                              <button
                                type="button"
                                onClick={() => router.push(`/dashboard/resorts/${r.id}`)}
                                className="text-xs text-[#D6D3CE] hover:text-white flex items-center gap-1.5 font-semibold cursor-pointer"
                              >
                                <Edit className="h-3.5 w-3.5 text-brand-accent" /> Edit Property
                              </button>
                              {deletingResortId === r.id ? (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={actionLoadingId === r.id}
                                    onClick={() => executeDeleteResort(r.id)}
                                    className="bg-rose-500 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingResortId(null)}
                                    className="bg-white/10 text-white text-[10px] font-bold py-1 px-2.5 rounded cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingResortId(r.id)}
                                  className="text-rose-400 hover:text-rose-300 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <PaginationFooter
                    currentPage={resortPage}
                    totalPages={totalResortPages}
                    onPageChange={setResortPage}
                    totalItems={filteredResorts.length}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ─── MODALS ─── */}

      {/* Booking Detail Modal */}
      {selectedDetailBooking && (
        <ModalWrapper
          title="Reservation Details"
          onClose={() => setSelectedDetailBooking(null)}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-white text-sm">
                  {selectedDetailBooking.guest?.fullName}
                </span>
                <StatusBadge status={selectedDetailBooking.status} />
              </div>
              <span className="block text-[#8A8A8A]">{selectedDetailBooking.guest?.email}</span>
              {selectedDetailBooking.guest?.phone && (
                <span className="block text-[#A0A0A0]">
                  Phone: {selectedDetailBooking.guest.phone}
                </span>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#8A8A8A]">Resort</span>
                <span className="text-white font-semibold">
                  {selectedDetailBooking.room?.resort?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A8A8A]">Suite Unit</span>
                <span className="text-brand-accent font-mono font-bold">
                  Room {selectedDetailBooking.room?.roomNum} ({selectedDetailBooking.room?.roomType?.name})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A8A8A]">Dates</span>
                <span className="text-white font-mono">
                  {new Date(selectedDetailBooking.checkIn).toLocaleDateString()} –{' '}
                  {new Date(selectedDetailBooking.checkOut).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/8">
                <span className="text-[#8A8A8A]">Total Amount</span>
                <span className="text-brand-accent font-bold font-mono text-sm">
                  ${Number(selectedDetailBooking.totalAmount).toFixed(2)}
                </span>
              </div>
            </div>

            {selectedDetailBooking.status === 'CONFIRMED' && (
              <button
                type="button"
                disabled={actionLoadingId === selectedDetailBooking.id}
                onClick={() => handleBookingAction(selectedDetailBooking.id, 'CANCEL_MID_STAY')}
                className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold uppercase text-[10px] tracking-wider cursor-pointer"
              >
                Mid-Stay Truncate &amp; Prorated Refund
              </button>
            )}
          </div>
        </ModalWrapper>
      )}

      {/* Assign Task Modal */}
      {assignModalOpen && (
        <ModalWrapper
          title="Assign Cleaning / Repair Task"
          onClose={() => setAssignModalOpen(false)}
        >
          <form onSubmit={handleAssignTask} className="space-y-4 text-xs">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8A8A8A] mb-1">
                Select Room
              </label>
              <select
                value={assignRoomId}
                onChange={(e) => setAssignRoomId(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                {hkRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.roomNum} — {r.resort?.name || 'Resort'} ({r.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8A8A8A] mb-1">
                Select Operator Staff
              </label>
              <select
                value={assignStaffId}
                onChange={(e) => setAssignStaffId(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                {hkStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName || s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8A8A8A] mb-1">
                Task Type
              </label>
              <select
                value={assignTaskType}
                onChange={(e) => setAssignTaskType(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                <option value="Turnover Cleaning">Turnover Cleaning</option>
                <option value="Deep Sweep">Deep Sweep</option>
                <option value="Repair">Maintenance Repair</option>
              </select>
            </div>
            <button
              disabled={assignLoading}
              type="submit"
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white py-3 rounded-xl font-bold uppercase text-xs cursor-pointer"
            >
              {assignLoading ? 'Assigning...' : 'Dispatch Task'}
            </button>
          </form>
        </ModalWrapper>
      )}

      {/* Add Staff Modal */}
      {staffModalOpen && (
        <ModalWrapper
          title="Register Staff Operator"
          onClose={() => setStaffModalOpen(false)}
        >
          <form onSubmit={handleRegisterStaff} className="space-y-4 text-xs">
            <input
              type="text"
              placeholder="Full Name"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              required
              className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={newStaffEmail}
              onChange={(e) => setNewStaffEmail(e.target.value)}
              required
              className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
            />
            <input
              type="password"
              placeholder="Password"
              value={newStaffPassword}
              onChange={(e) => setNewStaffPassword(e.target.value)}
              required
              className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
            />
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8A8A8A] mb-1">
                Department
              </label>
              <select
                value={newStaffDeptId}
                onChange={(e) => setNewStaffDeptId(e.target.value)}
                required
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                {depts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value)}
                className="bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                {rolesList.length > 0 ? (
                  rolesList.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name.replace(/_/g, ' ')}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="STAFF">Staff</option>
                    <option value="ADMIN">Admin</option>
                  </>
                )}
              </select>
              <select
                value={newStaffShift}
                onChange={(e) => setNewStaffShift(e.target.value)}
                className="bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                <option value="Day">Day Shift</option>
                <option value="Night">Night Shift</option>
              </select>
            </div>
            <button
              disabled={staffLoading}
              type="submit"
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white py-3 rounded-xl font-bold uppercase text-xs cursor-pointer"
            >
              {staffLoading ? 'Registering...' : 'Register Operator'}
            </button>
          </form>
        </ModalWrapper>
      )}

      {/* Add Role Modal */}
      {roleModalOpen && (
        <ModalWrapper
          title="Create Custom Staff Role"
          onClose={() => setRoleModalOpen(false)}
        >
          {roleMsg && <p className="text-rose-400 text-xs font-semibold">{roleMsg}</p>}
          <form onSubmit={handleCreateRole} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-1">
                Role Title Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. SPA_DIRECTOR"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-1">
                Description
              </label>
              <textarea
                rows={2}
                placeholder="Describe staff duties and operational scope..."
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent resize-none"
              />
            </div>

            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-2">
                Permissions
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                {[
                  'MANAGE_BOOKINGS',
                  'HOUSEKEEPING',
                  'FINANCE_ACCESS',
                  'STAFF_MANAGEMENT',
                  'DEPT_MANAGEMENT',
                  'MANAGE_SERVICES',
                  'PROPERTIES_MANAGEMENT',
                ].map((perm) => (
                  <label
                    key={perm}
                    className="flex items-center gap-2 bg-[#141414] p-2 rounded-lg cursor-pointer border border-white/8"
                  >
                    <input
                      type="checkbox"
                      checked={newRolePermissions.includes(perm)}
                      onChange={(e) => {
                        if (e.target.checked)
                          setNewRolePermissions((prev) => [...prev, perm]);
                        else
                          setNewRolePermissions((prev) => prev.filter((p) => p !== perm));
                      }}
                    />
                    <span className="text-[10px] font-mono text-[#D6D3CE] truncate">{perm}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-white/12 text-white font-bold uppercase text-[10px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={roleLoading}
                className="px-5 py-2 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase text-[10px] cursor-pointer"
              >
                {roleLoading ? 'Creating...' : 'Create Role'}
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Add Service Modal */}
      {serviceModalOpen && (
        <ModalWrapper
          title="Add Resort Experience Service"
          onClose={() => setServiceModalOpen(false)}
        >
          {serviceMsg && <p className="text-rose-400 text-xs font-semibold">{serviceMsg}</p>}
          <form onSubmit={handleCreateService} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-1">
                Service Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Sunset Yacht Cruise"
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-1">
                Category
              </label>
              <select
                value={newServiceCategory}
                onChange={(e) => setNewServiceCategory(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
              >
                <option value="Wellness & Spa">Wellness &amp; Spa</option>
                <option value="Dining & Culinary">Dining &amp; Culinary</option>
                <option value="Excursions & Water Sports">Excursions &amp; Water Sports</option>
                <option value="VIP Logistics">VIP Logistics</option>
              </select>
            </div>

            <div>
              <label className="block text-[#8A8A8A] uppercase font-bold text-[10px] mb-1">
                Price ($ USD)
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="150.00"
                value={newServicePrice}
                onChange={(e) => setNewServicePrice(e.target.value)}
                className="w-full bg-[#141414] border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-accent"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setServiceModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-white/12 text-white font-bold uppercase text-[10px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={serviceLoading}
                className="px-5 py-2 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase text-[10px] cursor-pointer"
              >
                {serviceLoading ? 'Creating...' : 'Add Service'}
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Add Dept Modal */}
      {deptModalOpen && (
        <ModalWrapper
          title="Create Department"
          onClose={() => setDeptModalOpen(false)}
        >
          <form onSubmit={handleCreateDept} className="space-y-4 text-xs">
            <input
              type="text"
              placeholder="Department Name"
              value={newDeptName}
              onChange={(e) => setNewDeptName(e.target.value)}
              required
              className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
            />
            <input
              type="text"
              placeholder="Manager / Department Head"
              value={newDeptManager}
              onChange={(e) => setNewDeptManager(e.target.value)}
              required
              className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-3"
            />
            <button
              disabled={deptLoading}
              type="submit"
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white py-3 rounded-xl font-bold uppercase text-xs cursor-pointer"
            >
              {deptLoading ? 'Creating...' : 'Create Department'}
            </button>
          </form>
        </ModalWrapper>
      )}

      {/* Tiered Cancellation Modal */}
      {confirmCancelBooking &&
        (() => {
          const checkInTime = new Date(confirmCancelBooking.checkIn).getTime();
          const daysRemaining = Math.max(
            0,
            Math.ceil((checkInTime - (cancelOpenedAt || checkInTime)) / (1000 * 60 * 60 * 24))
          );

          let refundPct = 100;
          let badgeColor = 'bg-emerald-500/12 border-emerald-500/30 text-emerald-400';
          let badgeText = '100% Full Refund Eligible';

          if (confirmCancelBooking.status === 'CONFIRMED') {
            if (daysRemaining >= 7) {
              refundPct = 100;
              badgeText = '100% Full Refund Eligible (>= 7 Days Notice)';
            } else if (daysRemaining >= 3) {
              refundPct = 95;
              badgeColor = 'bg-brand-accent/15 border-brand-accent/35 text-brand-accent';
              badgeText = '95% Refund (5% Fee, 3–7 Days Notice)';
            } else {
              refundPct = 90;
              badgeColor = 'bg-brand-accent/15 border-brand-accent/35 text-brand-accent';
              badgeText = '90% Refund (10% Fee, < 72h Notice)';
            }
          }

          const totalPaid = Number(confirmCancelBooking.totalAmount);
          const refundAmt = (totalPaid * refundPct) / 100;
          const retentionFee = totalPaid - refundAmt;

          return (
            <ModalWrapper
              title="Confirm Reservation Cancellation"
              onClose={() => setConfirmCancelBooking(null)}
            >
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[#141414] border border-white/8 space-y-1">
                  <span className="block font-bold text-white text-sm">
                    Room {confirmCancelBooking.room?.roomNum} &bull;{' '}
                    {confirmCancelBooking.room?.roomType?.name}
                  </span>
                  <span className="block text-[#8A8A8A]">
                    {new Date(confirmCancelBooking.checkIn).toLocaleDateString()} –{' '}
                    {new Date(confirmCancelBooking.checkOut).toLocaleDateString()}
                  </span>
                  <span className="block text-[10px] text-brand-accent font-bold">
                    {daysRemaining} days remaining until check-in
                  </span>
                </div>

                <div
                  className={`p-3 rounded-xl border text-center font-bold uppercase tracking-wider text-[10px] ${badgeColor}`}
                >
                  {badgeText}
                </div>

                <div className="p-4 rounded-xl bg-[#141414] border border-white/8 space-y-2">
                  <div className="flex justify-between text-[#8A8A8A]">
                    <span>Total Amount:</span>
                    <span className="font-bold text-white font-mono">${totalPaid.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-rose-400">
                    <span>Retention Fee ({100 - refundPct}%):</span>
                    <span className="font-bold font-mono">-${retentionFee.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-sm text-emerald-400">
                    <span>Net Refund ({refundPct}%):</span>
                    <span className="font-mono">${refundAmt.toFixed(2)}</span>
                  </div>
                </div>

                <label className="flex items-start gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cancelAgreed}
                    onChange={(e) => setCancelAgreed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span className="text-[11px] text-white">
                    I accept the cancellation refund policy terms.
                  </span>
                </label>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmCancelBooking(null)}
                    className="px-4 py-2.5 rounded-xl border border-white/12 text-white font-bold uppercase text-[10px] cursor-pointer"
                  >
                    Keep Stay
                  </button>
                  <button
                    type="button"
                    disabled={!cancelAgreed || actionLoadingId === confirmCancelBooking.id}
                    onClick={() => {
                      const targetId = confirmCancelBooking.id;
                      setConfirmCancelBooking(null);
                      handleCancelBooking(targetId);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-35 text-white font-bold uppercase text-[10px] cursor-pointer"
                  >
                    Confirm Cancel
                  </button>
                </div>
              </div>
            </ModalWrapper>
          );
        })()}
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

function SidebarNav({
  activeTab,
  setActiveTab,
  guestTab,
  setGuestTab,
  staffTab,
  setStaffTab,
  userRole,
  collapsed,
}: {
  activeTab: AdminTab;
  setActiveTab: (t: AdminTab) => void;
  guestTab: GuestTab;
  setGuestTab: (t: GuestTab) => void;
  staffTab: StaffTab;
  setStaffTab: (t: StaffTab) => void;
  userRole: string;
  collapsed: boolean;
}) {
  if (userRole === 'ADMIN') {
    const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
      { id: 'overview', label: 'Overview', icon: Activity },
      { id: 'bookings', label: 'Bookings Desk', icon: Calendar },
      { id: 'rooms', label: 'Housekeeping', icon: Building },
      { id: 'staff', label: 'Staffing', icon: Users },
      { id: 'roles', label: 'Roles & Access', icon: ShieldCheck },
      { id: 'depts', label: 'Departments', icon: Layers },
      { id: 'services', label: 'Services Catalog', icon: Sparkles },
      { id: 'finance', label: 'Ledgers', icon: DollarSign },
      { id: 'audits', label: 'Audits', icon: FileSpreadsheet },
      { id: 'resorts', label: 'Properties', icon: Compass },
    ];

    return (
      <nav className="space-y-1 select-none">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-[11px] uppercase font-bold transition-all text-left cursor-pointer ${
                isActive
                  ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20'
                  : 'text-[#8A8A8A] hover:text-white hover:bg-white/5'
              } ${collapsed ? 'justify-center px-0' : ''}`}
              title={collapsed ? t.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{t.label}</span>}
            </button>
          );
        })}
      </nav>
    );
  }

  if (userRole === 'STAFF') {
    const staffTabs: { id: StaffTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
      { id: 'queue', label: 'Task Queue', icon: Activity },
      { id: 'profile', label: 'My Profile', icon: User },
    ];

    return (
      <nav className="space-y-1 select-none">
        {staffTabs.map((t) => {
          const Icon = t.icon;
          const isActive = staffTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setStaffTab(t.id)}
              className={`flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-[11px] uppercase font-bold transition-all text-left cursor-pointer ${
                isActive
                  ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20'
                  : 'text-[#8A8A8A] hover:text-white hover:bg-white/5'
              } ${collapsed ? 'justify-center px-0' : ''}`}
              title={collapsed ? t.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{t.label}</span>}
            </button>
          );
        })}
      </nav>
    );
  }

  const guestTabs: { id: GuestTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'reservations', label: 'My Bookings', icon: Calendar },
    { id: 'favorites', label: 'Saved Favorites', icon: Sparkles },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  return (
    <nav className="space-y-1 select-none">
      {guestTabs.map((t) => {
        const Icon = t.icon;
        const isActive = guestTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setGuestTab(t.id)}
            className={`flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-[11px] uppercase font-bold transition-all text-left cursor-pointer ${
              isActive
                ? 'bg-brand-accent text-white shadow-lg shadow-brand-accent/20'
                : 'text-[#8A8A8A] hover:text-white hover:bg-white/5'
            } ${collapsed ? 'justify-center px-0' : ''}`}
            title={collapsed ? t.label : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.label}</span>}
          </button>
        );
      })}
    </nav>
  );
}

function PaginationFooter({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  totalItems: number;
}) {
  return (
    <div className="shrink-0 pt-4 border-t border-white/8 flex flex-col sm:flex-row justify-between items-center gap-3 select-none">
      <span className="text-[11px] text-[#8A8A8A]">
        Page <strong className="text-white font-mono">{currentPage}</strong> of{' '}
        <strong className="text-white font-mono">{totalPages}</strong> ({totalItems} items)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-2 rounded-lg bg-white/5 border border-white/10 text-white disabled:opacity-30 hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1">
          {getPageWindow(currentPage, totalPages).map((item, idx) =>
            item === 'ellipsis' ? (
              <span key={`el-${idx}`} className="px-1.5 text-[#666] text-xs">
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                className={`w-7 h-7 rounded-lg text-xs font-bold font-mono transition-all cursor-pointer ${
                  currentPage === item
                    ? 'bg-brand-accent text-white'
                    : 'bg-white/5 text-[#8A8A8A] hover:text-white'
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>
        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-2 rounded-lg bg-white/5 border border-white/10 text-white disabled:opacity-30 hover:bg-white/10 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ModalWrapper({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-modal-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#1A1A1A] border border-white/12 rounded-2xl p-5 sm:p-7 max-w-md w-full space-y-5 shadow-2xl animate-modal-zoom relative max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center border-b border-white/8 pb-3.5">
          <h3 className="font-heading text-xl text-white">{title}</h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8A8A8A] hover:text-white cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
