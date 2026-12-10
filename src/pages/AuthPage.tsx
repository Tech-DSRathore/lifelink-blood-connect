import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Droplet, Loader2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { BLOOD_GROUPS } from "@/lib/types";

type Mode = "login" | "register" | "forgot";

const AuthPage = () => {
  const [mode, setMode] = useState<Mode>("login");
  const [userType, setUserType] = useState<"individual" | "hospital">("individual");
  const [form, setForm] = useState({ name: "", email: "", phone: "", bloodGroup: "", address: "", city: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { session, loading } = useAuth();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  useEffect(() => {
    if (!loading && session) navigate(from, { replace: true });
  }, [loading, session, navigate, from]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice("");
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
        if (error) throw error;
        toast.success("Welcome back!");
      } else if (mode === "register") {
        if (form.password.length < 6) throw new Error("Password must be at least 6 characters");
        if (userType === "individual" && !form.bloodGroup) throw new Error("Please select your blood group");
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              user_type: userType,
              full_name: form.name.trim(),
              phone: form.phone.trim(),
              blood_group: userType === "individual" ? form.bloodGroup : "",
              address: form.address.trim(),
              city: form.city.trim(),
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice("Account created! Please check your email and click the confirmation link, then log in.");
          setMode("login");
        } else {
          toast.success("Account created!");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice("If that email is registered, a password reset link has been sent.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const tabClass = (active: boolean) =>
    `flex-1 py-2 text-sm font-medium rounded-md transition-colors ${active ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`;

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      {/* Left illustration */}
      <div className="hidden md:flex gradient-cta flex-col items-center justify-center p-12 text-primary-foreground">
        <Droplet className="h-20 w-20 mb-6 fill-primary-foreground/30" />
        <h2 className="text-3xl font-bold mb-4 text-center">Donate Blood, Save Life</h2>
        <p className="text-center text-primary-foreground/80 max-w-sm">
          Every drop counts. Join thousands of heroes saving lives every day.
        </p>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md glass rounded-2xl p-8 shadow-soft">
          <Link to="/" className="flex items-center gap-2 mb-8">
            <Droplet className="h-6 w-6 text-primary fill-primary" />
            <span className="text-lg font-bold text-foreground">LifeLink</span>
          </Link>

          {mode !== "forgot" && (
            <div className="flex gap-2 mb-6 bg-muted rounded-lg p-1">
              <button type="button" onClick={() => setMode("login")} className={tabClass(mode === "login")}>Login</button>
              <button type="button" onClick={() => setMode("register")} className={tabClass(mode === "register")}>Register</button>
            </div>
          )}

          {mode === "register" && (
            <div className="flex gap-2 mb-6 bg-muted rounded-lg p-1">
              <button type="button" onClick={() => setUserType("individual")} className={tabClass(userType === "individual")}>Individual</button>
              <button type="button" onClick={() => setUserType("hospital")} className={tabClass(userType === "hospital")}>Hospital / Blood Bank</button>
            </div>
          )}

          {mode === "forgot" && (
            <h2 className="text-lg font-semibold text-foreground mb-4">Reset your password</h2>
          )}

          {notice && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">{notice}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <Label htmlFor="name">{userType === "hospital" ? "Hospital Name" : "Full Name"}</Label>
                <Input id="name" required placeholder={userType === "hospital" ? "Enter hospital name" : "Enter your name"} value={form.name} onChange={set("name")} />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} />
            </div>
            {mode === "register" && (
              <>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" required pattern="[0-9+\s-]{10,15}" placeholder="+91 9876543210" value={form.phone} onChange={set("phone")} />
                </div>
                {userType === "individual" && (
                  <div>
                    <Label>Blood Group</Label>
                    <Select value={form.bloodGroup} onValueChange={(v) => setForm((f) => ({ ...f, bloodGroup: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                      <SelectContent>
                        {BLOOD_GROUPS.map((bg) => (
                          <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="address">Address / Area</Label>
                    <Input id="address" placeholder="e.g. Borivali West" value={form.address} onChange={set("address")} />
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input id="city" required placeholder="e.g. Mumbai" value={form.city} onChange={set("city")} />
                  </div>
                </div>
              </>
            )}
            {mode !== "forgot" && (
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="••••••••" value={form.password} onChange={set("password")} />
              </div>
            )}
            <Button type="submit" variant="hero" className="w-full" size="lg" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === "login" ? "Login" : mode === "register" ? "Create Account" : "Send Reset Link"}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            {mode === "login" && (
              <button type="button" className="text-primary hover:underline" onClick={() => { setMode("forgot"); setNotice(""); }}>
                Forgot password?
              </button>
            )}
            {mode === "forgot" && (
              <button type="button" className="text-primary hover:underline" onClick={() => { setMode("login"); setNotice(""); }}>
                Back to login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
