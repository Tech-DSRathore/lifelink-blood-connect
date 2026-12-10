import { ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Droplet, LayoutDashboard, Search, MapPin, User, LogOut, Megaphone, PackageSearch, Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const individualLinks = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: Search, label: "Request / Find Blood", path: "/request-blood" },
  { icon: MapPin, label: "Nearby Camps", path: "/camps" },
  { icon: User, label: "Profile", path: "/profile" },
];

const hospitalLinks = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: PackageSearch, label: "Blood Bank", path: "/blood-bank" },
  { icon: Search, label: "Request Blood", path: "/request-blood" },
  { icon: Megaphone, label: "Organize Camp", path: "/organize-camp" },
  { icon: MapPin, label: "Nearby Camps", path: "/camps" },
  { icon: User, label: "Profile", path: "/profile" },
];

const DashboardLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { userType, userName, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const links = userType === "hospital" ? hospitalLinks : individualLinks;

  const handleLogout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  const nav = (
    <>
      <nav className="flex flex-col gap-1 flex-1">
        {links.map((l) => (
          <Link
            key={l.path}
            to={l.path}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
              location.pathname === l.path
                ? "bg-sidebar-accent text-sidebar-primary"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            }`}
          >
            <l.icon className="h-5 w-5" />
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="px-4 py-2 text-xs text-sidebar-foreground/50 truncate">Signed in as {userName}</div>
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors"
      >
        <LogOut className="h-5 w-5" />
        Logout
      </button>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar text-sidebar-foreground p-6">
        <Link to="/" className="flex items-center gap-2 mb-10">
          <Droplet className="h-6 w-6 text-primary fill-primary" />
          <span className="text-lg font-bold">LifeLink</span>
        </Link>
        {nav}
      </aside>

      <div className="flex-1 flex flex-col">
        {/* Top bar (mobile) */}
        <header className="md:hidden flex items-center justify-between bg-sidebar text-sidebar-foreground px-4 h-14">
          <Link to="/" className="flex items-center gap-2">
            <Droplet className="h-5 w-5 text-primary fill-primary" />
            <span className="font-bold">LifeLink</span>
          </Link>
          <button onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </header>
        {open && <div className="md:hidden flex flex-col bg-sidebar text-sidebar-foreground p-4">{nav}</div>}

        <main className="flex-1 p-6 md:p-10 bg-background overflow-auto">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
