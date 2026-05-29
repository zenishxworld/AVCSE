import { useQuery } from '@tanstack/react-query';
import { uploadApi } from '@/services/api';
import { UploadHistory } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatFileSize, formatRelativeTime } from '@/lib/utils';
import { FileSpreadsheet, FileText, ExternalLink, CheckCircle, XCircle, Loader, Clock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

function FileTypeIcon({ type }: { type: string }) {
  if (type === 'PDF') return <FileText className="w-4 h-4 text-red-500" />;
  if (type === 'CSV') return <FileText className="w-4 h-4 text-green-500" />;
  if (type === 'GOOGLE_SHEET') return <ExternalLink className="w-4 h-4 text-blue-500" />;
  return <FileSpreadsheet className="w-4 h-4 text-emerald-500" />;
}

function StatusBadge({ status }: { status: UploadHistory['status'] }) {
  const map = {
    COMPLETED: { variant: 'success' as const, icon: <CheckCircle className="w-3 h-3" /> },
    FAILED: { variant: 'destructive' as const, icon: <XCircle className="w-3 h-3" /> },
    PROCESSING: { variant: 'info' as const, icon: <Loader className="w-3 h-3 animate-spin" /> },
    PENDING: { variant: 'warning' as const, icon: <Clock className="w-3 h-3" /> },
  };
  const { variant, icon } = map[status] || { variant: 'secondary' as const, icon: null };
  return (
    <Badge variant={variant} className="flex items-center gap-1">
      {icon} {status}
    </Badge>
  );
}

export function HistoryPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['upload-history', page],
    queryFn: () => uploadApi.history(page, 20).then((r) => r.data),
    refetchInterval: 10000,
  });

  const history: UploadHistory[] = data?.data || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Upload History</h1>
        <p className="text-muted-foreground mt-1">Track all commission data uploads and their status</p>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="p-4 flex items-center gap-4">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-48 mb-2" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {history.map((upload) => (
                <div key={upload.id} className="p-4 flex items-start gap-4 hover:bg-muted/30 transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                    <FileTypeIcon type={upload.fileType} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-sm font-semibold truncate max-w-sm">{upload.fileName}</p>
                      <Badge variant="outline" className="text-xs">{upload.fileType}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {upload.partner?.name} • by {upload.user?.name} • {formatRelativeTime(upload.createdAt)}
                      {upload.fileSize && <span> • {formatFileSize(upload.fileSize)}</span>}
                    </p>

                    {upload.status === 'COMPLETED' && (
                      <div className="flex gap-3 mt-1.5 text-xs">
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          ✓ {upload.importedRows} new records
                        </span>
                        {upload.updatedRows > 0 && (
                          <span className="text-blue-600 dark:text-blue-400">
                            ↑ {upload.updatedRows} updated
                          </span>
                        )}
                        {upload.failedRows > 0 && (
                          <span className="text-destructive">
                            ✗ {upload.failedRows} failed
                          </span>
                        )}
                        {upload.processingTime && (
                          <span className="text-muted-foreground">
                            in {(upload.processingTime / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>
                    )}

                    {upload.status === 'FAILED' && upload.errorDetails && (
                      <div className="mt-1.5">
                        <p className="text-xs text-destructive">
                          {(upload.errorDetails as { errors?: string[] }).errors?.[0] || 'Processing failed'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    <StatusBadge status={upload.status} />
                  </div>
                </div>
              ))}
            </div>

            {history.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <FileSpreadsheet className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No upload history yet</p>
                <p className="text-sm">Start by uploading commission sheets</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {data.pages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === data.pages}>Next</Button>
        </div>
      )}
    </div>
  );
}
