import { useQuery } from '@tanstack/react-query';
import { searchApi } from '@/services/api';
import { University } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Building2, Search, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCountryFlag } from '@/lib/utils';

export function UniversitiesPage() {
  const [search, setSearch] = useState('');

  const { data: universities, isLoading } = useQuery<University[]>({
    queryKey: ['universities', search],
    queryFn: () => searchApi.universities(search).then((r) => r.data),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Universities</h1>
        <p className="text-muted-foreground mt-1">All universities with commission records</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          id="university-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search universities..."
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-5 w-40 mb-2" /><Skeleton className="h-4 w-24" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {universities?.map((uni) => (
            <Card key={uni.id} className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm leading-tight">{uni.name}</h3>
                    {uni.country && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {getCountryFlag(uni.country)} {uni.country}
                        {uni.city && <span> • {uni.city}</span>}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-border/50">
                  <Link
                    to={`/search?q=${encodeURIComponent(uni.name)}`}
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <TrendingUp className="w-3 h-3" />
                    Compare commissions
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && (!universities || universities.length === 0) && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Building2 className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
            <p className="font-semibold">No universities found</p>
            <p className="text-sm text-muted-foreground mt-1">Upload commission sheets to populate universities</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
