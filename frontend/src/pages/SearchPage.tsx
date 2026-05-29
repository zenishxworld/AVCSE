import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Trophy, ArrowUpDown, ChevronDown, ChevronUp, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { searchApi, partnersApi } from '@/services/api';
import { CommissionRecord, Partner } from '@/types';
import { formatCurrency, formatPercent, formatDate, getCountryFlag, debounce } from '@/lib/utils';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [filters, setFilters] = useState({
    country: 'all',
    partnerId: 'all',
    minCommission: '',
    maxCommission: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, filters]);

  const { data: partners } = useQuery<Partner[]>({
    queryKey: ['partners'],
    queryFn: () => partnersApi.list().then((r) => r.data),
  });

  const searchParams_obj: Record<string, unknown> = {
    page,
    limit: 50,
    ...(debouncedQuery ? { q: debouncedQuery } : {}),
    ...(filters.country && filters.country !== 'all' ? { country: filters.country } : {}),
    ...(filters.partnerId && filters.partnerId !== 'all' ? { partnerId: filters.partnerId } : {}),
    ...(filters.minCommission ? { minCommission: filters.minCommission } : {}),
    ...(filters.maxCommission ? { maxCommission: filters.maxCommission } : {}),
  };

  const { data, isLoading } = useQuery({
    queryKey: ['search', debouncedQuery, filters, page],
    queryFn: () => searchApi.search(searchParams_obj).then((r) => r.data),
    enabled: !!(debouncedQuery || filters.country !== 'all' || filters.partnerId !== 'all'),
  });

  const records: CommissionRecord[] = data?.data || [];
  const total: number = data?.total || 0;

  const clearFilters = () => {
    setFilters({ country: 'all', partnerId: 'all', minCommission: '', maxCommission: '' });
    setQuery('');
    setDebouncedQuery('');
  };

  const hasActiveFilters = debouncedQuery || filters.country !== 'all' || filters.partnerId !== 'all' ||
    filters.minCommission || filters.maxCommission;

  // Unique countries from results
  const countries = [...new Set(records.map((r) => r.country).filter(Boolean))];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Search & Compare</h1>
        <p className="text-muted-foreground mt-1">Find the best commission for any university or course</p>
      </div>

      {/* Search Bar */}
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                id="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by university name, course, or country (e.g. Coventry, MSc Computer Science, UK)..."
                className="pl-10 h-12 text-base"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 h-12 px-4 ${showFilters ? 'border-primary text-primary' : ''}`}
              id="filter-toggle-btn"
            >
              <Filter className="w-4 h-4" />
              Filters
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Partner</label>
                <Select value={filters.partnerId} onValueChange={(v) => setFilters({ ...filters, partnerId: v })}>
                  <SelectTrigger id="partner-filter">
                    <SelectValue placeholder="All Partners" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Partners</SelectItem>
                    {partners?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Country</label>
                <Select value={filters.country} onValueChange={(v) => setFilters({ ...filters, country: v })}>
                  <SelectTrigger id="country-filter">
                    <SelectValue placeholder="All Countries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Countries</SelectItem>
                    {['United Kingdom', 'Canada', 'Australia', 'Ireland', 'United States', 'Germany', 'Netherlands', 'New Zealand'].map((c) => (
                      <SelectItem key={c} value={c}>{getCountryFlag(c)} {c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Min Commission %</label>
                <Input
                  id="min-commission-filter"
                  type="number"
                  placeholder="e.g. 10"
                  value={filters.minCommission}
                  onChange={(e) => setFilters({ ...filters, minCommission: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Max Commission %</label>
                <Input
                  id="max-commission-filter"
                  type="number"
                  placeholder="e.g. 25"
                  value={filters.maxCommission}
                  onChange={(e) => setFilters({ ...filters, maxCommission: e.target.value })}
                />
              </div>

              {hasActiveFilters && (
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
                    <X className="w-3 h-3 mr-1" /> Clear all filters
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-48 mb-2" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && records.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Found <span className="font-semibold text-foreground">{total}</span> commission records
              {debouncedQuery && <> for "<span className="text-primary">{debouncedQuery}</span>"</>}
            </p>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-500" />
              Sorted by highest commission
            </Badge>
          </div>

          <div className="space-y-3">
            {records.map((record, idx) => (
              <Card
                key={record.id}
                className={`transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                  idx === 0 ? 'border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-900/10' : ''
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4 flex-wrap sm:flex-nowrap">
                    {/* Rank */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                      idx === 0 ? 'gradient-gold text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      {idx === 0 ? <Trophy className="w-5 h-5" /> : idx + 1}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 flex-wrap">
                        <h3 className="font-semibold text-base truncate">{record.university?.name}</h3>
                        {idx === 0 && <Badge variant="gold" className="text-xs">Highest</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {record.course?.name && <span>{record.course.name} • </span>}
                        <span className="font-medium text-foreground">{record.partner?.name}</span>
                        {record.country && <span> • {getCountryFlag(record.country)} {record.country}</span>}
                      </p>
                      {record.intake && (
                        <p className="text-xs text-muted-foreground mt-1">Intake: {record.intake}</p>
                      )}
                    </div>

                    {/* Commission & Fee */}
                    <div className="flex gap-4 flex-shrink-0 items-start">
                      {record.tuitionFee && (
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Tuition Fee</p>
                          <p className="text-sm font-semibold">{formatCurrency(record.tuitionFee, record.tuitionFeeCurrency)}</p>
                        </div>
                      )}
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Commission</p>
                        {record.commissionPercent != null && (
                          <p className={`text-xl font-bold ${idx === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}>
                            {formatPercent(record.commissionPercent)}
                          </p>
                        )}
                        {record.commissionAmount != null && (
                          <p className="text-xs text-muted-foreground">{formatCurrency(record.commissionAmount)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {data && data.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">Page {page} of {data.pages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === data.pages}>
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {!isLoading && !debouncedQuery && !hasActiveFilters && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Search className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Search for commissions</h3>
            <p className="text-muted-foreground max-w-sm mx-auto">
              Type a university name, course, or country to instantly compare commissions across all your B2B partners.
            </p>
          </CardContent>
        </Card>
      )}

      {!isLoading && hasActiveFilters && records.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Search className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No results found</h3>
            <p className="text-muted-foreground">Try different keywords or upload more commission sheets</p>
            <Button variant="outline" onClick={clearFilters} className="mt-4">Clear filters</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
