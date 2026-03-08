import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { GraduationCap, Search } from 'lucide-react';
import { SEOHead } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { CollegeRequestForm } from '@/components/CollegeRequestForm';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface College {
  id: string;
  name: string;
  short_name: string | null;
  city: string | null;
  state: string | null;
  logo_url: string | null;
  website_url: string | null;
}

const DISPLAY_LIMIT = 6;

const Colleges = () => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchColleges = async () => {
      const { data, error } = await supabase
        .from('colleges')
        .select('*')
        .order('name');
      if (!error && data) setColleges(data);
      setLoading(false);
    };
    fetchColleges();
  }, []);

  const filteredColleges = colleges.filter((c) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.short_name && c.short_name.toLowerCase().includes(q)) ||
      (c.city && c.city.toLowerCase().includes(q)) ||
      (c.state && c.state.toLowerCase().includes(q))
    );
  });

  const displayColleges = searchQuery
    ? filteredColleges
    : showAll
      ? filteredColleges
      : filteredColleges.slice(0, DISPLAY_LIMIT);

  const hasMore = !searchQuery && filteredColleges.length > DISPLAY_LIMIT;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Colleges" description="Browse colleges and universities hosting events on FestX" />
      <Navbar />
      <section className="pt-32 md:pt-40 px-4 md:px-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl md:text-5xl font-medium">Colleges</h1>
            <CollegeRequestForm />
          </div>

          <div className="relative mb-8">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, city, or state..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAll(false);
              }}
              className="pl-10"
            />
          </div>

          {loading ? (
            <p className="text-muted-foreground">Loading colleges...</p>
          ) : displayColleges.length === 0 ? (
            <p className="text-muted-foreground">
              {searchQuery ? 'No colleges match your search.' : 'No colleges added yet.'}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                {displayColleges.map((college) => (
                  <div
                    key={college.id}
                    onClick={() => navigate(`/colleges/${college.id}`)}
                    className="border border-foreground/20 p-3 sm:p-5 cursor-pointer hover:border-foreground transition-colors group flex flex-col sm:flex-row items-center sm:items-start gap-2 sm:gap-4 text-center sm:text-left"
                  >
                    <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                      {college.logo_url ? (
                        <img src={college.logo_url} alt={college.name} className="w-full h-full object-contain" />
                      ) : (
                        <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-lg font-medium leading-tight">{college.name}</h3>
                      {college.short_name && <p className="text-xs sm:text-sm text-muted-foreground">{college.short_name}</p>}
                      {(college.city || college.state) && (
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">
                          {[college.city, college.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {hasMore && !showAll && (
                <div className="flex justify-center mt-8">
                  <Button variant="outline" onClick={() => setShowAll(true)}>
                    View all colleges ({filteredColleges.length})
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Colleges;
