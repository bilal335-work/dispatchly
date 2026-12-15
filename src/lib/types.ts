export interface DispatchCompany {
  id: string;
  name: string;
  slug: string;
  trade: string;
  phone: string;
  address: string;
  timezone: string;
  isDemo: boolean;
}

export interface DispatchTechnician {
  id: string;
  companyId: string;
  name: string;
  specialty: string;
  phone: string;
  vanNumber: string;
  isActive: boolean;
}

export interface DispatchCustomer {
  id: string;
  companyId: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  serviceAddress: string;
  accessNotes: string;
  _count?: {
    jobs: number;
  };
}

export interface DispatchJobNote {
  id: string;
  jobId: string;
  authorName: string;
  authorRole: string;
  body: string;
  createdAt: string;
}

export interface DispatchJob {
  id: string;
  jobNumber: string;
  companyId: string;
  customerId: string;
  technicianId: string | null;
  title: string;
  tradeType: string;
  priority: string;
  status: string;
  serviceAddress: string;
  summary: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  etaWindowStart: string | null;
  etaWindowEnd: string | null;
  enRouteAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
  statusToken: string;
  createdAt: string;
  updatedAt: string;
  customer: DispatchCustomer;
  technician: DispatchTechnician | null;
  notes: DispatchJobNote[];
}

export interface ConflictItem {
  jobId: string;
  jobNumber: string;
  title: string;
  customerName: string;
  status: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  overlapMinutes: number;
}
