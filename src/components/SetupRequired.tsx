import { Droplet } from "lucide-react";

/** Shown instead of the app when the Supabase environment variables are missing. */
const SetupRequired = () => (
  <div className="min-h-screen flex items-center justify-center bg-background p-6">
    <div className="max-w-lg bg-card rounded-2xl p-8 shadow-card">
      <div className="flex items-center gap-2 mb-4">
        <Droplet className="h-6 w-6 text-primary fill-primary" />
        <h1 className="text-xl font-bold text-foreground">LifeLink — setup needed</h1>
      </div>
      <p className="text-muted-foreground mb-4">
        The database is not connected yet. Add these two variables and restart the app:
      </p>
      <pre className="bg-muted rounded-lg p-4 text-sm overflow-x-auto mb-4">
{`VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`}
      </pre>
      <p className="text-sm text-muted-foreground">
        Locally put them in a <code>.env</code> file (see <code>.env.example</code>). On Vercel or Netlify add them under
        Environment Variables. Full steps are in the README.
      </p>
    </div>
  </div>
);

export default SetupRequired;
