"use client";
import { useState, useRef, useEffect, type FormEvent } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowLeft,
  HeartHandshake,
  PackageOpen,
  Building2,
  Store,
  Bike,
  MailCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "./ui/button";
import { Field } from "./ui/fields";
import { api, message } from "@/lib/account";
import { workspaces, type Role } from "./workspace";

const choices = [
  ["INDIVIDUAL_DONOR", "Give items or food", HeartHandshake],
  ["RECIPIENT", "Find essentials", PackageOpen],
  ["INSTITUTION_MANAGER", "Represent an organization", Building2],
  ["BUSINESS_DONOR", "Share business surplus", Store],
  ["VOLUNTEER", "Help with deliveries", Bike],
] as const;
const titles: Record<string, string> = {
  register: "Create your account",
  login: "Welcome back",
  forgot: "Forgot your password?",
  resend: "Request a new link",
  reset: "Choose a new password",
  verify: "Verify your email",
};
export function AuthPanel({ action }: { action: string }) {
  const [role, choose] = useState<Role | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, finish] = useState(false);
  const [visible, show] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(role);
  useEffect(() => {
    if (role !== previousStep.current || done) {
      heading.current?.focus();
      previousStep.current = role;
    }
  }, [role, done]);
  const reduced = useReducedMotion();
  const register = action === "register",
    login = action === "login",
    reset = action === "reset",
    verify = action === "verify";
  const select = register && !role;
  const title = select ? "How will you take part?" : titles[action];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (Object.values(fields).some((v) => !String(v).trim())) {
      setError("Please fill in every field.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("auth/" + action, "POST", {
        ...fields,
        ...(register ? { role } : {}),
        ...(reset || verify ? { token: location.hash.slice(1) } : {}),
      });
      if (login) {
        location.replace("/account");
        return;
      }
      if (reset || verify) history.replaceState(null, "", location.pathname);
      finish(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="wrap py-6 lg:py-10 grid gap-8 lg:gap-16 lg:grid-cols-[.95fr_1.05fr] min-h-dvh items-center">
      <aside className="relative isolate overflow-hidden rounded-feature bg-ink min-h-36 lg:min-h-[min(810px,88vh)] self-stretch">
        <Image
          alt=""
          src={register ? "/6591154.jpg" : "/6591162.jpg"}
          unoptimized
          fill
          priority
          className="object-cover -z-20"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/55 -z-10" />
        <a
          href="/"
          className="inline-flex gap-2 items-center text-white font-bold text-xl m-6"
        >
          <ArrowLeft size={19} />
          ShareGrid
        </a>
        <p className="absolute left-5 bottom-5 lg:left-10 lg:bottom-12 text-white text-2xl sm:text-3xl lg:text-6xl tracking-tight font-bold">
          Give more.
          <br className="hidden lg:block" />{" "}
          <em className="display !text-sun">Waste less.</em>
        </p>
      </aside>
      <div className="w-full max-w-md mx-auto pb-8 lg:py-6">
        <motion.div
          key={done ? "done" : title}
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {done ? (
            <div role="status">
              <MailCheck className="size-12 mb-6 text-primary" />
              <h1 ref={heading} tabIndex={-1} className="section-title">
                {verify
                  ? "Email verified"
                  : reset
                    ? "Password updated"
                    : "Check your inbox"}
              </h1>
              <p className="my-5 text-muted">
                {verify || reset
                  ? "You can sign in now."
                  : "If your address is eligible, you’ll receive a link that expires in 30 minutes."}
              </p>
              <Button asChild>
                <a href="/auth/login">
                  Sign in <ArrowRight />
                </a>
              </Button>
            </div>
          ) : (
            <>
              {register && (
                <p className="uppercase text-primary font-bold tracking-widest text-xs mb-4">
                  Step {role ? 2 : 1} of 2 · Join ShareGrid
                </p>
              )}
              <h1 ref={heading} tabIndex={-1} className="section-title mb-6">
                {title}
              </h1>
              {select ? (
                <div className="grid gap-3">
                  {choices.map(([id, hint, Icon]) => (
                    <button
                      key={id}
                      onClick={() => choose(id)}
                      className="group p-3 rounded-card border border-line flex items-center gap-4 text-left hover:border-primary hover:bg-soft transition"
                    >
                      <span className="rounded-full p-3 bg-soft text-primary">
                        <Icon />
                      </span>
                      <span className="flex-1">
                        <strong>{workspaces[id].title}</strong>
                        <span className="block text-sm text-muted">{hint}</span>
                      </span>
                      <ArrowRight
                        size={18}
                        className="group-hover:translate-x-1 transition"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={submit} className="grid gap-4 min-w-0">
                  {register && role && (
                    <>
                      <Button
                        variant="ghost"
                        className="justify-self-start px-3 bg-soft text-primary"
                        onClick={() => {
                          choose(null);
                          setError("");
                        }}
                      >
                        <ArrowLeft />
                        {workspaces[role].title}
                      </Button>
                      <Field
                        name="name"
                        label="Your name"
                        autoComplete="name"
                        maxLength={80}
                        required
                      />
                      {role === "INSTITUTION_MANAGER" && (
                        <>
                          <Field
                            label="Institution name"
                            name="institution"
                            autoComplete="organization"
                            maxLength={120}
                            required
                          />
                          <Field
                            label="Registration reference"
                            name="evidence"
                            hint="Include the issuing authority and registration number for review."
                            maxLength={500}
                            required
                          />
                        </>
                      )}
                    </>
                  )}
                  {!verify && !reset && (
                    <Field
                      label="Email address"
                      type="email"
                      autoComplete="email"
                      name="email"
                      required
                      maxLength={254}
                    />
                  )}
                  {(login || register || reset) && (
                    <div className="relative">
                      <Field
                        label="Password"
                        autoComplete={
                          login ? "current-password" : "new-password"
                        }
                        name="password"
                        type={visible ? "text" : "password"}
                        required
                        maxLength={128}
                        minLength={login ? 1 : 12}
                        hint={login ? undefined : "Use at least 12 characters."}
                        onInvalid={(e) => {
                          if (e.currentTarget.validity.tooShort)
                            setError(
                              "Use at least 12 characters for your password.",
                            );
                        }}
                        onInput={() => setError("")}
                        className="pr-14"
                      />
                      <Button
                        variant="ghost"
                        className="absolute bottom-0.5 right-1"
                        aria-label={visible ? "Hide password" : "Show password"}
                        onClick={() => show(!visible)}
                      >
                        {visible ? <EyeOff /> : <Eye />}
                      </Button>
                    </div>
                  )}
                  {login && (
                    <a
                      href="/auth/forgot"
                      className="text-primary font-semibold justify-self-end"
                    >
                      Forgot password?
                    </a>
                  )}
                  {verify && (
                    <p>
                      Confirm this email belongs to you to activate your
                      account.
                    </p>
                  )}
                  {error && (
                    <p role="alert" className="text-danger">
                      {error}
                    </p>
                  )}
                  <Button type="submit" disabled={busy}>
                    {busy
                      ? "Please wait…"
                      : register
                        ? "Create account"
                        : login
                          ? "Sign in"
                          : verify
                            ? "Verify email"
                            : reset
                              ? "Update password"
                              : "Send link"}
                    <ArrowRight />
                  </Button>
                </form>
              )}
              <div className="mt-6 text-center text-muted">
                {login ? "New here? " : "Already registered? "}
                <a
                  className="font-bold text-primary"
                  href={login ? "/auth/register" : "/auth/login"}
                >
                  {login ? "Create account" : "Sign in"}
                </a>
                {(login || verify) && (
                  <a
                    href="/auth/resend"
                    className="block mt-4 text-primary underline"
                  >
                    Resend verification email
                  </a>
                )}
              </div>
            </>
          )}
        </motion.div>
      </div>
    </main>
  );
}
