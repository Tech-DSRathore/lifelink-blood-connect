import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Droplet, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const navLinks = [
  { label: "Home", path: "/" },
  { label: "Donate", path: "/dashboard" },
  { label: "Request Blood", path: "/request-blood" },
  { label: "Find Camps", path: "/camps" },
];

const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { session } = useAuth();
  const ctaPath = session ? "/dashboard" : "/auth";
  const ctaLabel = session ? "My Dashboard" : "Login / Register";

  return (
    <nav className="sticky top-0 z-50 glass shadow-soft">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2">
          <Droplet className="h-7 w-7 text-primary fill-primary" />
          <span className="text-xl font-bold text-foreground">LifeLink</span>
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                location.pathname === link.path
                  ? "text-primary border-b-2 border-primary pb-0.5"
                  : "text-muted-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden md:block">
          <Link to={ctaPath}>
            <Button variant="hero" size="sm">{ctaLabel}</Button>
          </Link>
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden text-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden glass border-t border-border px-4 pb-4 animate-fade-in">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-muted-foreground hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
          <Link to={ctaPath} onClick={() => setMobileOpen(false)}>
            <Button variant="hero" size="sm" className="mt-2 w-full">{ctaLabel}</Button>
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
