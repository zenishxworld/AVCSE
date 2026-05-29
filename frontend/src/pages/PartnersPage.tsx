import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Briefcase, ExternalLink, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { partnersApi } from '@/services/api';
import { Partner } from '@/types';
import { useAuth } from '@/store/authContext';
import { useToast } from '@/hooks/use-toast';

const emptyForm = { name: '', code: '', contactName: '', contactEmail: '', contactPhone: '', website: '', notes: '' };

export function PartnersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'ADMIN';
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editPartner, setEditPartner] = useState<Partner | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: partners, isLoading } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => partnersApi.create(data),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Partner created successfully' });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      setShowForm(false);
      setForm(emptyForm);
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create partner';
      toast({ variant: 'destructive', title: 'Error', description: msg });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => partnersApi.update(id, data),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Partner updated' });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      setEditPartner(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => partnersApi.delete(id),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Partner deactivated' });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
    },
  });

  const filtered = partners?.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.code.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const openEdit = (p: Partner) => {
    setEditPartner(p);
    setForm({
      name: p.name, code: p.code,
      contactName: p.contactName || '', contactEmail: p.contactEmail || '',
      contactPhone: p.contactPhone || '', website: p.website || '', notes: p.notes || '',
    });
  };

  const handleSubmit = () => {
    if (!form.name || !form.code) {
      toast({ variant: 'destructive', title: 'Name and code are required' });
      return;
    }
    if (editPartner) {
      updateMutation.mutate({ id: editPartner.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">B2B Partners</h1>
          <p className="text-muted-foreground mt-1">Manage your commission data providers</p>
        </div>
        {isAdmin && (
          <Button onClick={() => { setShowForm(true); setForm(emptyForm); setEditPartner(null); }} id="add-partner-btn">
            <Plus className="w-4 h-4 mr-2" /> Add Partner
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          id="partner-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search partners..."
          className="pl-9"
        />
      </div>

      {/* Partners Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-32 mb-3" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((partner) => (
            <Card key={partner.id} className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{partner.name}</h3>
                      <Badge variant="secondary" className="text-xs mt-0.5">{partner.code}</Badge>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(partner)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => { if (confirm('Deactivate this partner?')) deleteMutation.mutate(partner.id); }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 text-sm text-muted-foreground">
                  {partner.contactName && <p>👤 {partner.contactName}</p>}
                  {partner.contactEmail && <p>✉️ {partner.contactEmail}</p>}
                  {partner.contactPhone && <p>📞 {partner.contactPhone}</p>}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                  <Badge variant={partner.isActive ? 'success' : 'secondary'}>
                    {partner.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  {partner._count && (
                    <span className="text-xs text-muted-foreground">
                      {partner._count.commissionRecords} records
                    </span>
                  )}
                  {partner.website && (
                    <a href={partner.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:opacity-70 transition-opacity">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Briefcase className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="font-semibold">No partners found</p>
            {isAdmin && <p className="text-muted-foreground text-sm mt-1">Add your first B2B partner to get started</p>}
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={showForm || !!editPartner} onOpenChange={() => { setShowForm(false); setEditPartner(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editPartner ? 'Edit Partner' : 'Add New Partner'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1.5 block">Partner Name *</label>
                <Input id="partner-name-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Education 360" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Code *</label>
                <Input id="partner-code-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. EDU360" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Contact Name</label>
                <Input id="partner-contact-input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} placeholder="John Smith" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Email</label>
                <Input id="partner-email-input" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="contact@partner.com" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block">Phone</label>
                <Input id="partner-phone-input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} placeholder="+44 20 ..." />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1.5 block">Website</label>
                <Input id="partner-website-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1.5 block">Notes</label>
                <Input id="partner-notes-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowForm(false); setEditPartner(null); }}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} id="save-partner-btn">
              {(createMutation.isPending || updateMutation.isPending) ? 'Saving...' : editPartner ? 'Update Partner' : 'Create Partner'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
