export type AdminTab =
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

export type GuestTab = 'reservations' | 'favorites' | 'profile';
export type StaffTab = 'queue' | 'profile';

export interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
  type?: string;
  department?: string;
}

export interface RoomTypeItem {
  id: string;
  name: string;
  basePrice?: number | string;
}

export interface ResortSummary {
  id: string;
  name: string;
  location?: string;
  rating?: number;
  description?: string;
  images?: string[];
  latitude?: number;
  longitude?: number;
  _count?: {
    rooms?: number;
  };
}

export interface RoomItem {
  id: string;
  roomNum: string;
  floor: string;
  status: string;
  resortId?: string;
  resort?: ResortSummary;
  roomType?: RoomTypeItem;
}

export interface PaymentItem {
  id: string;
  reservationId: string;
  amount: number | string;
  method: string;
  status: string;
  paidAt: string | null;
}

export interface ReservationItem {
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

export interface PaymentLedgerItem extends PaymentItem {
  booking: ReservationItem;
}

export interface AuditLogItem {
  id: string;
  action: 'BOOKING_CREATED' | 'PAYMENT_CONFIRMED' | 'BOOKING_CANCELED';
  user: string;
  timestamp: string;
  details: string;
  ip: string;
}

export interface StaffItem {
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

export interface DepartmentItem {
  id: string;
  name: string;
  managerName: string;
  staffs?: StaffItem[];
  _count?: { staff?: number };
}

export interface RoleItem {
  id: string;
  name: string;
  description?: string;
  permissions?: string[];
  staffCount?: number;
}

export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  price: number | string;
  staffName?: string;
}

export interface AdminOverviewData {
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

export const ADMIN_TABS: AdminTab[] = [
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

export type AdminNavGroup = 'Operations' | 'Organization' | 'Portfolio & Ledger';

export interface AdminTabMeta {
  id: AdminTab;
  label: string;
  group: AdminNavGroup;
  description: string;
}

export const ADMIN_TAB_META: Record<AdminTab, AdminTabMeta> = {
  overview: {
    id: 'overview',
    label: 'Overview',
    group: 'Operations',
    description: 'Real-time occupancy pulse, room status board, and gross revenue metrics',
  },
  bookings: {
    id: 'bookings',
    label: 'Bookings Desk',
    group: 'Operations',
    description: 'Manage guest arrivals, active stays, check-outs, and cancellations',
  },
  rooms: {
    id: 'rooms',
    label: 'Housekeeping',
    group: 'Operations',
    description: 'Monitor room cleanliness states and dispatch staff turnarounds',
  },
  staff: {
    id: 'staff',
    label: 'Staffing',
    group: 'Organization',
    description: 'Directory of operators, shift rotations, and departmental assignments',
  },
  depts: {
    id: 'depts',
    label: 'Departments',
    group: 'Organization',
    description: 'Operational teams, department leads, and active workforce structure',
  },
  roles: {
    id: 'roles',
    label: 'Roles & Access',
    group: 'Organization',
    description: 'Role-based security scopes and permission capability definitions',
  },
  services: {
    id: 'services',
    label: 'Services Catalog',
    group: 'Organization',
    description: 'Curated concierge, spa, dining, and private excursion pricing matrix',
  },
  resorts: {
    id: 'resorts',
    label: 'Properties',
    group: 'Portfolio & Ledger',
    description: 'Manage luxury destinations, coordinates, ratings, and visual galleries',
  },
  finance: {
    id: 'finance',
    label: 'Ledgers',
    group: 'Portfolio & Ledger',
    description: 'Settlement records, payment methods, refunds, and CSV reconciliation',
  },
  audits: {
    id: 'audits',
    label: 'Audits',
    group: 'Portfolio & Ledger',
    description: 'Immutable activity trail of reservations, payments, and cancellations',
  },
};
