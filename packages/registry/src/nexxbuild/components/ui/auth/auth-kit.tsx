// Ported unchanged from Keel AI (BIG-EEEE/keel-ai). Colour classes carry a kauth- prefix and are defined in keel-auth.css.
import { CircleAlert, Eye, EyeOff, LoaderCircle, type LucideIcon } from "lucide-react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/* The split layout shared by every auth screen: a calm form column (with a faint grid behind it) and a dark
   product-preview panel. The preview shows Keel's own structure with no figures: nothing here is invented data. */

export function KeelMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <rect width="28" height="28" rx="7" fill="#ccff00" />
      <path d="M10.5 8v12M10.5 14.2 17 8M12.7 12.4 17.5 20" stroke="#3b3b3b" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={to}
      className="tap-link rounded-sm font-medium text-kauth-foreground underline-offset-4 outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-kauth-ring"
    >
      {children}
    </a>
  );
}

/** Stagger index for the entrance: each block rises 55ms after the one before it. */
export const rise = (i: number): CSSProperties => ({ ["--i" as string]: i });

function GridBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full text-kauth-foreground/[0.08] dark:text-kauth-foreground/[0.065] [mask-image:radial-gradient(ellipse_90%_80%_at_50%_45%,black_40%,transparent)]" aria-hidden="true">
      <defs>
        <pattern id="auth-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#auth-grid)" />
    </svg>
  );
}

/* Real screenshots of the Hub dashboard, one per theme, layered and tilted on a lime card (Zyropai layout).
   Deep lime in the light theme, the brand lime in the dark theme. Decorative, so hidden from assistive technology. */
function PreviewPair({ theme, src }: { theme: "light" | "dark"; src: string }) {
  return (
    <div className={theme === "light" ? "dark:hidden" : "hidden dark:block"}>
      <img src={src} alt="" width={1440} height={900} decoding="async" className="absolute -left-12 top-12 w-full rounded-2xl opacity-50" />
      <img src={src} alt="" width={1440} height={900} decoding="async" className="relative w-full rounded-2xl border border-black/10" />
    </div>
  );
}

const INTEGRATIONS = [
  "gmail", "slack", "whatsapp", "wordpress", "shopify", "stripe", "notion",
  "google-calendar", "google-drive", "google-sheets", "openai", "anthropic", "telegram",
];

function PreviewPanel({ headline, images }: { headline: [string, string]; images: { light: string; dark: string } }) {
  return (
    <aside className="hidden items-center justify-center px-[1dvh] lg:flex" aria-hidden="true">
      <div className="relative h-[98dvh] w-full overflow-hidden rounded-[28px] bg-[var(--kauth-auth-panel)] [container-type:inline-size]">
        <div className="auth-tilt absolute left-[6%] top-[31cqw] w-[140%]">
          <PreviewPair theme="light" src={images.light} />
          <PreviewPair theme="dark" src={images.dark} />
        </div>
        <div className="absolute left-[4.5cqw] right-[4.5cqw] top-[4.5cqw] z-10">
          <p className="font-['Bricolage_Grotesque_Variable',ui-sans-serif,system-ui] text-[4.6cqw] font-semibold leading-[1.1] tracking-[-0.02em] text-[#0f0f0f]/85">
            <span className="auth-rise block" style={rise(2)}>
              {headline[0]}
            </span>
            <span className="auth-rise block" style={rise(3)}>
              {headline[1]}
            </span>
          </p>
          {/* Official brand marks, moving slowly and smoothly. The row is doubled so the loop has no seam. */}
          <div
            className="auth-rise integration-row mt-[2.5cqw] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
            style={rise(4)}
          >
            <ul className="integration-track flex w-max">
              {[...INTEGRATIONS, ...INTEGRATIONS].map((name, i) => (
                <li key={`${name}-${i}`} className="mr-[1.4cqw] grid size-[6cqw] shrink-0 place-items-center rounded-[1.4cqw] bg-white">
                  <img src={`/auth/logos/${name}.svg`} alt="" width={28} height={28} className="size-[50%]" loading="eager" decoding="async" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </aside>
  );
}

type Props = {
  /** Name shown beside the mark and in the footer. */
  brand?: string;
  /** Replaces the mark. */
  mark?: ReactNode;
  /** Two lines shown on the picture panel. */
  headline?: [string, string];
  /** Pictures for the panel, one per theme. Put your own screenshots in /public/auth. */
  images?: { light: string; dark: string };
  icon: LucideIcon;
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthLayout({ brand = "Keel AI", mark, headline = ["Every tool your business needs.", "One workspace to run them all."], images = { light: "/auth/dashboard-light.jpg", dark: "/auth/dashboard-dark.jpg" }, icon: Icon, title, subtitle, children, footer }: Props) {
  return (
    <div className="kauth h-dvh w-full overflow-y-auto bg-kauth-background text-kauth-foreground lg:overflow-hidden">
      {/* On a wide screen the picture panel stays put at 98dvh and only the form column scrolls. On a phone the whole page scrolls. */}
      <div className="grid min-h-full lg:h-dvh lg:grid-cols-2">
        <section className="relative flex min-h-dvh flex-col lg:h-dvh lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-auth-form>
          <GridBackdrop />
          <header className="relative z-10 flex items-center gap-2.5 px-6 pt-6 sm:px-10">
            {mark ?? <KeelMark />}
            <span className="text-[15px] font-semibold tracking-tight">{brand}</span>
          </header>
          <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-10">
            <div className="w-full max-w-[22rem]">
              <div className="auth-rise mb-6" style={rise(0)}>
                <div className="mb-5 grid size-12 place-items-center rounded-full border border-kauth-border bg-kauth-panel">
                  <Icon className="size-5 text-kauth-muted-foreground" aria-hidden="true" />
                </div>
                <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
                <p className="mt-1.5 text-[15px] text-kauth-muted-foreground">{subtitle}</p>
              </div>
              {children}
              {footer && (
                <p className="auth-rise mt-6 text-center text-sm text-kauth-muted-foreground" style={rise(7)}>
                  {footer}
                </p>
              )}
            </div>
          </main>
          <footer className="relative z-10 px-6 pb-6 text-xs text-kauth-muted-foreground sm:px-10">© 2026 {brand}. All rights reserved.</footer>
        </section>
        <PreviewPanel headline={headline} images={images} />
      </div>
    </div>
  );
}

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/* Shared form pieces for every auth screen. 44px targets, visible labels, errors tied to their field. */

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  icon: LucideIcon;
  error?: string;
  hint?: string;
  trailing?: React.ReactNode;
};

export function Field({ label, icon: Icon, error, hint, trailing, className, style, ...input }: FieldProps & { style?: React.CSSProperties }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className} style={style}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-kauth-muted-foreground" aria-hidden="true" />
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "field-input h-11 w-full rounded-xl border bg-kauth-panel pl-10 text-[15px] text-kauth-foreground placeholder:text-kauth-muted-foreground/70",
            trailing ? "pr-11" : "pr-3.5",
            error ? "border-kauth-destructive" : "border-kauth-border",
          )}
          {...input}
        />
        {trailing && <div className="absolute right-1 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-kauth-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-xs text-kauth-destructive">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

/** A password field with a show/hide control. The toggle is a real button with a name and pressed state. */
export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      {...props}
      type={shown ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          className="tap press grid size-9 place-items-center rounded-lg text-kauth-muted-foreground outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-kauth-foreground focus-visible:ring-2 focus-visible:ring-kauth-ring"
        >
          {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      }
    />
  );
}

export function PrimaryButton({
  loading,
  loadingLabel,
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; loadingLabel?: string }) {
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      aria-busy={loading || undefined}
      className={cn(
        "press flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-kauth-primary-solid text-[15px] font-medium text-kauth-primary-foreground outline-none",
        "focus-visible:ring-2 focus-visible:ring-kauth-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-kauth-background",
        "disabled:cursor-not-allowed disabled:opacity-70",
        className,
      )}
    >
      {loading ? (
        <>
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          {loadingLabel ?? "Working"}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** A message about the whole form (not one field). Announced to screen readers when it appears. */
export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-kauth-destructive/40 bg-kauth-destructive/5 px-3.5 py-2.5 text-sm text-kauth-destructive">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

/** Branding props every screen accepts and passes to the layout. */
export type AuthBrand = { brand?: string; mark?: ReactNode; headline?: [string, string]; images?: { light: string; dark: string } };
