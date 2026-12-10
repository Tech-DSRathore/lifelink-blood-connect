import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Droplet, MapPin, Calendar, User, Edit, Phone, Building2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { BLOOD_GROUPS, formatDate, nextEligibleDate, todayISO } from "@/lib/types";

const DonorProfile = () => {
  const { profile, user, refreshProfile } = useAuth();
  const isHospital = profile?.user_type === "hospital";
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone: "", blood_group: "", address: "", city: "", age: "", last_donation: "" });

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      blood_group: profile.blood_group ?? "",
      address: profile.address ?? "",
      city: profile.city ?? "",
      age: profile.age?.toString() ?? "",
      last_donation: profile.last_donation ?? "",
    });
  }, [profile]);

  if (!profile) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      blood_group: isHospital ? null : form.blood_group || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      age: isHospital || !form.age ? null : Number(form.age),
      last_donation: isHospital || !form.last_donation ? null : form.last_donation,
    }).eq("id", profile.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    await refreshProfile();
    setEditing(false);
    toast.success("Profile updated");
  };

  const toggleAvailability = async (value: boolean) => {
    const { error } = await supabase.from("profiles").update({ is_available: value }).eq("id", profile.id);
    if (error) return toast.error(error.message);
    await refreshProfile();
    toast.success(value ? "You are now visible to people needing blood" : "You are hidden from donor search");
  };

  const eligible = nextEligibleDate(profile.last_donation);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <DashboardLayout>
      <h1 className="text-2xl font-bold text-foreground mb-8">{isHospital ? "Hospital Profile" : "Donor Profile"}</h1>

      <div className="max-w-2xl mx-auto">
        <div className="bg-card rounded-2xl shadow-card overflow-hidden">
          <div className="gradient-cta p-8 flex flex-col items-center text-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-4">
              {isHospital ? <Building2 className="h-12 w-12 text-primary-foreground" /> : <User className="h-12 w-12 text-primary-foreground" />}
            </div>
            <h2 className="text-xl font-bold text-primary-foreground">{profile.full_name || "Unnamed"}</h2>
            <p className="text-primary-foreground/80 text-sm">{user?.email}</p>
            {!isHospital && (
              <div className="flex items-center gap-2 mt-2">
                <Droplet className="h-4 w-4 text-primary-foreground fill-primary-foreground/50" />
                <span className="text-primary-foreground/90 font-medium">{profile.blood_group ?? "Blood group not set"}</span>
              </div>
            )}
          </div>

          {!editing ? (
            <div className="p-8 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem icon={Phone} label="Phone" value={profile.phone ?? "—"} />
                <InfoItem icon={MapPin} label="Address" value={[profile.address, profile.city].filter(Boolean).join(", ") || "—"} />
                {!isHospital && (
                  <>
                    <InfoItem icon={User} label="Age" value={profile.age ? `${profile.age} years` : "—"} />
                    <InfoItem icon={Calendar} label="Last Donation" value={profile.last_donation ? formatDate(profile.last_donation) : "Not recorded"} />
                    <InfoItem icon={Calendar} label="Next Eligible" value={!eligible || eligible <= new Date() ? "Eligible now" : formatDate(eligible)} />
                  </>
                )}
              </div>

              {!isHospital && (
                <div className="flex items-center justify-between bg-muted rounded-lg p-4">
                  <div>
                    <p className="font-medium text-foreground text-sm">Available to donate</p>
                    <p className="text-xs text-muted-foreground">When on, people searching for your blood group can see your name, city and phone.</p>
                  </div>
                  <Switch checked={profile.is_available} onCheckedChange={toggleAvailability} />
                </div>
              )}

              <div className="pt-4 border-t border-border">
                <Button variant="hero" size="sm" onClick={() => setEditing(true)}><Edit className="h-4 w-4 mr-1" /> Edit Profile</Button>
              </div>
            </div>
          ) : (
            <form onSubmit={save} className="p-8 space-y-4">
              <div>
                <Label htmlFor="full_name">{isHospital ? "Hospital Name" : "Full Name"}</Label>
                <Input id="full_name" required value={form.full_name} onChange={set("full_name")} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" type="tel" value={form.phone} onChange={set("phone")} />
                </div>
                {!isHospital && (
                  <div>
                    <Label>Blood Group</Label>
                    <Select value={form.blood_group} onValueChange={(v) => setForm({ ...form, blood_group: v })}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{BLOOD_GROUPS.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                <div>
                  <Label htmlFor="address">Address / Area</Label>
                  <Input id="address" value={form.address} onChange={set("address")} />
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={form.city} onChange={set("city")} />
                </div>
                {!isHospital && (
                  <>
                    <div>
                      <Label htmlFor="age">Age</Label>
                      <Input id="age" type="number" min={18} max={65} value={form.age} onChange={set("age")} />
                    </div>
                    <div>
                      <Label htmlFor="last_donation">Last Donation Date</Label>
                      <Input id="last_donation" type="date" max={todayISO()} value={form.last_donation} onChange={set("last_donation")} />
                    </div>
                  </>
                )}
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="submit" variant="hero" disabled={busy}>{busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save</Button>
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

const InfoItem = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) => (
  <div className="flex items-center gap-3">
    <div className="bg-primary/10 rounded-lg p-2">
      <Icon className="h-5 w-5 text-primary" />
    </div>
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-medium text-card-foreground">{value}</p>
    </div>
  </div>
);

export default DonorProfile;
