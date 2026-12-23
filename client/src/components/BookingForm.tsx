import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

export const SERVICES = ["General check-up", "Cosmetic dentistry", "Braces & aligners", "Dental implants", "Teeth whitening", "Not sure yet"];
const SLOTS = ["9:00 – 11:00", "11:00 – 13:00", "14:00 – 16:00", "16:00 – 19:00"];

const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const WA_NUMBER = "919876543210";

export default function BookingForm({ defaultService }: { defaultService?: string }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", service: defaultService ?? "", date: "", slot: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const m = trpc.appointment.create.useMutation({
    onSuccess: () => setDone(true),
    onError: () => {
      const text = [
        "Hi Lumina Dental, I'd like to book an appointment.",
        `Name: ${f.name}`,
        `Phone: ${f.phone}`,
        f.email ? `Email: ${f.email}` : "",
        `Service: ${f.service}`,
        `Preferred date: ${f.date}`,
        `Preferred time: ${f.slot}`,
        f.notes ? `Notes: ${f.notes}` : "",
      ].filter(Boolean).join("\n");
      setFallbackUrl(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`);
    },
  });

  const up = (k: keyof typeof f, v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = "Please enter your name";
    if (!/^[+\d][\d\s-]{6,17}$/.test(f.phone.trim())) er.phone = "Enter a valid phone number";
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = "That email looks off";
    if (!f.service) er.service = "Choose a service";
    if (!f.date) er.date = "Pick a date";
    else if (f.date < today()) er.date = "Date can't be in the past";
    if (!f.slot) er.slot = "Pick a time window";
    setErrors(er);
    if (Object.keys(er).length) return;
    m.mutate({
      name: f.name,
      phone: f.phone,
      email: f.email,
      service: f.service,
      preferredDate: f.date,
      preferredTime: f.slot,
      notes: f.notes,
    });
  };

  if (done)
    return (
      <div className="grid place-items-center gap-3 py-16 text-center">
        <CheckCircle2 className="h-16 w-16 text-coral-deep" />
        <h3 className="font-display text-3xl">You're on our list, {f.name.split(" ")[0]}.</h3>
        <p className="max-w-sm text-ink/70">
          We'll call {f.phone} within a few hours to confirm your {f.service.toLowerCase()} visit on {f.date}.
        </p>
      </div>
    );

  const input =
    "w-full rounded-2xl border-2 border-transparent bg-white px-4 py-3.5 text-base shadow-[inset_0_2px_4px_rgba(58,31,27,.08)] outline-none transition focus:border-coral";
  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1 text-sm font-medium text-coral-deep">{errors[k]}</p> : null);

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Your name
          <input className={input + " mt-1.5 font-normal"} value={f.name} onChange={(e) => up("name", e.target.value)} autoComplete="name" />
          <Err k="name" />
        </label>
        <label className="block text-sm font-bold">
          Phone
          <input className={input + " mt-1.5 font-normal"} type="tel" inputMode="tel" value={f.phone} onChange={(e) => up("phone", e.target.value)} autoComplete="tel" placeholder="+91" />
          <Err k="phone" />
        </label>
      </div>
      <label className="block text-sm font-bold">
        Email <span className="font-normal text-ink/50">(optional)</span>
        <input className={input + " mt-1.5 font-normal"} type="email" value={f.email} onChange={(e) => up("email", e.target.value)} autoComplete="email" />
        <Err k="email" />
      </label>
      <div>
        <p className="mb-2 text-sm font-bold">What do you need?</p>
        <div className="flex flex-wrap gap-2">
          {SERVICES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => up("service", s)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${f.service === s ? "bg-coral-deep text-white shadow-md" : "bg-white text-ink hover:bg-peach"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <Err k="service" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Preferred date
          <input className={input + " mt-1.5 font-normal"} type="date" min={today()} value={f.date} onChange={(e) => up("date", e.target.value)} />
          <Err k="date" />
        </label>
        <div>
          <p className="mb-1.5 text-sm font-bold">Time window</p>
          <div className="grid grid-cols-2 gap-2">
            {SLOTS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => up("slot", s)}
                className={`rounded-xl px-2 py-3 text-sm font-medium transition ${f.slot === s ? "bg-ink text-white" : "bg-white hover:bg-peach"}`}
              >
                {s}
              </button>
            ))}
          </div>
          <Err k="slot" />
        </div>
      </div>
      <label className="block text-sm font-bold">
        Anything we should know? <span className="font-normal text-ink/50">(optional)</span>
        <textarea className={input + " mt-1.5 min-h-24 font-normal"} value={f.notes} onChange={(e) => up("notes", e.target.value)} maxLength={1000} />
      </label>
      {m.error && (
        <div className="rounded-2xl bg-white/80 p-4 text-sm text-ink/80">
          <p className="font-medium text-coral-deep">We couldn't submit the form online right now.</p>
          {fallbackUrl ? (
            <a href={fallbackUrl} target="_blank" rel="noreferrer" className="btn3d mt-3 flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 font-bold text-white">
              Send request on WhatsApp
            </a>
          ) : (
            <p className="mt-1">Please try again or call us on +91 98765 43210.</p>
          )}
        </div>
      )}
      <button type="submit" disabled={m.isPending} className="btn3d mt-2 flex items-center justify-center gap-2 rounded-2xl bg-coral-deep px-8 py-4 text-lg font-bold text-white disabled:opacity-70">
        {m.isPending && <Loader2 className="h-5 w-5 animate-spin" />} Request my appointment
      </button>
    </form>
  );
}
