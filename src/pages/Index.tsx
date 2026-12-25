import { Link } from "react-router-dom";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import logoAsset from "@/assets/logo.jpeg";
import brand1 from "@/assets/brand-1.jpg";
import brand2 from "@/assets/brand-2.jpg";
import brand3 from "@/assets/brand-3.jpg";
import brand4 from "@/assets/brand-4.jpg";
import brand5 from "@/assets/brand-5.jpg";
import ParallaxImage from "@/components/ParallaxImage";

// ── Slideshow config ───────────────────────────────────────────────────────────
const SLIDES = [
  {
    img: brand1,
    alt: "Two women in tailored coats standing back to back with leather tote bags",
    headline: ["Quiet power,", "radiant presence."],
    sub: "Impeccably tailored workwear for the woman who runs the room — finished with intention.",
    position: "object-center",
  },
  {
    img: brand2,
    alt: "Four women in vibrant coloured bodycon dresses laughing together",
    headline: ["Dressed for", "every room."],
    sub: "Bold silhouettes, confident colours. Pieces that speak before you do.",
    position: "object-top",
  },
  {
    img: brand3,
    alt: "Woman in a white ruffle blouse and black wide-leg trousers",
    headline: ["Soft lines,", "sharp intent."],
    sub: "Classic blouses and tailored trousers — the backbone of the Corporate Aura wardrobe.",
    position: "object-center",
  },
  {
    img: brand4,
    alt: "Woman in a burgundy blouse and pink wide-leg trousers",
    headline: ["Colour as", "confidence."],
    sub: "Rich tones, relaxed silhouettes. Because power comes in every shade.",
    position: "object-top",
  },
  {
    img: brand5,
    alt: "Two women in coats side by side carrying structured leather totes",
    headline: ["The Collection", "is here."],
    sub: "Two coats. Two totes. One unmistakable aura. Shop the latest arrivals now.",
    position: "object-center",
  },
];

const INTERVAL = 6000;

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
};

// ── Hero slide with zoom + parallax ───────────────────────────────────────────
function HeroSlide({ slide, isActive }: { slide: typeof SLIDES[0]; isActive: boolean }) {
  return (
    <motion.div
      className="absolute inset-0 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: isActive ? 1 : 0 }}
      transition={{ duration: 1.2, ease: "easeInOut" }}
    >
      <motion.img
        src={slide.img}
        alt={slide.alt}
        className={`h-full w-full object-cover ${slide.position}`}
        style={{ minHeight: "92vh" }}
        // Ken Burns zoom: each slide slowly zooms in while active
        initial={{ scale: 1.08 }}
        animate={{ scale: isActive ? 1 : 1.08 }}
        transition={{ duration: INTERVAL / 1000 + 1.5, ease: "linear" }}
        loading="eager"
      />
    </motion.div>
  );
}

export default function Index() {
  const { products, loading } = useProducts();
  const featured = products.filter((p) => p.featured).slice(0, 4);

  const [current, setCurrent] = useState(0);
  const [paused,  setPaused]  = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  // Scroll-based parallax on the hero
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);

  const next = useCallback(() => setCurrent((c) => (c + 1) % SLIDES.length), []);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(next, INTERVAL);
    return () => clearInterval(id);
  }, [paused, next]);

  return (
    <div>
      {/* ── Hero slideshow ── */}
      <section
        ref={heroRef}
        className="relative overflow-hidden"
        style={{ minHeight: "92vh" }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* All slides stacked — only active one is visible */}
        <motion.div className="absolute inset-0" style={{ y: heroY }}>
          {SLIDES.map((slide, i) => (
            <HeroSlide key={i} slide={slide} isActive={i === current} />
          ))}
        </motion.div>

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/40 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent pointer-events-none" />

        {/* Text content */}
        <div className="relative mx-auto flex max-w-7xl items-center px-6 lg:px-10" style={{ minHeight: "92vh" }}>
          <div className="max-w-xl">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-[11px] uppercase tracking-luxe text-foreground/60"
            >
              New Season · The Tailoring Edit
            </motion.p>

            <AnimatePresence mode="wait">
              <motion.h1
                key={`h-${current}`}
                initial={{ opacity: 0, y: 32, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, filter: "blur(4px)" }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 font-display text-5xl font-medium leading-[1.05] md:text-7xl"
              >
                {SLIDES[current].headline[0]}
                <span className="block italic text-primary">
                  {SLIDES[current].headline[1]}
                </span>
              </motion.h1>
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.p
                key={`p-${current}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.65, delay: 0.1, ease: "easeOut" }}
                className="mt-6 max-w-md text-base leading-relaxed text-foreground/70"
              >
                {SLIDES[current].sub}
              </motion.p>
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="mt-10 flex flex-wrap gap-4"
            >
              <Link
                to="/shop"
                className="group inline-flex items-center gap-3 bg-primary px-10 py-4 text-[12px] uppercase tracking-luxe text-primary-foreground transition-opacity hover:opacity-90"
              >
                Shop the Collection
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center border border-foreground/25 px-10 py-4 text-[12px] uppercase tracking-luxe transition-colors hover:border-foreground"
              >
                Our Story
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Prev / Next arrows */}
        <button
          onClick={prev}
          aria-label="Previous slide"
          className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-background/40 text-foreground backdrop-blur-sm transition-all hover:bg-background/70 hover:scale-110 md:left-8"
        >
          <ArrowRight className="h-4 w-4 rotate-180" />
        </button>
        <button
          onClick={next}
          aria-label="Next slide"
          className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-background/40 text-foreground backdrop-blur-sm transition-all hover:bg-background/70 hover:scale-110 md:right-8"
        >
          <ArrowRight className="h-4 w-4" />
        </button>

        {/* Dot indicators */}
        <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === current
                  ? "w-8 bg-foreground"
                  : "w-2 bg-foreground/30 hover:bg-foreground/60"
              }`}
            />
          ))}
        </div>

        {/* Progress bar */}
        {!paused && (
          <motion.div
            key={`bar-${current}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: INTERVAL / 1000, ease: "linear" }}
            className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-primary/70"
          />
        )}
      </section>

      {/* Marquee strip */}
      <section className="border-y border-border bg-secondary/60 py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-3 px-6 text-[11px] uppercase tracking-[0.22em] text-foreground/50">
          <span>Complimentary shipping over GH₵250</span>
          <span className="hidden md:inline">·</span>
          <span>Ethically tailored</span>
          <span className="hidden md:inline">·</span>
          <span>30-day easy returns</span>
          <span className="hidden md:inline">·</span>
          <span>Designed for the long game</span>
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-32">
        <motion.div {...fadeUp} transition={{ duration: 0.6 }} className="flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">The Essentials</p>
            <h2 className="mt-4 font-display text-4xl font-medium md:text-5xl">
              Pieces that <span className="italic">carry</span> the day
            </h2>
          </div>
          <Link
            to="/shop"
            className="hidden items-center gap-2 text-[12px] uppercase tracking-luxe text-foreground/60 transition-colors hover:text-foreground md:inline-flex"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
        <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[4/5] w-full bg-muted" />
                  <div className="mt-4 h-4 w-3/4 bg-muted rounded" />
                  <div className="mt-2 h-3 w-1/2 bg-muted rounded" />
                </div>
              ))
            : featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)
          }
        </div>
        <div className="mt-12 text-center md:hidden">
          <Link to="/shop" className="text-[12px] uppercase tracking-luxe underline underline-offset-4">
            View all pieces
          </Link>
        </div>
      </section>

      {/* Editorial — Our Philosophy */}
      <section className="relative">
        <div className="relative mx-auto max-w-7xl px-6 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <motion.div {...fadeUp} transition={{ duration: 0.7 }}>
              <p className="text-[11px] uppercase tracking-luxe text-muted-foreground">Our Philosophy</p>
              <h2 className="mt-5 font-display text-4xl font-medium leading-tight md:text-5xl">
                The suit is never <span className="italic">just</span> a suit.
              </h2>
              <p className="mt-6 max-w-md leading-relaxed text-foreground/70">
                Every Corporate Aura piece begins with a question: how should
                she feel at 9 a.m., walking into the room that matters? We
                answer in chocolate and cream — sharp shoulders, honest fabrics,
                silhouettes that never shout.
              </p>
              <Link
                to="/about"
                className="mt-8 inline-flex items-center gap-2 text-[12px] uppercase tracking-luxe border-b border-foreground/30 pb-1 transition-colors hover:border-foreground"
              >
                Read our story <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8 }}
              className="relative"
            >
              {/* Use brand photo instead of AI editorial */}
              <ParallaxImage
                src={brand4}
                alt="Woman in a burgundy blouse and pink trousers"
                className="relative aspect-[16/10] w-full"
                width={1600}
                height={1000}
              />
              <img
                src={logoAsset}
                alt="The Corporate Aura monogram"
                className="absolute -bottom-8 -left-8 hidden h-28 w-28 rounded-sm shadow-xl lg:block"
                loading="lazy"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-24 lg:px-10 lg:py-32">
        <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-center font-display text-4xl font-medium md:text-5xl">
          Shop by <span className="italic">mood</span>
        </motion.h2>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: "Tailoring",       category: "Tailoring",       fallback: brand1 },
            { label: "Dresses",         category: "Dresses",         fallback: brand2 },
            { label: "Blouses & Knits", category: "Blouses & Knits", fallback: brand3 },
            { label: "Outerwear",       category: "Outerwear",       fallback: brand5 },
            { label: "Shoes",           category: "Shoes",           fallback: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&h=1067&fit=crop&crop=center&q=80" },
            { label: "Bags",            category: "Bags",            fallback: brand5 },
          ].map((c, i) => {
            const img = products.find((p) => p.category === c.category)?.image ?? c.fallback;
            return (
              <motion.div
                key={c.category}
                {...fadeUp}
                transition={{ duration: 0.6, delay: i * 0.08 }}
              >
                <Link
                  to={`/shop?category=${encodeURIComponent(c.category)}`}
                  className="group relative block overflow-hidden"
                >
                  <ParallaxImage
                    src={img as string}
                    alt={c.label}
                    className="relative aspect-[3/4] w-full"
                  />
                  <div className="absolute inset-0 bg-foreground/20 transition-colors group-hover:bg-foreground/30" />
                  <span className="absolute inset-x-0 bottom-6 text-center font-display text-2xl text-primary-foreground">
                    {c.label}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
