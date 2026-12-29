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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 px-4 py-12 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <TrendingUp className="size-6 text-white" aria-hidden />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">StockSense</h1>
          <p className="mt-2 text-sm text-slate-400">
            Indian Equities Intelligence · Long-Term Compounding &amp; Tactical Allocation
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-7 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white px-4 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-100"
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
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

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
            <span className="h-px flex-1 bg-white/10" />
            <span>or continue with email</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="mb-6 flex rounded-full bg-slate-950/90 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setError(null);
              }}
              className={`flex-1 rounded-full py-2 transition-all ${
                !isSignUp ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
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
              className={`flex-1 rounded-full py-2 transition-all ${
                isSignUp ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <Input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="h-11 border-white/10 bg-slate-950/80 text-white placeholder:text-slate-500"
                />
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Email Address</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 border-white/10 bg-slate-950/80 text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="h-11 border-white/10 bg-slate-950/80 text-white placeholder:text-slate-500"
              />
            </div>

            {error ? (
              <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            ) : null}

            {notice ? (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {notice}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-500"
            >
              <Lock className="mr-2 size-4" aria-hidden />
              {submitting ? "Please wait..." : isSignUp ? "Create Account" : "Continue to Workspace"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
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
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-slate-50">
      <div className="absolute right-6 top-6 flex items-center gap-3">
        <span className="hidden text-xs text-slate-400 sm:inline">{user?.email}</span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
        >
          <LogOut className="size-3.5" aria-hidden />
          Sign out
        </button>
      </div>

      <div className="w-full max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
          Welcome back, {displayName}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
          How are you allocating capital today?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
          Choose your research desk. Switch between long-term fundamental compounding and short-term price action anytime.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("investing")}
            className="group relative flex flex-col items-center rounded-3xl border border-white/10 bg-slate-900/75 p-8 text-center transition-all duration-200 hover:-translate-y-1.5 hover:border-emerald-400/60 hover:bg-slate-900 hover:shadow-2xl hover:shadow-emerald-500/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <Sparkles className="size-3" aria-hidden />
              Active
            </span>

            <img
              src="/images/investing-mode.svg"
              alt="Investing Mode"
              className="size-36 rounded-3xl shadow-lg transition-transform duration-200 group-hover:scale-105"
            />

            <h2 className="mt-6 font-display text-2xl font-bold text-white group-hover:text-emerald-300">
              Investing Mode
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Long-term wealth creation. Analyze ROE, ROCE, debt safety, peer valuations, and persona-graded fundamentals.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
              Enter Investing Desk
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode("trading")}
            className="group relative flex flex-col items-center rounded-3xl border border-white/10 bg-slate-900/50 p-8 text-center transition-all duration-200 hover:-translate-y-1.5 hover:border-amber-400/50 hover:bg-slate-900/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <Clock className="size-3" aria-hidden />
              Coming Soon
            </span>

            <img
              src="/images/trading-mode.svg"
              alt="Trading Mode"
              className="size-36 rounded-3xl opacity-90 shadow-lg transition-transform duration-200 group-hover:scale-105 group-hover:opacity-100"
            />

            <h2 className="mt-6 font-display text-2xl font-bold text-white group-hover:text-amber-300">
              Trading Mode
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Short-term swing &amp; technical setups. Candlestick patterns, RSI/MACD momentum, and position-sizing tools.
            </p>
            <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400">
              Preview Status
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-center text-slate-50">
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/85 p-8 shadow-2xl">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
          <Wrench className="size-7" aria-hidden />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-white sm:text-3xl">
          Trading Mode is Under Development
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Our developers are actively building the technical chart terminal, candlestick pattern scanner, and short-term risk calculator. It will roll out here soon.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            onClick={() => setMode("investing")}
            className="rounded-xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-500"
          >
            Switch to Investing Mode
          </Button>
          <Button
            variant="outline"
            onClick={() => setMode(null)}
            className="rounded-xl border-white/15 bg-transparent text-slate-300 hover:bg-white/5 hover:text-white"
          >
            Back to Mode Selector
          </Button>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 text-xs text-slate-500 hover:text-slate-300"
        >
          Sign out of account
        </button>
      </div>
    </div>
  );
}