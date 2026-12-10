import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Droplet, Plus, Minus, Loader2 } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { BLOOD_GROUPS, formatDate, type InventoryRow } from "@/lib/types";

interface Distribution { id: string; patient_name: string; blood_group: string; units: number; created_at: string }

const getStatusColor = (units: number) => (units <= 5 ? "text-destructive" : units <= 15 ? "text-yellow-600" : "text-green-600");
const getStatusLabel = (units: number) => (units <= 5 ? "Critical" : units <= 15 ? "Low" : "Adequate");

const BloodBank = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [dist, setDist] = useState({ patient: "", group: "", units: "1" });
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const { data: inventory = [], isLoading } = useQuery({
    queryKey: ["inventory", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("inventory").select("*").eq("hospital_id", user!.id);
      if (error) throw error;
      const rows = data as InventoryRow[];
      return BLOOD_GROUPS.map((g) => rows.find((r) => r.blood_group === g) ?? { hospital_id: user!.id, blood_group: g, units: 0 });
    },
  });

  const { data: history = [] } = useQuery({
    queryKey: ["distributions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("distributions").select("*").eq("hospital_id", user!.id)
        .order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return data as Distribution[];
    },
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["inventory"] });
    qc.invalidateQueries({ queryKey: ["distributions"] });
  };

  const updateUnits = async (group: string, current: number, delta: number) => {
    const next = Math.max(0, current + delta);
    if (next === current) return;
    setPending(group);
    const { error } = await supabase.from("inventory")
      .update({ units: next, updated_at: new Date().toISOString() })
      .eq("hospital_id", user!.id).eq("blood_group", group);
    setPending(null);
    if (error) return toast.error(error.message);
    refresh();
  };

  const distribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dist.group) return toast.error("Select a blood group");
    setBusy(true);
    const { data, error } = await supabase.rpc("distribute_blood", {
      p_patient: dist.patient.trim(), p_group: dist.group, p_units: Number(dist.units),
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Issued ${dist.units} unit(s) of ${dist.group}. ${data} left in stock.`);
    setDist({ patient: "", group: "", units: "1" });
    refresh();
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-2">Blood Bank Inventory</h1>
      <p className="text-muted-foreground mb-8">Stock you list here is shown to people searching for blood.</p>

      {isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {inventory.map((item) => (
            <div key={item.blood_group} className="bg-card rounded-xl p-6 shadow-card text-center">
              <div className="bg-primary/10 rounded-full w-14 h-14 flex items-center justify-center mx-auto mb-3">
                <Droplet className="h-6 w-6 text-primary fill-primary/30" />
              </div>
              <h3 className="text-2xl font-bold text-card-foreground">{item.blood_group}</h3>
              <p className="text-3xl font-bold text-card-foreground mt-1">{item.units}</p>
              <p className="text-xs text-muted-foreground mb-1">units available</p>
              <p className={`text-xs font-semibold mb-4 ${getStatusColor(item.units)}`}>{getStatusLabel(item.units)}</p>
              <div className="flex items-center justify-center gap-2">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={pending === item.blood_group}
                  onClick={() => updateUnits(item.blood_group, item.units, -1)} aria-label={`Remove ${item.blood_group}`}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={pending === item.blood_group}
                  onClick={() => updateUnits(item.blood_group, item.units, 1)} aria-label={`Add ${item.blood_group}`}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Distribute Blood</h2>
          <form onSubmit={distribute} className="bg-card rounded-xl p-6 shadow-card space-y-4">
            <div>
              <Label htmlFor="patient">Recipient / Patient Name</Label>
              <Input id="patient" required placeholder="Enter patient name" className="mt-1" value={dist.patient} onChange={(e) => setDist({ ...dist, patient: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Blood Group</Label>
                <Select value={dist.group} onValueChange={(v) => setDist({ ...dist, group: v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="units">Units</Label>
                <Input id="units" type="number" min={1} required className="mt-1" value={dist.units} onChange={(e) => setDist({ ...dist, units: e.target.value })} />
              </div>
            </div>
            <Button type="submit" variant="hero" className="w-full" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Distribute
            </Button>
          </form>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Distributions</h2>
          <div className="bg-card rounded-xl shadow-card divide-y divide-border">
            {history.length === 0 && <p className="p-6 text-sm text-muted-foreground">No blood issued yet.</p>}
            {history.map((h) => (
              <div key={h.id} className="p-4 flex justify-between text-sm">
                <span className="text-card-foreground font-medium">{h.patient_name}</span>
                <span className="text-muted-foreground">{h.units} × {h.blood_group} · {formatDate(h.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default BloodBank;
