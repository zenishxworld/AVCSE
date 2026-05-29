export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'CONSULTANT' | 'VIEWER';
  lastLoginAt?: string;
  createdAt: string;
}

export interface Partner {
  id: string;
  name: string;
  code: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { commissionRecords: number };
}

export interface University {
  id: string;
  name: string;
  country?: string;
  city?: string;
  website?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  name: string;
  universityId: string;
  level?: string;
  duration?: string;
  intake?: string;
  university?: Pick<University, 'id' | 'name'>;
}

export interface CommissionRecord {
  id: string;
  partnerId: string;
  universityId: string;
  courseId?: string;
  country?: string;
  tuitionFee?: number;
  tuitionFeeCurrency?: string;
  commissionPercent?: number;
  commissionAmount?: number;
  commissionCurrency?: string;
  intake?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  partner?: Pick<Partner, 'id' | 'name' | 'code'>;
  university?: Pick<University, 'id' | 'name' | 'country'>;
  course?: Pick<Course, 'id' | 'name'>;
}

export interface UploadHistory {
  id: string;
  userId: string;
  partnerId?: string;
  fileName: string;
  fileType: 'PDF' | 'XLSX' | 'CSV' | 'GOOGLE_SHEET';
  fileSize?: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  totalRows: number;
  importedRows: number;
  updatedRows: number;
  failedRows: number;
  errorDetails?: { errors?: string[]; warnings?: string[] };
  processingTime?: number;
  createdAt: string;
  updatedAt: string;
  partner?: Pick<Partner, 'name'>;
  user?: Pick<User, 'name' | 'email'>;
}

export interface DashboardStats {
  stats: {
    totalPartners: number;
    totalUniversities: number;
    totalCourses: number;
    totalCommissionRecords: number;
  };
  recentUploads: UploadHistory[];
  topOpportunities: CommissionRecord[];
  uploadsByStatus: Record<string, number>;
  topCountries: Array<{ country: string; _count: { id: number } }>;
}

export interface SearchResult {
  data: CommissionRecord[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  query?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface SearchFilters {
  q?: string;
  country?: string;
  partnerId?: string;
  universityId?: string;
  minCommission?: number;
  maxCommission?: number;
  course?: string;
  page?: number;
  limit?: number;
}
