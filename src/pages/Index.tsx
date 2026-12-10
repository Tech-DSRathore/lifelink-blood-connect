import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Search, Ambulance, MapPin, UserPlus, Smartphone, Users, Droplet, Heart, Building2, ClipboardCheck, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import heroImg from "@/assets/hero-illustration.jpg";

const featureCards = [
  { icon: Search, title: "Find Blood Nearby", desc: "Search for blood available near you" },
  { icon: Ambulance, title: "Emergency Request", desc: "Get blood urgently in emergencies" },
  { icon: MapPin, title: "Locate Blood Camps", desc: "Find nearby donation camps" },
];

const steps = [
  { icon: UserPlus, label: "Register / Login", num: 1 },
  { icon: Smartphone, label: "Search / Request", num: 2 },
  { icon: Users, label: "Get Matched", num: 3 },
  { icon: Droplet, label: "Donate / Receive", num: 4 },
];

const features = [
  { icon: Users, label: "Smart Donor Matching" },
  { icon: ClipboardCheck, label: "Real-Time Availability" },
  { icon: Truck, label: "Home Blood Collection" },
  { icon: ClipboardCheck, label: "Donation Tracking" },
];

const stats = [
  { icon: Heart, value: "10,000+", label: "Lives Saved" },
  { icon: Users, value: "5,000+", label: "Donors" },
  { icon: Building2, value: "200+", label: "Hospitals Connected" },
];

const Index = () => (
  <div className="min-h-screen flex flex-col">
    <Navbar />

    {/* Hero */}
    <section className="gradient-hero py-16 md:py-24">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
        <div className="animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight text-foreground">
            Save Lives with <span className="text-primary">Every Drop</span>
          </h1>
          <p className="mt-4 text-muted-foreground max-w-md text-lg">
            Connect donors, hospitals, and patients in real-time for emergency blood needs.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/request-blood">
              <Button variant="hero" size="lg">Request Blood</Button>
            </Link>
            <Link to="/auth">
              <Button variant="hero-outline" size="lg">Become a Donor</Button>
            </Link>
          </div>
        </div>
        <div className="flex justify-center animate-fade-in" style={{ animationDelay: "0.2s" }}>
          <img src={heroImg} alt="Blood donation illustration" className="w-full max-w-md rounded-2xl shadow-soft" width={800} height={640} />
        </div>
      </div>
    </section>

    {/* Feature Cards */}
    <section className="py-16">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
        {featureCards.map((f) => (
          <div key={f.title} className="bg-card rounded-xl p-6 shadow-card hover-lift flex items-start gap-4">
            <div className="bg-primary/10 rounded-lg p-3">
              <f.icon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-card-foreground">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>

    {/* How It Works */}
    <section className="py-16 bg-card">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-12">How It Works</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col items-center gap-3">
              <div className="bg-primary/10 rounded-full p-5">
                <s.icon className="h-8 w-8 text-primary" />
              </div>
              <span className="bg-primary text-primary-foreground text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">{s.num}</span>
              <span className="font-medium text-sm text-foreground">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Features */}
    <section className="py-16">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-12">Our Features</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {features.map((f) => (
            <div key={f.label} className="bg-card rounded-xl p-6 shadow-card hover-lift flex flex-col items-center gap-4">
              <div className="bg-primary/10 rounded-lg p-4">
                <f.icon className="h-8 w-8 text-primary" />
              </div>
              <span className="font-medium text-sm text-card-foreground">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Impact Stats */}
    <section className="py-16 bg-card">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-12">Our Impact</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="bg-background rounded-xl p-8 shadow-card hover-lift flex flex-col items-center gap-3">
              <div className="bg-primary/10 rounded-full p-3">
                <s.icon className="h-7 w-7 text-primary" />
              </div>
              <span className="text-3xl font-extrabold text-primary">{s.value}</span>
              <span className="text-muted-foreground font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="gradient-cta py-16 text-center">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6">
          Be a Hero Today. Donate Blood.
        </h2>
        <Link to="/auth">
          <Button variant="hero-outline" size="lg" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary">
            Join Now
          </Button>
        </Link>
      </div>
    </section>

    <Footer />
  </div>
);

export default Index;
