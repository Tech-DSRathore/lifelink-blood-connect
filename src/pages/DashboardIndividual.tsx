import DashboardLayout from "@/components/DashboardLayout";
import { Droplet, Calendar, Heart, MapPin, Search, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { formatDate, nextEligibleDate, todayISO, type BloodRequest, type Camp } from "@/lib/types";

const actions = [
  { icon: Search, label: "Request Blood", desc: "Find blood donors near you", path: "/request-blood" },
  { icon: Heart, label: "Donate Now", desc: "Register at a donation camp", path: "/camps" },
  { icon: MapPin, label: "Find Camp", desc: "Locate nearby donation camps", path: "/camps" },
];

const statusClass: Record<BloodRequest["status"], string> = {
  pending: "text-yellow-600",
  fulfilled: "text-green-600",
  cancelled: "text-muted-foreground",
};

const DashboardIndividual = () => {
  const { userName, profile, user } = useAuth();
  const qc = useQueryClient();

  const { data: requests = [], isLoading: loadingReq } = useQuery({
    queryKey: ["my-requests", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blood_requests").select("*").eq("requester_id", user!.id)
        .order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data as BloodRequest[];
    },
  });

  const { data: myCamps = [] } = useQuery({
    queryKey: ["my-camps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("camp_registrations").select("camp:camps(*)").eq("donor_id", user!.id);
      if (error) throw error;
      return (data as unknown as { camp: Camp }[])
        .map((r) => r.camp)
        .filter((c) => c && c.camp_date >= todayISO())
        .sort((a, b) => a.camp_date.localeCompare(b.camp_date));
    },
  });

  const setStatus = async (id: string, status: BloodRequest["status"]) => {
    const { error } = await supabase.from("blood_requests").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Request marked ${status}`);
    qc.invalidateQueries({ queryKey: ["my-requests"] });
  };

  const eligible = nextEligibleDate(profile?.last_donation ?? null);
  const canDonate = !eligible || eligible <= new Date();
  const infoCards = [
    { icon: Calendar, label: "Last Donation", value: profile?.last_donation ? formatDate(profile.last_donation) : "Not recorded", color: "text-accent" },
    { icon: Calendar, label: "Next Eligible", value: canDonate ? "Eligible now" : formatDate(eligible), color: "text-primary" },
    { icon: Droplet, label: "Blood Group", value: profile?.blood_group ?? "Not set", color: "text-primary" },
  ];

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-8">Welcome back, {userName}!</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {infoCards.map((c) => (
          <div key={c.label} className="bg-card rounded-xl p-6 shadow-card flex items-center gap-4">
            <div className="bg-primary/10 rounded-lg p-3">
              <c.icon className={`h-6 w-6 ${c.color}`} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{c.label}</p>
              <p className="font-semibold text-card-foreground">{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {actions.map((a) => (
          <Link key={a.label} to={a.path} className="bg-card rounded-xl p-6 shadow-card hover-lift flex flex-col items-center text-center gap-3">
            <div className="bg-primary/10 rounded-full p-4">
              <a.icon className="h-8 w-8 text-primary" />
            </div>
            <h3 className="font-semibold text-card-foreground">{a.label}</h3>
            <p className="text-sm text-muted-foreground">{a.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section>
          <h2 className="text-lg font-semibold text-foreground mb-4">My Blood Requests</h2>
          <div className="bg-card rounded-xl shadow-card divide-y divide-border">
            {loadingReq && <div className="p-6 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
            {!loadingReq && requests.length === 0 && (
              <p className="p-6 text-sm text-muted-foreground">You haven't made any requests yet.</p>
            )}
            {requests.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-card-foreground">
                    {r.patient_name} · <span className="text-primary">{r.blood_group}</span> · {r.units} unit{r.units > 1 ? "s" : ""}
                    {r.is_emergency && <span className="ml-2 text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full">Emergency</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">{r.location} · {formatDate(r.created_at)} · <span className={statusClass[r.status]}>{r.status}</span></p>
                </div>
                {r.status === "pending" && (
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "fulfilled")}>Fulfilled</Button>
                    <Button size="sm" variant="ghost" onClick={() => setStatus(r.id, "cancelled")}>Cancel</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-4">My Upcoming Camps</h2>
          <div className="bg-card rounded-xl shadow-card divide-y divide-border">
            {myCamps.length === 0 && (
              <p className="p-6 text-sm text-muted-foreground">
                Not registered for any camp. <Link to="/camps" className="text-primary hover:underline">Find one</Link>
              </p>
            )}
            {myCamps.map((c) => (
              <div key={c.id} className="p-4">
                <p className="font-medium text-card-foreground">{c.name}</p>
                <p className="text-xs text-muted-foreground">{formatDate(c.camp_date)} · {c.time_slot} · {c.venue}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default DashboardIndividual;
