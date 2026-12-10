import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CalendarPlus, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { formatDate, todayISO, type Camp } from "@/lib/types";

const empty = { name: "", date: "", time: "", venue: "", city: "", capacity: "", description: "" };

const OrganizeCamp = () => {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({ ...empty, city: profile?.city ?? "" });
  const [busy, setBusy] = useState(false);

  const { data: myCamps = [] } = useQuery({
    queryKey: ["organized-camps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [camps, regs] = await Promise.all([
        supabase.from("camps").select("*").eq("organizer_id", user!.id).order("camp_date", { ascending: false }),
        supabase.rpc("camp_registration_counts"),
      ]);
      if (camps.error) throw camps.error;
      if (regs.error) throw regs.error;
      const counts = new Map((regs.data as { camp_id: string; registered: number }[]).map((r) => [r.camp_id, Number(r.registered)]));
      return (camps.data as Camp[]).map((c) => ({ ...c, registered: counts.get(c.id) ?? 0 }));
    },
  });

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.date < todayISO()) return toast.error("Camp date cannot be in the past");
    setBusy(true);
    const { error } = await supabase.from("camps").insert({
      organizer_id: user!.id,
      name: form.name.trim(),
      camp_date: form.date,
      time_slot: form.time.trim(),
      venue: form.venue.trim(),
      city: form.city.trim() || null,
      capacity: Number(form.capacity),
      description: form.description.trim() || null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Camp scheduled — donors can now register!");
    setForm({ ...empty, city: form.city });
    qc.invalidateQueries({ queryKey: ["organized-camps"] });
    qc.invalidateQueries({ queryKey: ["camps"] });
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this camp? Registered donors will lose their registration.")) return;
    const { error } = await supabase.from("camps").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Camp deleted");
    qc.invalidateQueries({ queryKey: ["organized-camps"] });
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-8">Organize Blood Camp</h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-card rounded-xl p-8 shadow-card">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-primary/10 rounded-full p-3">
              <CalendarPlus className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-card-foreground">Schedule a New Camp</h2>
              <p className="text-sm text-muted-foreground">Fill in the details to organize a blood donation camp</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="campName">Camp Name</Label>
              <Input id="campName" placeholder="e.g. City Blood Drive 2027" required value={form.name} onChange={set("name")} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" min={todayISO()} required value={form.date} onChange={set("date")} />
              </div>
              <div>
                <Label htmlFor="time">Time</Label>
                <Input id="time" placeholder="e.g. 9:00 AM - 5:00 PM" required value={form.time} onChange={set("time")} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="venue">Venue Address</Label>
                <Input id="venue" placeholder="Full address of the venue" required value={form.venue} onChange={set("venue")} />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" placeholder="e.g. Mumbai" required value={form.city} onChange={set("city")} />
              </div>
            </div>
            <div>
              <Label htmlFor="capacity">Expected Capacity (donors)</Label>
              <Input id="capacity" type="number" min={1} placeholder="e.g. 100" required value={form.capacity} onChange={set("capacity")} />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="Any additional details about the camp..." rows={3} value={form.description} onChange={set("description")} />
            </div>
            <Button type="submit" variant="hero" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Schedule Camp
            </Button>
          </form>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Your Camps</h2>
          <div className="bg-card rounded-xl shadow-card divide-y divide-border">
            {myCamps.length === 0 && <p className="p-6 text-sm text-muted-foreground">You haven't scheduled any camps yet.</p>}
            {myCamps.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-card-foreground">{c.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(c.camp_date)} · {c.time_slot} · {c.venue}
                    {c.camp_date < todayISO() && " · (past)"}
                  </p>
                  <p className="text-xs text-primary font-medium">{c.registered} / {c.capacity} donors registered</p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => remove(c.id)} aria-label="Delete camp">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default OrganizeCamp;
