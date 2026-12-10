import { Droplet, Facebook, Twitter, Instagram } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="bg-sidebar text-sidebar-foreground">
    <div className="container mx-auto px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Droplet className="h-6 w-6 text-primary fill-primary" />
            <span className="text-lg font-bold">LifeLink</span>
          </div>
          <p className="text-sm text-sidebar-foreground/70 max-w-xs">
            Connecting donors, hospitals, and patients in real-time for emergency blood needs. Saving lives together.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Quick Links</h4>
          <div className="flex flex-col gap-2 text-sm text-sidebar-foreground/70">
            <Link to="/" className="hover:text-primary transition-colors">About</Link>
            <Link to="/" className="hover:text-primary transition-colors">Contact</Link>
            <Link to="/" className="hover:text-primary transition-colors">Privacy Policy</Link>
          </div>
        </div>
        <div>
          <h4 className="font-semibold mb-4">Connect</h4>
          <div className="flex gap-4">
            <a href="#" className="text-sidebar-foreground/70 hover:text-primary transition-colors"><Facebook className="h-5 w-5" /></a>
            <a href="#" className="text-sidebar-foreground/70 hover:text-primary transition-colors"><Twitter className="h-5 w-5" /></a>
            <a href="#" className="text-sidebar-foreground/70 hover:text-primary transition-colors"><Instagram className="h-5 w-5" /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-sidebar-border mt-8 pt-6 text-center text-sm text-sidebar-foreground/50">
        © 2025 LifeLink. Saving Lives Together.
      </div>
    </div>
  </footer>
);

export default Footer;
