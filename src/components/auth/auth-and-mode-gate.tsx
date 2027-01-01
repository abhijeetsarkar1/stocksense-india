import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Clock, Lock, LogOut, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";

export function LoginScreen() {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const oauthError =
      params.get("error_description") ||
      hashParams.get("error_description") ||
      params.get("error") ||
      hashParams.get("error");

    if (oauthError) {
      setError(`Authentication failed: ${decodeURIComponent(oauthError.replace(/\+/g, " "))}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleGoogleLogin = async () => {
    setError(null);
    setNotice(null);
    const err = await signInWithGoogle();
    if (err) setError(err);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    if (isSignUp) {
      const err = await signUp(email.trim(), password, fullName.trim() || "Investor");
      setSubmitting(false);
      if (err) {
        setError(err);
      } else {
        setNotice(
          "Account created! If email confirmation is enabled in Supabase, check your inbox—otherwise sign in right below.",
        );
        setIsSignUp(false);
      }
      return;
    }

    const err = await signIn(email.trim(), password);
    setSubmitting(false);
    if (err) setError(err);
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12 text-foreground">
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <TrendingUp className="size-6" aria-hidden="true" />
          </div>
          <h1 translate="no" className="font-display text-3xl font-bold tracking-tight text-foreground">
            StockSense
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Indian Equities Intelligence · Long-Term Compounding &amp; Tactical Allocation
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-7">
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or continue with email</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="mb-6 flex rounded-full border border-border bg-muted p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setError(null);
              }}
              className={`flex-1 rounded-full py-2 transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${
                !isSignUp ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setError(null);
              }}
              className={`flex-1 rounded-full py-2 transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${
                isSignUp ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp ? (
              <div>
                <label htmlFor="auth-fullname" className="mb-1.5 block text-xs font-medium text-foreground">
                  Full Name
                </label>
                <Input
                  id="auth-fullname"
                  name="name"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name…"
                  className="h-11 border-border bg-background text-foreground placeholder:text-muted-foreground"
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-foreground">
                Email Address
              </label>
              <Input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 border-border bg-background text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-foreground">
                Password
              </label>
              <Input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters…"
                className="h-11 border-border bg-background text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {error ? (
              <p
                role="alert"
                aria-live="polite"
                className="rounded-lg border border-negative/30 bg-negative-soft px-3 py-2 text-xs text-negative"
              >
                {error}
              </p>
            ) : null}

            {notice ? (
              <p
                aria-live="polite"
                className="rounded-lg border border-positive/30 bg-positive-soft px-3 py-2 text-xs text-positive"
              >
                {notice}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Lock className="mr-2 size-4" aria-hidden="true" />
              {submitting ? "Please wait…" : isSignUp ? "Create Account" : "Continue to Workspace"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Your personal watchlist and 10-stock research cache sync privately to your account.
        </p>
      </div>
    </div>
  );
}

export function ModePickerScreen() {
  const { user, setMode, signOut } = useAuth();
  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) || user?.email?.split("@")[0] || "Investor";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="absolute right-6 top-6 flex items-center gap-3">
        <span className="hidden text-xs text-muted-foreground sm:inline">{user?.email}</span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          <LogOut className="size-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>

      <div className="w-full max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Welcome back, {displayName}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          How are you allocating capital today?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
          Choose your research desk. Switch between long-term fundamental compounding and short-term price action anytime.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("investing")}
            className="group relative flex flex-col items-center rounded-3xl border border-border bg-card p-8 text-center transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-positive/60 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-positive-soft px-2.5 py-0.5 text-[11px] font-semibold text-positive">
              <Sparkles className="size-3" aria-hidden="true" />
              Active
            </span>

            <img
              src="/images/investing-mode.svg"
              alt="Investing Mode illustration"
              width={144}
              height={144}
              className="size-36 rounded-3xl transition-transform duration-200 group-hover:scale-105"
            />

            <h2 className="mt-6 font-display text-2xl font-bold text-foreground group-hover:text-positive">
              Investing Mode
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Long-term wealth creation. Analyze ROE, ROCE, debt safety, peer valuations, and persona-graded fundamentals.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-positive">
              Enter Investing Desk
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode("trading")}
            className="group relative flex flex-col items-center rounded-3xl border border-border bg-card/80 p-8 text-center transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-warning-border focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning">
              <Clock className="size-3" aria-hidden="true" />
              Coming Soon
            </span>

            <img
              src="/images/trading-mode.svg"
              alt="Trading Mode illustration"
              width={144}
              height={144}
              className="size-36 rounded-3xl opacity-90 transition-transform duration-200 group-hover:scale-105 group-hover:opacity-100"
            />

            <h2 className="mt-6 font-display text-2xl font-bold text-foreground group-hover:text-warning">
              Trading Mode
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Short-term swing &amp; technical setups. Candlestick patterns, RSI/MACD momentum, and position-sizing tools.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-warning">
              Preview Status
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function TradingComingSoonScreen() {
  const { setMode, signOut } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-center text-foreground">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-8">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warning-soft text-warning">
          <Wrench className="size-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-foreground sm:text-3xl">
          Trading Mode is Under Development
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Our developers are actively building the technical chart terminal, candlestick pattern scanner, and short-term risk calculator. It will roll out here soon.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            onClick={() => setMode("investing")}
            className="rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Switch to Investing Mode
          </Button>
          <Button
            variant="outline"
            onClick={() => setMode(null)}
            className="rounded-xl border-border bg-transparent text-foreground hover:bg-accent"
          >
            Back to Mode Selector
          </Button>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
        >
          Sign out of account
        </button>
      </div>
    </div>
  );
}
