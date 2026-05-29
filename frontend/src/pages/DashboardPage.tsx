import { useQuery } from '@tanstack/react-query';
import { TrendingUp, Building2, GraduationCap, Briefcase, ArrowUpRight, Clock, Trophy, CheckCircle, XCircle, Loader } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { dashboardApi } from '@/services/api';
import { DashboardStats, UploadHistory, CommissionRecord } from '@/types';
import { formatCurrency, formatPercent, formatRelativeTime, getCountryFlag } from '@/lib/utils';
import { Link } from 'react-router-dom';

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}: {
  title: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  loading?: boolean;
}) {
  return (
    <Card className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-24 mt-2" />
            ) : (
              <p className="text-3xl font-bold mt-1">{value.toLocaleString()}</p>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color} group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UploadStatusBadge({ status }: { status: UploadHistory['status'] }) {
  const variants: Record<string, { variant: 'success' | 'warning' | 'destructive' | 'info'; icon: React.ReactNode }> = {
    COMPLETED: { variant: 'success', icon: <CheckCircle className="w-3 h-3" /> },
    FAILED: { variant: 'destructive', icon: <XCircle className="w-3 h-3" /> },
    PROCESSING: { variant: 'info', icon: <Loader className="w-3 h-3 animate-spin" /> },
    PENDING: { variant: 'warning', icon: <Clock className="w-3 h-3" /> },
  };
  const { variant, icon } = variants[status] || { variant: 'info', icon: null };
  return (
    <Badge variant={variant} className="flex items-center gap-1">
      {icon}
      {status}
    </Badge>
  );
}

export function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.stats().then((r) => r.data),
    refetchInterval: 30000,
  });

  const stats = data?.stats;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back! Here's your commission intelligence overview.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="B2B Partners" value={stats?.totalPartners ?? 0} icon={Briefcase} color="gradient-primary" loading={isLoading} />
        <StatCard title="Universities" value={stats?.totalUniversities ?? 0} icon={Building2} color="bg-violet-500" loading={isLoading} />
        <StatCard title="Courses" value={stats?.totalCourses ?? 0} icon={GraduationCap} color="bg-emerald-500" loading={isLoading} />
        <StatCard title="Commission Records" value={stats?.totalCommissionRecords ?? 0} icon={TrendingUp} color="gradient-gold" loading={isLoading} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top Commission Opportunities */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                Top Commission Opportunities
              </CardTitle>
              <Link to="/commissions" className="text-xs text-primary flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-40 mb-1" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {data?.topOpportunities?.map((record: CommissionRecord, idx: number) => (
                  <div
                    key={record.id}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-muted/50 ${idx === 0 ? 'bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800' : ''}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${idx === 0 ? 'gradient-gold text-white' : 'bg-muted text-muted-foreground'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-semibold truncate">{record.university?.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {record.course?.name || 'All courses'} • {record.partner?.name}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {formatPercent(record.commissionPercent)}
                      </p>
                      <p className="text-xs text-muted-foreground">{getCountryFlag(record.country || '')} {record.country}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Uploads */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" />
                Recent Uploads
              </CardTitle>
              <Link to="/history" className="text-xs text-primary flex items-center gap-1 hover:gap-2 transition-all">
                View all <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-20 ml-auto" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {data?.recentUploads?.map((upload: UploadHistory) => (
                  <div key={upload.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium truncate">{upload.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {upload.partner?.name} • {upload.user?.name} • {formatRelativeTime(upload.createdAt)}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0 space-y-1">
                      <UploadStatusBadge status={upload.status} />
                      {upload.status === 'COMPLETED' && (
                        <p className="text-xs text-muted-foreground">{upload.importedRows}+ rows</p>
                      )}
                    </div>
                  </div>
                ))}
                {(!data?.recentUploads || data.recentUploads.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">No uploads yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Countries */}
      {data?.topCountries && data.topCountries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Commission Records by Country</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {data.topCountries.map((item) => (
                <div key={item.country} className="flex flex-col items-center p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                  <span className="text-2xl mb-1">{getCountryFlag(item.country)}</span>
                  <p className="text-sm font-semibold text-center truncate w-full text-center">{item.country}</p>
                  <p className="text-xs text-muted-foreground">{item._count.id} records</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
