import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { formatPrice, type Product } from "@/data/products";

/** Returns true if every size across every variant has 0 stock, or stock is not configured */
function isFullyOutOfStock(product: Product): boolean {
  if (!product.variants?.length) return false;
  return product.variants.every((v) => {
    const stock = v.stock ?? {};
    if (Object.keys(stock).length === 0) return true; // not configured = out of stock
    return Object.values(stock).every((qty) => qty === 0);
  });
}

export default function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const [hovered, setHovered] = useState(false);

  const primaryImg    = product.image;
  const secondaryImg  = product.images?.[1] ?? null;
  const showSecondary = hovered && !!secondaryImg;
  const soldOut       = isFullyOutOfStock(product);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.08, ease: "easeOut" }}
    >
      <Link
        to={`/product/${product.slug}`}
        className="group block"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="relative overflow-hidden bg-muted">

          {/* Primary image */}
          <img
            src={primaryImg}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover"
            style={{
              transition: "opacity 0.5s ease, transform 0.7s ease",
              opacity: showSecondary ? 0 : soldOut ? 0.55 : 1,
              transform: hovered && !secondaryImg && !soldOut ? "scale(1.04)" : "scale(1)",
            }}
            loading="lazy"
            width={1024}
            height={1280}
          />

          {/* Secondary image on hover */}
          {secondaryImg && !soldOut && (
            <AnimatePresence>
              {showSecondary && (
                <motion.img
                  key="secondary"
                  src={secondaryImg}
                  alt={`${product.name} — alternate view`}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.03 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className="absolute inset-0 aspect-[4/5] w-full object-cover"
                  loading="lazy"
                  width={1024}
                  height={1280}
                />
              )}
            </AnimatePresence>
          )}

          {/* Out of stock overlay */}
          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50">
              <span className="border border-foreground/30 bg-background/80 px-4 py-1.5 text-[11px] uppercase tracking-luxe text-foreground/70 backdrop-blur-sm">
                Out of Stock
              </span>
            </div>
          )}

          {/* "View Piece" bar */}
          {!soldOut && (
            <div className="absolute inset-x-0 bottom-0 translate-y-full bg-card/95 py-3 text-center text-[11px] uppercase tracking-luxe transition-transform duration-300 group-hover:translate-y-0">
              View Piece
            </div>
          )}

          {/* Image dot indicators */}
          {product.images && product.images.length > 1 && !soldOut && (
            <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              {product.images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    (showSecondary ? 1 : 0) === i
                      ? "w-4 bg-primary-foreground"
                      : "w-1 bg-primary-foreground/50"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <h3 className={`font-display text-lg leading-tight ${soldOut ? "text-muted-foreground" : ""}`}>
              {product.name}
            </h3>
            <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted-foreground">
              {soldOut ? "Out of stock" : product.color}
            </p>
          </div>
          <span className={`text-sm tracking-wide ${soldOut ? "text-muted-foreground line-through" : ""}`}>
            {formatPrice(product.price)}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
