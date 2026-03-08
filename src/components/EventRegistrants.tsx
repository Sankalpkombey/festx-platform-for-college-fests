import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Registrant {
  id: string;
  registered_at: string;
  display_name: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  college_name: string | null;
}

interface EventRegistrantsProps {
  eventId: string;
}

export const EventRegistrants: React.FC<EventRegistrantsProps> = ({ eventId }) => {
  const [registrants, setRegistrants] = useState<Registrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreator, setIsCreator] = useState(false);

  useEffect(() => {
    checkCreatorAndFetch();
  }, [eventId]);

  const checkCreatorAndFetch = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }

    // Check if current user is the event creator
    const { data: event } = await supabase
      .from('events')
      .select('created_by')
      .eq('id', eventId)
      .maybeSingle();

    if (!event || event.created_by !== session.user.id) {
      setLoading(false);
      return;
    }

    setIsCreator(true);

    // Fetch registrations with profile data
    const { data: regs } = await supabase
      .from('event_registrations')
      .select(`
        id,
        registered_at,
        user_id
      `)
      .eq('event_id', eventId)
      .order('registered_at', { ascending: true });

    if (!regs || regs.length === 0) {
      setRegistrants([]);
      setLoading(false);
      return;
    }

    // Fetch profiles for all registered users
    const userIds = regs.map(r => r.user_id);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, phone, bio, college_id')
      .in('user_id', userIds);

    // Fetch college names
    const collegeIds = (profiles || []).map(p => p.college_id).filter(Boolean) as string[];
    let collegeMap: Record<string, string> = {};
    if (collegeIds.length > 0) {
      const { data: colleges } = await supabase
        .from('colleges')
        .select('id, name')
        .in('id', collegeIds);
      collegeMap = Object.fromEntries((colleges || []).map(c => [c.id, c.name]));
    }

    const profileMap = Object.fromEntries(
      (profiles || []).map(p => [p.user_id, p])
    );

    const merged: Registrant[] = regs.map(r => {
      const p = profileMap[r.user_id];
      return {
        id: r.id,
        registered_at: r.registered_at,
        display_name: p?.display_name || null,
        email: null, // We don't expose email from auth
        phone: p?.phone || null,
        bio: p?.bio || null,
        college_name: p?.college_id ? collegeMap[p.college_id] || null : null,
      };
    });

    setRegistrants(merged);
    setLoading(false);
  };

  if (!isCreator) return null;

  return (
    <div className="mt-8">
      <h3 className="text-[11px] font-medium uppercase mb-4 tracking-wider">
        Registered Users ({registrants.length})
      </h3>

      {loading ? (
        <p className="text-sm text-gray-500">Loading registrants...</p>
      ) : registrants.length === 0 ? (
        <p className="text-sm text-gray-500">No registrations yet.</p>
      ) : (
        <div className="space-y-3">
          {registrants.map((r, i) => (
            <div key={r.id} className="border border-[#1A1A1A] p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-gray-400">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-sm font-medium truncate">
                      {r.display_name || 'Anonymous'}
                    </span>
                  </div>
                  {r.college_name && (
                    <p className="text-[11px] text-gray-500 mt-1 ml-6">{r.college_name}</p>
                  )}
                  {r.bio && (
                    <p className="text-xs text-gray-600 mt-1 ml-6 line-clamp-2">{r.bio}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  {r.phone && (
                    <p className="text-xs text-gray-600">{r.phone}</p>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1">
                    {new Date(r.registered_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
