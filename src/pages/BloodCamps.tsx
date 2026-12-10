import { useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Calendar, Clock, Search, Users, Loader2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { formatDate, todayISO, type Camp } from "@/lib/types";

const BloodCamps = () => {
  const { user, userType } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["camps", user?.id],
    queryFn: async () => {
      const [camps, regs, counts] = await Promise.all([
        supabase.from("camps").select("*").gte("camp_date", todayISO()).order("camp_date"),
        supabase.from("camp_registrations").select("camp_id").eq("donor_id", user!.id),
        supabase.rpc("camp_registration_counts"),
      ]);
      if (camps.error) throw camps.error;
      if (regs.error) throw regs.error;
      if (counts.error) throw counts.error;
      return {
        camps: camps.data as Camp[],
        mine: new Set((regs.data as { camp_id: string }[]).map((r) => r.camp_id)),
        counts: new Map((counts.data as { camp_id: string; registered: number }[]).map((c) => [c.camp_id, Number(c.registered)])),
      };
    },
    enabled: !!user,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!data) return [];
    if (!q) return data.camps;
    return data.camps.filter((c) => [c.name, c.venue, c.city ?? ""].some((v) => v.toLowerCase().includes(q)));
  }, [data, search]);

  const toggle = async (camp: Camp, registered: boolean) => {
    setBusyId(camp.id);
    const res = registered
      ? await supabase.from("camp_registrations").delete().eq("camp_id", camp.id).eq("donor_id", user!.id)
      : await supabase.from("camp_registrations").insert({ camp_id: camp.id, donor_id: user!.id });
    setBusyId(null);
    if (res.error) {
      return toast.error(res.error.message.includes("row-level security") ? "This camp is full or no longer open." : res.error.message);
    }
    toast.success(registered ? "Registration cancelled" : `Registered for ${camp.name}`);
    qc.invalidateQueries({ queryKey: ["camps"] });
    qc.invalidateQueries({ queryKey: ["my-camps"] });
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-8">Upcoming Blood Camps</h1>

      <div className="flex gap-3 mb-8 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, venue or city..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {isLoading && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
      {!isLoading && filtered.length === 0 && (
        <p className="text-muted-foreground">No upcoming camps{search ? " match your search" : " yet"}.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((c) => {
          const registered = data?.mine.has(c.id) ?? false;
          const count = data?.counts.get(c.id) ?? 0;
          const full = count >= c.capacity;
          const isOrganizer = c.organizer_id === user?.id;
          return (
            <div key={c.id} className="bg-card rounded-xl p-6 shadow-card hover-lift">
              <h3 className="font-semibold text-card-foreground text-lg mb-3">{c.name}</h3>
              <div className="space-y-2 text-sm text-muted-foreground mb-5">
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {[c.venue, c.city].filter(Boolean).join(", ")}</p>
                <p className="flex items-center gap-2"><Calendar className="h-4 w-4 text-accent" /> {formatDate(c.camp_date)}</p>
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" /> {c.time_slot}</p>
                <p className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" /> {count} / {c.capacity} registered</p>
                {c.description && <p className="pt-1">{c.description}</p>}
              </div>
              {isOrganizer ? (
                <span className="text-sm font-medium text-primary">You are organising this camp</span>
              ) : userType === "individual" ? (
                <Button
                  variant={registered ? "outline" : "hero"}
                  size="sm"
                  disabled={busyId === c.id || (!registered && full)}
                  onClick={() => toggle(c, registered)}
                >
                  {busyId === c.id && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  {registered ? "Cancel Registration" : full ? "Camp Full" : "Register for Camp"}
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default BloodCamps;
