import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { CalendarCheck, Clock, Menu, MessageCircle, Phone, ShieldCheck, Smile, Sparkles, Star, Sun, Wrench, X, MapPin, Mail, Gem } from "lucide-react";
import ToothScene from "@/components/ToothScene";
import { SmileSlider, TiltCard } from "@/components/Effects3D";
import BookingForm from "@/components/BookingForm";
import { MapView } from "@/components/Map";

const PHONE = "+91 98765 43210";
const TEL = "tel:+919876543210";
const WA = "https://wa.me/919876543210?text=Hi%20Lumina%20Dental%2C%20I%27d%20like%20to%20book%20an%20appointment";
const CLINIC = { lat: 12.9784, lng: 77.6408 };
const IMG = {
  dr1: "/images/dr-1.jpg",
  dr2: "/images/dr-2.jpg",
  dr3: "/images/dr-3.jpg",
  clinic: "/images/clinic.jpg",
};

const services = [
  { icon: ShieldCheck, title: "General dentistry", text: "Check-ups, cleanings, fillings and root canals, done gently and without the lecture.", tag: "From ₹600" },
  { icon: Sparkles, title: "Cosmetic dentistry", text: "Veneers, bonding and smile design shaped around your face, not a template.", tag: "Smile design" },
  { icon: Smile, title: "Braces & aligners", text: "Clear aligners and modern braces for teens and adults, with 3D scans instead of goo.", tag: "Digital scan" },
  { icon: Wrench, title: "Dental implants", text: "Permanent, natural-feeling replacements placed with guided precision.", tag: "Lifetime care" },
  { icon: Sun, title: "Teeth whitening", text: "Up to eight shades brighter in one 60-minute visit, with no sensitivity surprises.", tag: "1 hour" },
  { icon: Gem, title: "Kids & family", text: "A calm, playful room and patient hands for first-time little patients.", tag: "All ages" },
];

const team = [
  { img: IMG.dr1, name: "Dr. Meera Iyer", role: "Founder, Cosmetic & Restorative", cred: "BDS, MDS (Prosthodontics) · 16 years" },
  { img: IMG.dr2, name: "Dr. Arjun Rao", role: "Orthodontist", cred: "BDS, MDS (Orthodontics) · 11 years" },
  { img: IMG.dr3, name: "Dr. Nisha Kapoor", role: "Implants & Gum Care", cred: "BDS, MDS (Periodontics) · 9 years" },
];

const reviews = [
  { n: "Ananya S.", t: "I haven't been to a dentist in six years because of panic attacks. Dr. Meera talked me through everything and I genuinely fell asleep in the chair.", s: "Whitening & check-up" },
  { n: "Rohit M.", t: "Got my aligners after a quick 3D scan. No impressions, no gagging. Eight months in and my teeth look completely different.", s: "Aligners" },
  { n: "Farah K.", t: "My son was terrified. He now asks when we're going back to 'the tooth castle'. That says everything.", s: "Kids dentistry" },
  { n: "Suresh P.", t: "Implant done in one sitting, zero pain the next day. Transparent pricing too, no surprises at the counter.", s: "Dental implant" },
];

const nav = [
  ["Services", "#services"],
  ["Smiles", "#smiles"],
  ["Team", "#team"],
  ["Stories", "#stories"],
  ["Visit", "#visit"],
];

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 30);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all ${solid ? "py-2" : "py-4"}`}>
      <div className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2 transition-all sm:px-6 ${solid ? "glass mx-3 shadow-lg sm:mx-auto" : "mx-3 sm:mx-auto"}`}>
        <a href="#top" className="flex items-center gap-2" aria-label="Lumina Dental home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-coral-deep text-white shadow-[0_3px_0_#b83a26]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 3.5c-2-1.3-5-.4-5 2.6 0 2 .9 3 1.1 4.8.2 2 .3 6.4 1.6 6.4 1 0 1-4 2.3-4s1.3 4 2.3 4c1.3 0 1.4-4.400 1.600-6.400.2-1.800 1.100-2.800 1.100-4.800 0-3-3-3.900-5-2.600z" /></svg>
          </span>
          <span className="font-display text-2xl leading-none">Lumina</span>
        </a>
        <nav className="hidden items-center gap-7 md:flex">
          {nav.map(([l, h]) => (
            <a key={h} href={h} className="text-sm font-medium text-ink/80 transition hover:text-coral-deep">{l}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href="#book" className="btn3d hidden rounded-full bg-coral-deep px-5 py-2.5 text-sm font-bold text-white sm:block">Book a visit</a>
          <button className="grid h-11 w-11 place-items-center rounded-full bg-white shadow md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-coral-deep p-6 text-white"
            initial={{ clipPath: "circle(0% at 90% 5%)" }}
            animate={{ clipPath: "circle(150% at 90% 5%)" }}
            exit={{ clipPath: "circle(0% at 90% 5%)" }}
            transition={{ duration: 0.5 }}
          >
            <button className="ml-auto grid h-11 w-11 place-items-center rounded-full bg-white/20" onClick={() => setOpen(false)} aria-label="Close menu">
              <X />
            </button>
            <nav className="mt-8 flex flex-1 flex-col gap-2">
              {nav.map(([l, h], i) => (
                <motion.a
                  key={h}
                  href={h}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                  className="font-display text-5xl py-1"
                >
                  {l}
                </motion.a>
              ))}
            </nav>
            <a href="#book" onClick={() => setOpen(false)} className="rounded-2xl bg-white py-4 text-center text-lg font-bold text-coral-deep">Book a visit</a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -90]);
  return (
    <section id="top" ref={ref} className="grain relative overflow-hidden pt-24 pb-16 md:pt-32 md:pb-24">
      <motion.div style={{ y: y1 }} className="absolute left-6 top-20 hidden h-[21rem] w-[21rem] rounded-full bg-gradient-to-br from-coral to-coral-deep opacity-90 md:left-auto md:-right-24 md:top-10 md:block md:h-[46rem] md:w-[46rem]" aria-hidden />
      <motion.div style={{ y: y2 }} className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-peach" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl items-center gap-4 px-5 md:grid-cols-[1.05fr_1fr] md:px-8">
        <div className="relative z-10">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-medium shadow-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Now booking · Indiranagar, Bengaluru
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
            className="font-display text-[clamp(2.55rem,11.6vw,3.1rem)] leading-[0.98] sm:text-7xl lg:text-[5.6rem]"
          >
            Dentistry that <em className="relative not-italic text-coral-deep">
              feels
              <svg viewBox="0 0 200 12" className="absolute -bottom-1 left-0 w-full" preserveAspectRatio="none" aria-hidden><path d="M2 8c40-8 100-8 196-2" stroke="#f2705a" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            </em> like a deep breath.
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-6 max-w-md text-lg text-ink/75">
            Quiet rooms, painless techniques and doctors who explain before they touch. Come as you are, leave smiling.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#book" className="btn3d inline-flex items-center justify-center gap-2 rounded-2xl bg-coral-deep px-8 py-4 text-lg font-bold text-white">
              <CalendarCheck className="h-5 w-5" /> Book appointment
            </a>
            <a href={TEL} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-8 py-4 text-lg font-bold shadow-[0_6px_0_#e9cfc0] transition hover:-translate-y-0.5">
              <Phone className="h-5 w-5 text-coral-deep" /> {PHONE}
            </a>
          </motion.div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[["12k+", "smiles treated"], ["4.9", "Google rating"], ["0", "painful visits*"]].map(([a, b]) => (
              <div key={b}>
                <dt className="font-display text-3xl sm:text-4xl">{a}</dt>
                <dd className="text-xs text-ink/65 sm:text-sm">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative mt-2 h-[210px] sm:h-[300px] md:mt-0 md:h-[620px]">
          {/* mobile backdrop: centered behind the tooth, sized with the canvas */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[14rem] w-[14rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-coral to-coral-deep opacity-90 sm:h-[19rem] sm:w-[19rem] md:hidden" aria-hidden />
          <ToothScene className="absolute inset-0" />
          <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs font-medium text-white/90 md:text-ink/60">
            <span className="rounded-full bg-black/10 px-3 py-1 backdrop-blur md:bg-white/60">Drag the tooth to spin it</span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="relative mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
      <Reveal className="mb-12 grid gap-4 md:grid-cols-[1fr_1fr] md:items-end">
        <h2 className="font-display text-5xl leading-none sm:text-6xl">Everything your smile might ask for.</h2>
        <p className="max-w-md text-lg text-ink/70 md:justify-self-end">Six specialities under one roof, so you're never handed off to a stranger across town.</p>
      </Reveal>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => (
          <Reveal key={s.title} delay={(i % 3) * 0.08} className={i % 3 === 1 ? "lg:translate-y-8" : ""}>
            <TiltCard className="group h-full rounded-[2rem] bg-white p-7 shadow-[0_20px_40px_-18px_rgba(232,87,63,.35)]">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-coral to-coral-deep text-white shadow-[0_6px_0_#b83a26] [transform:translateZ(40px)]">
                <s.icon className="h-7 w-7" />
              </span>
              <h3 className="font-display mt-6 text-3xl [transform:translateZ(24px)]">{s.title}</h3>
              <p className="mt-2 text-ink/70">{s.text}</p>
              <span className="mt-5 inline-block rounded-full bg-peach px-3 py-1 text-xs font-bold text-coral-deep">{s.tag}</span>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Smiles() {
  return (
    <section id="smiles" className="relative overflow-hidden bg-ink py-20 text-cream md:py-28">
      <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-coral/30 blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-[0.8fr_1.2fr] md:px-8">
        <Reveal>
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-coral">The difference</p>
          <h2 className="font-display text-5xl leading-none sm:text-6xl">Slide to see a Lumina smile.</h2>
          <p className="mt-5 text-lg text-cream/70">Illustrated example of a whitening and alignment plan. Real results vary, and we'll show you your own digital preview in your first visit.</p>
        </Reveal>
        <Reveal delay={0.1}><SmileSlider /></Reveal>
      </div>
    </section>
  );
}

function Team() {
  return (
    <section id="team" className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
      <Reveal>
        <h2 className="font-display text-5xl leading-none sm:text-6xl">The hands you'll be in.</h2>
      </Reveal>
      <div className="mt-12 grid gap-8 sm:grid-cols-3">
        {team.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.1} className={i === 1 ? "sm:mt-12" : ""}>
            <TiltCard className="overflow-hidden rounded-[2rem] bg-white shadow-xl">
              <div className="aspect-[3/4] overflow-hidden bg-peach">
                <img src={d.img} alt={d.name} loading="lazy" className="h-full w-full object-cover transition duration-700 hover:scale-105" />
              </div>
              <div className="p-5">
                <h3 className="font-display text-2xl">{d.name}</h3>
                <p className="font-medium text-coral-deep">{d.role}</p>
                <p className="mt-1 text-sm text-ink/60">{d.cred}</p>
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Stories() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % reviews.length), 6500);
    return () => clearInterval(t);
  }, [i]);
  const r = reviews[i];
  return (
    <section id="stories" className="relative overflow-hidden bg-coral-deep py-20 text-white md:py-28">
      <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-white/10" aria-hidden />
      <div className="relative mx-auto max-w-4xl px-5 text-center md:px-8">
        <p className="mb-6 font-display text-7xl leading-none text-white/40">“</p>
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ opacity: 0, rotateX: -40, y: 20 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 40, y: -20 }}
            transition={{ duration: 0.45 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) setI((p) => (p + 1) % reviews.length);
              if (info.offset.x > 60) setI((p) => (p - 1 + reviews.length) % reviews.length);
            }}
            style={{ touchAction: "pan-y" }}
          >
            <div className="mb-5 flex justify-center gap-1">
              {[0, 1, 2, 3, 4].map((s) => <Star key={s} className="h-6 w-6 fill-amber-300 text-amber-300" />)}
            </div>
            <p className="font-display text-2xl leading-snug sm:text-4xl">{r.t}</p>
            <p className="mt-6 font-bold">{r.n} <span className="font-normal text-white/70">· {r.s}</span></p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex justify-center gap-2">
          {reviews.map((_, k) => (
            <button key={k} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} className={`h-3 rounded-full transition-all ${k === i ? "w-10 bg-white" : "w-3 bg-white/40"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Booking() {
  return (
    <section id="book" className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <h2 className="font-display text-5xl leading-none sm:text-6xl">Let's find you a time.</h2>
          <p className="mt-5 max-w-md text-lg text-ink/70">Tell us what you need and when suits you. We'll call to confirm, usually within a couple of hours during clinic time.</p>
          <div className="mt-8 overflow-hidden rounded-[2rem] shadow-xl">
            <img src={IMG.clinic} alt="Inside Lumina Dental clinic" loading="lazy" className="aspect-[16/10] w-full object-cover" />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="rounded-[2rem] bg-peach/70 p-5 shadow-[0_30px_60px_-30px_rgba(232,87,63,.6)] sm:p-8">
            <BookingForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Visit() {
  const hours = [["Mon – Fri", "9:00 am – 7:00 pm"], ["Saturday", "9:00 am – 5:00 pm"], ["Sunday", "Emergencies only"]];
  return (
    <section id="visit" className="bg-ink py-20 text-cream md:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 md:px-8 lg:grid-cols-[0.85fr_1.15fr]">
        <Reveal>
          <h2 className="font-display text-5xl leading-none sm:text-6xl">Come say hello.</h2>
          <ul className="mt-8 space-y-5 text-lg">
            <li className="flex gap-3"><MapPin className="mt-1 h-5 w-5 shrink-0 text-coral" /> 128, 12th Main Road, Indiranagar, Bengaluru 560038</li>
            <li className="flex gap-3"><Clock className="mt-1 h-5 w-5 shrink-0 text-coral" />
              <span className="grid w-full gap-1">{hours.map(([d, t]) => <span key={d} className="flex justify-between gap-4 border-b border-white/10 pb-1"><span>{d}</span><span className="text-cream/70">{t}</span></span>)}</span>
            </li>
            <li className="flex gap-3"><Mail className="mt-1 h-5 w-5 shrink-0 text-coral" /> hello@luminadental.in</li>
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={TEL} className="btn3d inline-flex items-center justify-center gap-2 rounded-2xl bg-coral-deep px-6 py-4 font-bold text-white"><Phone className="h-5 w-5" /> Call now</a>
            <a href={WA} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 font-bold text-white shadow-[0_6px_0_#047857] transition hover:-translate-y-0.5"><MessageCircle className="h-5 w-5" /> WhatsApp</a>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${CLINIC.lat},${CLINIC.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-bold text-ink">Directions</a>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="overflow-hidden rounded-[2rem] border-4 border-white/10">
            <MapView
              className="h-[340px] sm:h-[440px]"
              initialCenter={CLINIC}
              initialZoom={15}
              onMapReady={(map) => {
                new google.maps.marker.AdvancedMarkerElement({ map, position: CLINIC, title: "Lumina Dental" });
              }}
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip">
      <Header />
      <main>
        <Hero />
        <Services />
        <Smiles />
        <Team />
        <Stories />
        <Booking />
        <Visit />
      </main>
      <footer className="bg-ink px-5 pb-28 pt-8 text-center text-sm text-cream/60 md:pb-8">
        © {new Date().getFullYear()} Lumina Dental · Indiranagar, Bengaluru · *Individual experiences vary.
      </footer>
      {/* mobile sticky actions */}
      <div className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-3 gap-2 rounded-3xl glass p-2 shadow-2xl md:hidden" style={{ paddingBottom: "calc(.5rem + env(safe-area-inset-bottom))" }}>
        <a href={TEL} className="flex flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-bold"><Phone className="h-5 w-5 text-coral-deep" />Call</a>
        <a href={WA} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-bold"><MessageCircle className="h-5 w-5 text-emerald-600" />WhatsApp</a>
        <a href="#book" className="flex flex-col items-center gap-0.5 rounded-2xl bg-coral-deep py-2 text-xs font-bold text-white"><CalendarCheck className="h-5 w-5" />Book</a>
      </div>
    </div>
  );
}
