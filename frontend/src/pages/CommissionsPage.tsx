import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnDef,
  flexRender,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table';
import { ArrowUpDown, ArrowUp, ArrowDown, Pencil, Trash2, Search, Filter, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { commissionsApi, partnersApi } from '@/services/api';
import { CommissionRecord, Partner } from '@/types';
import { formatCurrency, formatPercent, formatDate, getCountryFlag } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export function CommissionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sorting, setSorting] = useState<SortingState>([{ id: 'commissionPercent', desc: true }]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [editRecord, setEditRecord] = useState<CommissionRecord | null>(null);
  const [page, setPage] = useState(1);
  const limit = 100;

  const params: Record<string, unknown> = { page, limit, sortBy: 'commissionPercent', order: 'desc' };
  if (partnerFilter !== 'all') params.partnerId = partnerFilter;
  if (countryFilter !== 'all') params.country = countryFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['commissions', params],
    queryFn: () => commissionsApi.list(params).then((r) => r.data),
  });

  const { data: partners } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => commissionsApi.delete(id),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Record deleted' });
      queryClient.invalidateQueries({ queryKey: ['commissions'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      commissionsApi.update(id, data),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Record updated successfully' });
      queryClient.invalidateQueries({ queryKey: ['commissions'] });
      setEditRecord(null);
    },
  });

  const records: CommissionRecord[] = data?.data || [];

  const columns: ColumnDef<CommissionRecord>[] = [
    {
      id: 'rank',
      header: '#',
      cell: ({ row }) => {
        const idx = row.index;
        return (
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${idx === 0 ? 'gradient-gold text-white' : 'bg-muted text-muted-foreground'}`}>
            {idx === 0 ? <Trophy className="w-3.5 h-3.5" /> : idx + 1}
          </div>
        );
      },
      size: 50,
    },
    {
      accessorKey: 'partner.name',
      header: 'Partner',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{row.original.partner?.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.partner?.code}</p>
        </div>
      ),
    },
    {
      accessorKey: 'university.name',
      header: 'University',
      cell: ({ row }) => (
        <div className="max-w-[200px]">
          <p className="font-medium text-sm truncate">{row.original.university?.name}</p>
          {row.original.country && (
            <p className="text-xs text-muted-foreground">{getCountryFlag(row.original.country)} {row.original.country}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'course.name',
      header: 'Course',
      cell: ({ row }) => (
        <p className="text-sm max-w-[180px] truncate">{row.original.course?.name || <span className="text-muted-foreground italic">All courses</span>}</p>
      ),
    },
    {
      accessorKey: 'tuitionFee',
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 hover:text-foreground transition-colors"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Tuition Fee
          {column.getIsSorted() === 'asc' ? <ArrowUp className="w-3 h-3" /> : column.getIsSorted() === 'desc' ? <ArrowDown className="w-3 h-3" /> : <ArrowUpDown className="w-3 h-3 opacity-50" />}
        </button>
      ),
      cell: ({ row }) => (
        <p className="text-sm font-medium">{formatCurrency(row.original.tuitionFee, row.original.tuitionFeeCurrency)}</p>
      ),
    },
    {
      accessorKey: 'commissionPercent',
      header: ({ column }) => (
        <button
          className="flex items-center gap-1 hover:text-foreground transition-colors"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Commission %
          {column.getIsSorted() === 'asc' ? <ArrowUp className="w-3 h-3" /> : column.getIsSorted() === 'desc' ? <ArrowDown className="w-3 h-3" /> : <ArrowUpDown className="w-3 h-3 opacity-50" />}
        </button>
      ),
      cell: ({ row }) => {
        const pct = row.original.commissionPercent;
        const isHigh = pct != null && pct >= 15;
        return (
          <div>
            <span className={`text-base font-bold ${isHigh ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
              {formatPercent(pct)}
            </span>
            {row.original.commissionAmount != null && (
              <p className="text-xs text-muted-foreground">{formatCurrency(row.original.commissionAmount)}</p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'intake',
      header: 'Intake',
      cell: ({ row }) => <p className="text-sm text-muted-foreground">{row.original.intake || '—'}</p>,
    },
    {
      accessorKey: 'updatedAt',
      header: 'Updated',
      cell: ({ row }) => <p className="text-xs text-muted-foreground">{formatDate(row.original.updatedAt)}</p>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditRecord(row.original)}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={() => {
              if (confirm('Delete this record?')) deleteMutation.mutate(row.original.id);
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data: records,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // Edit dialog form state
  const [editForm, setEditForm] = useState({
    commissionPercent: '',
    commissionAmount: '',
    tuitionFee: '',
    intake: '',
    notes: '',
  });

  const openEdit = (record: CommissionRecord) => {
    setEditRecord(record);
    setEditForm({
      commissionPercent: record.commissionPercent?.toString() || '',
      commissionAmount: record.commissionAmount?.toString() || '',
      tuitionFee: record.tuitionFee?.toString() || '',
      intake: record.intake || '',
      notes: record.notes || '',
    });
  };

  const saveEdit = () => {
    if (!editRecord) return;
    updateMutation.mutate({
      id: editRecord.id,
      data: {
        commissionPercent: editForm.commissionPercent ? parseFloat(editForm.commissionPercent) : undefined,
        commissionAmount: editForm.commissionAmount ? parseFloat(editForm.commissionAmount) : undefined,
        tuitionFee: editForm.tuitionFee ? parseFloat(editForm.tuitionFee) : undefined,
        intake: editForm.intake || undefined,
        notes: editForm.notes || undefined,
      },
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Commission Records</h1>
        <p className="text-muted-foreground mt-1">All commission data sorted by highest commission</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 relative min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="commission-search"
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Filter records..."
                className="pl-9"
              />
            </div>
            <Select value={partnerFilter} onValueChange={setPartnerFilter}>
              <SelectTrigger className="w-44" id="commission-partner-filter">
                <SelectValue placeholder="All Partners" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Partners</SelectItem>
                {partners?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="w-44" id="commission-country-filter">
                <SelectValue placeholder="All Countries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Countries</SelectItem>
                {['United Kingdom', 'Canada', 'Australia', 'Ireland', 'United States', 'Germany'].map((c) => (
                  <SelectItem key={c} value={c}>{getCountryFlag(c)} {c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full commission-table">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3 text-left whitespace-nowrap">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {isLoading ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i}>
                      {columns.map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  table.getRowModel().rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={`border-t border-border transition-colors ${idx === 0 ? 'highest-commission' : 'hover:bg-muted/30'}`}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && table.getRowModel().rows.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No commission records found</p>
              <p className="text-sm mt-1">Upload commission sheets to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {data.pages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === data.pages}>Next</Button>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editRecord} onOpenChange={() => setEditRecord(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Commission Record</DialogTitle>
          </DialogHeader>
          {editRecord && (
            <div className="space-y-4 py-2">
              <div className="p-3 rounded-lg bg-muted/50 text-sm">
                <p className="font-semibold">{editRecord.university?.name}</p>
                <p className="text-muted-foreground">{editRecord.course?.name} • {editRecord.partner?.name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Commission %</label>
                  <Input
                    id="edit-commission-percent"
                    type="number"
                    value={editForm.commissionPercent}
                    onChange={(e) => setEditForm({ ...editForm, commissionPercent: e.target.value })}
                    placeholder="e.g. 15"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Commission Amount</label>
                  <Input
                    id="edit-commission-amount"
                    type="number"
                    value={editForm.commissionAmount}
                    onChange={(e) => setEditForm({ ...editForm, commissionAmount: e.target.value })}
                    placeholder="e.g. 2700"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Tuition Fee</label>
                  <Input
                    id="edit-tuition-fee"
                    type="number"
                    value={editForm.tuitionFee}
                    onChange={(e) => setEditForm({ ...editForm, tuitionFee: e.target.value })}
                    placeholder="e.g. 18000"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Intake</label>
                  <Input
                    id="edit-intake"
                    value={editForm.intake}
                    onChange={(e) => setEditForm({ ...editForm, intake: e.target.value })}
                    placeholder="e.g. September 2024"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Notes</label>
                <Input
                  id="edit-notes"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  placeholder="Additional notes..."
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRecord(null)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={updateMutation.isPending} id="save-edit-btn">
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
