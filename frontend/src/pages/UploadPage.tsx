import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQuery } from '@tanstack/react-query';
import { Upload, FileSpreadsheet, FileText, Link, CheckCircle, XCircle, Loader, Clock, Plus, X, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { uploadApi, partnersApi } from '@/services/api';
import { Partner, UploadHistory } from '@/types';
import { formatFileSize, formatRelativeTime } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface UploadItem {
  id: string;
  file?: File;
  sheetUrl?: string;
  partnerId: string;
  status: 'ready' | 'uploading' | 'processing' | 'done' | 'error';
  progress: number;
  uploadId?: string;
  result?: { importedRows: number; updatedRows: number; failedRows: number };
  error?: string;
}

function FileTypeIcon({ name }: { name: string }) {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return <FileText className="w-5 h-5 text-red-500" />;
  if (ext === 'csv') return <FileText className="w-5 h-5 text-green-500" />;
  return <FileSpreadsheet className="w-5 h-5 text-emerald-500" />;
}

function StatusBadge({ status }: { status: UploadItem['status'] }) {
  const variants = {
    ready: { variant: 'secondary' as const, label: 'Ready', icon: <Clock className="w-3 h-3" /> },
    uploading: { variant: 'info' as const, label: 'Uploading', icon: <Loader className="w-3 h-3 animate-spin" /> },
    processing: { variant: 'info' as const, label: 'Processing', icon: <Loader className="w-3 h-3 animate-spin" /> },
    done: { variant: 'success' as const, label: 'Complete', icon: <CheckCircle className="w-3 h-3" /> },
    error: { variant: 'destructive' as const, label: 'Failed', icon: <XCircle className="w-3 h-3" /> },
  };
  const { variant, label, icon } = variants[status];
  return (
    <Badge variant={variant} className="flex items-center gap-1">
      {icon} {label}
    </Badge>
  );
}

export function UploadPage() {
  const { toast } = useToast();
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [sheetUrl, setSheetUrl] = useState('');
  const [defaultPartnerId, setDefaultPartnerId] = useState('');

  const { data: partners } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list().then((r) => r.data),
  });

  const { data: historyData, refetch: refetchHistory } = useQuery({
    queryKey: ['upload-history'],
    queryFn: () => uploadApi.history().then((r) => r.data),
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newItems: UploadItem[] = acceptedFiles.map((file) => ({
      id: Math.random().toString(36).slice(2),
      file,
      partnerId: defaultPartnerId,
      status: 'ready',
      progress: 0,
    }));
    setUploads((prev) => [...prev, ...newItems]);
  }, [defaultPartnerId]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    multiple: true,
  });

  const addSheetUrl = () => {
    if (!sheetUrl.includes('docs.google.com')) {
      toast({ variant: 'destructive', title: 'Invalid URL', description: 'Please enter a valid Google Sheets URL' });
      return;
    }
    setUploads((prev) => [...prev, {
      id: Math.random().toString(36).slice(2),
      sheetUrl,
      partnerId: defaultPartnerId,
      status: 'ready',
      progress: 0,
    }]);
    setSheetUrl('');
  };

  const updateItem = (id: string, updates: Partial<UploadItem>) => {
    setUploads((prev) => prev.map((u) => u.id === id ? { ...u, ...updates } : u));
  };

  const removeItem = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const pollStatus = async (uploadId: string, itemId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await uploadApi.status(uploadId);
        const h = res.data as UploadHistory;
        if (h.status === 'COMPLETED') {
          clearInterval(interval);
          updateItem(itemId, {
            status: 'done',
            progress: 100,
            result: { importedRows: h.importedRows, updatedRows: h.updatedRows, failedRows: h.failedRows },
          });
          refetchHistory();
        } else if (h.status === 'FAILED') {
          clearInterval(interval);
          const errors = (h.errorDetails as { errors?: string[] } | null)?.errors || [];
          updateItem(itemId, { status: 'error', error: errors[0] || 'Processing failed' });
        }
      } catch {
        clearInterval(interval);
      }
    }, 2000);
  };

  const processItem = async (item: UploadItem) => {
    if (!item.partnerId) {
      toast({ variant: 'destructive', title: 'Partner required', description: 'Please select a partner for this upload' });
      return;
    }

    updateItem(item.id, { status: 'uploading', progress: 0 });

    try {
      let res;
      if (item.file) {
        res = await uploadApi.uploadFile(item.file, item.partnerId, (p) => {
          updateItem(item.id, { progress: p });
        });
      } else if (item.sheetUrl) {
        res = await uploadApi.uploadGoogleSheet(item.sheetUrl, item.partnerId);
      } else return;

      const uploadId = res.data.uploadId;
      updateItem(item.id, { status: 'processing', uploadId, progress: 100 });
      await pollStatus(uploadId, item.id);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Upload failed';
      updateItem(item.id, { status: 'error', error: msg });
    }
  };

  const processAll = () => {
    uploads.filter((u) => u.status === 'ready').forEach(processItem);
  };

  const readyCount = uploads.filter((u) => u.status === 'ready').length;
  const doneCount = uploads.filter((u) => u.status === 'done').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Upload Center</h1>
        <p className="text-muted-foreground mt-1">Import commission sheets from PDF, Excel, CSV, or Google Sheets</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          {/* Default partner selector */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium whitespace-nowrap">Default Partner:</label>
                <Select value={defaultPartnerId} onValueChange={setDefaultPartnerId}>
                  <SelectTrigger className="flex-1" id="default-partner-select">
                    <SelectValue placeholder="Select default partner..." />
                  </SelectTrigger>
                  <SelectContent>
                    {partners?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200 ${
              isDragActive
                ? 'border-primary bg-primary/5 scale-[1.01] dropzone-active'
                : 'border-border hover:border-primary/50 hover:bg-muted/30'
            }`}
            id="upload-dropzone"
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isDragActive ? 'gradient-primary animate-bounce' : 'bg-muted'}`}>
                <Upload className={`w-8 h-8 ${isDragActive ? 'text-white' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className="text-lg font-semibold">
                  {isDragActive ? 'Drop files here!' : 'Drag & drop commission files'}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  Supports PDF, Excel (.xlsx), and CSV files
                </p>
              </div>
              <Button variant="outline" type="button" size="sm">Browse files</Button>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="w-4 h-4 text-red-400" /> PDF
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> XLSX
                <FileText className="w-4 h-4 text-blue-400" /> CSV
              </div>
            </div>
          </div>

          {/* Google Sheet URL */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Link className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">Import from Google Sheets</span>
              </div>
              <div className="flex gap-2">
                <Input
                  id="sheet-url-input"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1"
                />
                <Button onClick={addSheetUrl} variant="outline" disabled={!sheetUrl} id="add-sheet-btn">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Upload Queue */}
          {uploads.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Upload Queue ({uploads.length})</CardTitle>
                  {readyCount > 0 && (
                    <Button size="sm" onClick={processAll} id="process-all-btn">
                      Process All ({readyCount})
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {uploads.map((item) => (
                    <div key={item.id} className="border border-border rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        {item.file ? (
                          <FileTypeIcon name={item.file.name} />
                        ) : (
                          <ExternalLink className="w-5 h-5 text-blue-500 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium truncate">
                                {item.file?.name || item.sheetUrl}
                              </p>
                              {item.file && (
                                <p className="text-xs text-muted-foreground">{formatFileSize(item.file.size)}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <StatusBadge status={item.status} />
                              {item.status === 'ready' && (
                                <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Partner selector per item */}
                          {item.status === 'ready' && (
                            <div className="flex gap-2 mt-2">
                              <Select
                                value={item.partnerId}
                                onValueChange={(v) => updateItem(item.id, { partnerId: v })}
                              >
                                <SelectTrigger className="h-8 text-xs flex-1">
                                  <SelectValue placeholder="Select partner..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {partners?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <Button size="sm" className="h-8 text-xs" onClick={() => processItem(item)}>
                                Upload
                              </Button>
                            </div>
                          )}

                          {/* Progress */}
                          {(item.status === 'uploading' || item.status === 'processing') && (
                            <div className="mt-2">
                              <Progress value={item.status === 'uploading' ? item.progress : 100} className="h-1.5" />
                              <p className="text-xs text-muted-foreground mt-1">
                                {item.status === 'uploading' ? `Uploading ${item.progress}%` : 'Processing data...'}
                              </p>
                            </div>
                          )}

                          {/* Result */}
                          {item.status === 'done' && item.result && (
                            <div className="mt-2 flex gap-3 text-xs">
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">✓ {item.result.importedRows} imported</span>
                              {item.result.updatedRows > 0 && <span className="text-blue-600 dark:text-blue-400">↑ {item.result.updatedRows} updated</span>}
                              {item.result.failedRows > 0 && <span className="text-destructive">✗ {item.result.failedRows} failed</span>}
                            </div>
                          )}

                          {/* Error */}
                          {item.status === 'error' && (
                            <p className="text-xs text-destructive mt-1">{item.error}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Recent History */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Upload History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {historyData?.data?.slice(0, 8).map((h: UploadHistory) => (
                  <div key={h.id} className="flex items-start gap-2 py-2 border-b border-border/50 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{h.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {h.partner?.name} • {formatRelativeTime(h.createdAt)}
                      </p>
                      {h.status === 'COMPLETED' && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">
                          {h.importedRows} imported, {h.updatedRows} updated
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        h.status === 'COMPLETED' ? 'success' :
                        h.status === 'FAILED' ? 'destructive' :
                        h.status === 'PROCESSING' ? 'info' : 'warning'
                      }
                      className="text-xs flex-shrink-0"
                    >
                      {h.status}
                    </Badge>
                  </div>
                ))}
                {(!historyData?.data || historyData.data.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">No upload history yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card className="mt-4 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm font-medium mb-3 text-primary">💡 Upload Tips</p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>• Excel files work best — ensure headers are in row 1</li>
                <li>• The system auto-detects column names like "University", "Institution", "College"</li>
                <li>• Duplicates are automatically updated, not duplicated</li>
                <li>• Google Sheets must be publicly accessible or shared</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
