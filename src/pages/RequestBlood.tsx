import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Phone, MapPin, CheckCircle, Building2, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { BLOOD_GROUPS, type BankResult, type DonorResult } from "@/lib/types";

const RequestBlood = () => {
  const { user, profile } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    patient: "",
    group: "",
    units: "1",
    location: profile?.city ?? "",
    phone: profile?.phone ?? "",
    emergency: false,
  });
  const [banks, setBanks] = useState<BankResult[]>([]);
  const [donors, setDonors] = useState<DonorResult[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.group) return toast.error("Please select a blood group");
    const units = Number(form.units);
    if (!Number.isInteger(units) || units < 1 || units > 20) return toast.error("Units must be between 1 and 20");
    setBusy(true);
    try {
      const { error } = await supabase.from("blood_requests").insert({
        requester_id: user!.id,
        patient_name: form.patient.trim(),
        blood_group: form.group,
        units,
        location: form.location.trim(),
        contact_phone: form.phone.trim() || null,
        is_emergency: form.emergency,
      });
      if (error) throw error;

      const city = form.location.trim();
      const [b, d] = await Promise.all([
        supabase.rpc("search_blood_banks", { p_group: form.group, p_city: city }),
        supabase.rpc("search_donors", { p_group: form.group, p_city: city }),
      ]);
      if (b.error) throw b.error;
      if (d.error) throw d.error;
      setBanks(b.data as BankResult[]);
      setDonors(d.data as DonorResult[]);
      setSubmitted(true);
      toast.success("Request saved — hospitals can now see it");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-8">Request Blood</h1>

      {!submitted ? (
        <div className="max-w-lg mx-auto bg-card rounded-2xl p-8 shadow-card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="patient">Patient Name</Label>
              <Input id="patient" required placeholder="Enter patient name" value={form.patient} onChange={(e) => setForm({ ...form, patient: e.target.value })} />
            </div>
            <div>
              <Label>Blood Group Needed</Label>
              <Select value={form.group} onValueChange={(v) => setForm({ ...form, group: v })}>
                <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                <SelectContent>
                  {BLOOD_GROUPS.map((bg) => (
                    <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="units">Units Required</Label>
                <Input id="units" type="number" min={1} max={20} required value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="phone">Contact Phone</Label>
                <Input id="phone" type="tel" required placeholder="+91 9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <Label htmlFor="location">City / Area</Label>
              <Input id="location" required placeholder="e.g. Mumbai" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="emergency">Emergency</Label>
              <Switch id="emergency" checked={form.emergency} onCheckedChange={(v) => setForm({ ...form, emergency: v })} />
            </div>
            <Button type="submit" variant="hero" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Find Blood
            </Button>
          </form>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-700 flex items-center gap-2">
            <CheckCircle className="h-4 w-4" /> Your request for {form.units} unit(s) of {form.group} has been posted. Showing compatible matches in "{form.location}".
          </div>

          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">Blood Banks with Compatible Stock</h2>
            <div className="space-y-3">
              {banks.length === 0 && <p className="text-sm text-muted-foreground">No blood bank in this area has compatible stock listed.</p>}
              {banks.map((b) => (
                <div key={`${b.hospital_id}-${b.blood_group}`} className="bg-card rounded-xl p-4 shadow-card flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium text-card-foreground">{b.hospital_name}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {[b.address, b.city].filter(Boolean).join(", ") || "—"}
                      </p>
                      <p className="text-xs text-green-600 font-medium">{b.units} unit(s) of {b.blood_group} available</p>
                    </div>
                  </div>
                  {b.phone && (
                    <a href={`tel:${b.phone}`}><Button size="sm" variant="hero"><Phone className="h-4 w-4 mr-1" /> Call</Button></a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4">Available Donors</h2>
            <div className="space-y-3">
              {donors.length === 0 && <p className="text-sm text-muted-foreground">No eligible donors found in this area yet.</p>}
              {donors.map((d) => (
                <div key={d.id} className="bg-card rounded-xl p-4 shadow-card flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-accent" />
                    <div>
                      <p className="font-medium text-card-foreground">
                        {d.full_name} <span className="ml-1 bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-full">{d.blood_group}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">{d.city ?? "—"}</p>
                    </div>
                  </div>
                  {d.phone && (
                    <a href={`tel:${d.phone}`}><Button size="sm" variant="hero"><Phone className="h-4 w-4 mr-1" /> Call</Button></a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button variant="outline" onClick={() => setSubmitted(false)} className="mt-4">New Request</Button>
        </div>
      )}
    </DashboardLayout>
  );
};

export default RequestBlood;
