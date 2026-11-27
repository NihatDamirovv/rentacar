"use client";
import { apiFetch } from "@/lib/api-client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";

/* ============================================================
   AUTH FORMS — login / register in the site's institutional
   aesthetic (obsidian, hairline steel borders, zero radius).
   Register success reveals the freshly assigned promo code and
   pushes into the profile (where the wheel waits).
   ============================================================ */

function Field({
  label,
  hint,
  ...props
}: {
  label: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label-mono">{label}</span>
      <input
        {...props}
        className="mt-2 h-12 w-full border border-steel bg-obsidian px-4 font-mono text-sm tracking-[0.06em] text-paper outline-none transition-colors duration-200 focus-visible:border-fog"
        style={{ transitionTimingFunction: "linear" }}
      />
      {hint ? (
        <span className="mt-1.5 block font-mono text-[10px] tracking-[0.12em] text-fog">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function SubmitButton({
  children,
  busy,
}: {
  children: React.ReactNode;
  busy: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="mt-2 flex h-14 w-full items-center justify-center gap-3 bg-paper font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white disabled:opacity-50"
      style={{ transitionTimingFunction: "linear" }}
    >
      {children}
    </button>
  );
}

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useLang();
  const router = useRouter();

  const [name, setName] = useState("");
  const [website,setWebsite]=useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [welcome, setWelcome] = useState<{ promoCode: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { phone, password } : { name, surname, phone, password, website },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.apiErrors[data?.error] ?? t.apiErrors.reservation_failed);
        return;
      }
      if (mode === "login") {
        router.push("/profile");
        return;
      }
      setWelcome({ promoCode: data.user.promoCode });
    } catch {
      setError(t.apiErrors.reservation_failed);
    } finally {
      setBusy(false);
    }
  };

  const copyPromo = async () => {
    if (!welcome) return;
    try {
      await navigator.clipboard.writeText(welcome.promoCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-5 pb-16 pt-28">
      {welcome ? (
        /* ---- post-registration reveal ---- */
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="w-full max-w-[520px] border border-steel bg-charcoal"
        >
          <div className="border-b border-steel p-6">
            <p className="label-mono">RentacarDost RENT A CAR</p>
            <h1 className="mt-3 font-display text-4xl leading-[0.95] tracking-[0.01em] text-paper">
              {t.auth.welcomeTitle}
            </h1>
          </div>
          <div className="p-6">
            <p className="label-mono">{t.profile.promoLabel}</p>
            <button
              type="button"
              onClick={copyPromo}
              className="mt-3 flex w-full items-center justify-between border border-paper bg-obsidian px-5 py-4 transition-colors duration-200 hover:bg-gunmetal"
              style={{ transitionTimingFunction: "linear" }}
              dir="ltr"
            >
              <span className="font-mono text-2xl tracking-[0.14em] text-paper">
                {welcome.promoCode}
              </span>
              {copied ? (
                <Check className="h-5 w-5 text-tickup" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="h-5 w-5 text-fog" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
            <p className="mt-3 font-sans text-[13px] leading-relaxed text-ash">
              {t.auth.promoIntro}
            </p>
            <Link
              href="/profile"
              className="mt-6 flex h-14 w-full items-center justify-center bg-paper font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white"
              style={{ transitionTimingFunction: "linear" }}
            >
              {t.auth.welcomeSpin}
            </Link>
          </div>
        </motion.div>
      ) : (
        /* ---- login / register form ---- */
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="w-full max-w-[440px] border border-steel bg-charcoal"
        >
          <div className="border-b border-steel p-6">
            <p className="label-mono">RentacarDost RENT A CAR</p>
            <h1 className="mt-3 font-display text-4xl leading-[0.95] tracking-[0.01em] text-paper">
              {mode === "login" ? t.auth.loginTitle : t.auth.registerTitle}
            </h1>
            <p className="mt-2 font-sans text-[13px] leading-relaxed text-ash">
              {mode === "login" ? t.auth.loginSub : t.auth.registerSub}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5 p-6">
            <input aria-hidden="true" tabIndex={-1} autoComplete="off" name="website" value={website} onChange={e=>setWebsite(e.target.value)} style={{position:"absolute",left:"-10000px"}}/>
          {mode === "register" && (
              <>
                <Field
                  label={t.auth.name}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="given-name"
                  required
                  minLength={2}
                />
                <Field
                  label={t.auth.surname}
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  autoComplete="family-name"
                  required
                  minLength={2}
                />
              </>
            )}
            <Field
              label={t.auth.phone}
              hint={mode === "register" ? t.auth.phoneHint : undefined}
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              required
              placeholder="+994 50 000 00 00"
            />
            <Field
              label={t.auth.password}
              hint={mode === "register" ? t.auth.passwordHint : undefined}
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 12 : 1}
            />

            {error && (
              <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                {error}
              </p>
            )}

            <SubmitButton busy={busy}>
              {busy
                ? t.auth.submitting
                : mode === "login"
                  ? t.auth.loginBtn
                  : t.auth.registerBtn}
            </SubmitButton>
          </form>

          <div className="border-t border-steel p-6">
            <Link
              href={mode === "login" ? "/register" : "/login"}
              className="font-mono text-[11px] uppercase tracking-[0.18em] text-fog underline decoration-steel underline-offset-4 transition-colors duration-200 hover:text-paper"
              style={{ transitionTimingFunction: "linear" }}
            >
              {mode === "login" ? t.auth.toRegister : t.auth.toLogin}
            </Link>
          </div>
        </motion.div>
      )}
    </main>
  );
}
