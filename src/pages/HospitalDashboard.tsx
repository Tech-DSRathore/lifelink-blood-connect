import DashboardLayout from "@/components/DashboardLayout";
import { Building2, Megaphone, Droplet, PackageSearch, ClipboardList, CalendarDays, Phone, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { formatDate, todayISO, type BloodRequest, type InventoryRow } from "@/lib/types";

const actions = [
  { icon: Megaphone, label: "Organize Camp", desc: "Schedule a new blood donation camp", path: "/organize-camp" },
  { icon: Droplet, label: "Request Blood", desc: "Request blood for patients", path: "/request-blood" },
  { icon: PackageSearch, label: "Blood Bank", desc: "Manage blood bank inventory", path: "/blood-bank" },
];

const HospitalDashboard = () => {
  const { userName, user } = useAuth();
  const qc = useQueryClient();

  const { data: inventory = [] } = useQuery({
    queryKey: ["inventory", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("inventory").select("*").eq("hospital_id", user!.id);
      if (error) throw error;
      return data as InventoryRow[];
    },
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["open-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blood_requests").select("*").eq("status", "pending")
        .order("is_emergency", { ascending: false }).order("created_at", { ascending: false }).limit(25);
      if (error) throw error;
      return data as BloodRequest[];
    },
  });

  const { data: campCount = 0 } = useQuery({
    queryKey: ["my-camp-count", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("camps").select("id", { count: "exact", head: true })
        .eq("organizer_id", user!.id).gte("camp_date", todayISO());
      if (error) throw error;
      return count ?? 0;
    },
  });

  const fulfil = async (id: string) => {
    const { error } = await supabase.from("blood_requests").update({ status: "fulfilled" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Request marked fulfilled");
    qc.invalidateQueries({ queryKey: ["open-requests"] });
  };

  const totalUnits = inventory.reduce((s, i) => s + i.units, 0);
  const stats = [
    { icon: Droplet, label: "Blood Units Available", value: totalUnits, color: "text-primary" },
    { icon: ClipboardList, label: "Open Blood Requests", value: requests.length, color: "text-accent" },
    { icon: CalendarDays, label: "Upcoming Camps (yours)", value: campCount, color: "text-primary" },
  ];

  return (
    <DashboardLayout>
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-primary/10 rounded-full p-2">
          <Building2 className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Welcome, {userName}!</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {stats.map((s) => (
          <div key={s.label} className="bg-card rounded-xl p-6 shadow-card flex items-center gap-4">
            <div className="bg-primary/10 rounded-lg p-3">
              <s.icon className={`h-6 w-6 ${s.color}`} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-bold text-card-foreground">{s.value}</p>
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

      <h2 className="text-lg font-semibold text-foreground mb-4">Open Blood Requests</h2>
      <div className="bg-card rounded-xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                {["Patient", "Blood Group", "Units", "Location", "Urgency", "Date", ""].map((h) => (
                  <th key={h} className="text-left text-sm font-medium text-muted-foreground px-6 py-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={7} className="p-6 text-center"><Loader2 className="h-5 w-5 animate-spin text-primary inline" /></td></tr>
              )}
              {!isLoading && requests.length === 0 && (
                <tr><td colSpan={7} className="p-6 text-sm text-muted-foreground text-center">No open requests right now.</td></tr>
              )}
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-6 py-4 text-sm text-card-foreground font-medium">{r.patient_name}</td>
                  <td className="px-6 py-4">
                    <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-full">{r.blood_group}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">{r.units}</td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">{r.location}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${r.is_emergency ? "bg-destructive/10 text-destructive" : "bg-accent/20 text-accent-foreground"}`}>
                      {r.is_emergency ? "Emergency" : "Normal"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">{formatDate(r.created_at)}</td>
                  <td className="px-6 py-4 flex gap-2">
                    {r.contact_phone && (
                      <a href={`tel:${r.contact_phone}`}><Button size="sm" variant="outline"><Phone className="h-4 w-4" /></Button></a>
                    )}
                    <Button size="sm" variant="hero" onClick={() => fulfil(r.id)}>Fulfil</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default HospitalDashboard;
