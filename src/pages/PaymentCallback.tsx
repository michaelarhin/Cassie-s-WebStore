import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, X, Loader2, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/data/products";
import type { Order } from "@/lib/supabase";

type Status = "loading" | "success" | "cancelled" | "failed";

const SUPABASE_URL  = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const WA_NUMBER     = "233594908430";

function buildWhatsAppMessage(order: Order, ref: string): string {
  const items = (order.items as unknown as Array<{
    product_name: string; color?: string; size: string; qty: number; line_total: number;
  }>);

  const itemLines = items.map((i) =>
    `• ${i.product_name} (${i.color ? i.color + ", " : ""}${i.size}) × ${i.qty} — ${formatPrice(i.line_total)}`
  ).join("\n");

  const address = [
    order.address_line1,
    order.address_line2,
    order.city,
    order.region,
    order.country,
  ].filter(Boolean).join(", ");

  return encodeURIComponent(
    `🛍️ *New Order — The Corporate Aura*\n\n` +
    `*Order Ref:* #${ref}\n` +
    `*Customer:* ${order.first_name} ${order.last_name}\n` +
    `*Email:* ${order.email}\n` +
    `*Phone:* ${order.phone || "Not provided"}\n\n` +
    `*📦 Delivery Address:*\n${address}\n\n` +
    `*🛒 Items:*\n${itemLines}\n\n` +
    `*Total Paid:* ${formatPrice(order.total)}\n\n` +
    `✅ Payment confirmed. Please prepare for shipment.`
  );
}

// Verify payment directly with Paystack via their API
async function checkPaystackStatus(reference: string): Promise<{
  status: string;
  orderId: string | null;
  amount: number;
}> {
  // Use Supabase Edge Function as a proxy to avoid CORS
  const res = await fetch(`${SUPABASE_URL}/functions/v1/verify-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SUPABASE_ANON}`,
      "apikey": SUPABASE_ANON,
    },
    body: JSON.stringify({ reference }),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return {
    status:  data.payment_status ?? "failed",
    orderId: data.order_id ?? null,
    amount:  data.paid_amount ?? 0,
  };
}

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();
  const { clearCart }  = useCart();
  const [status,   setStatus]   = useState<Status>("loading");
  const [orderRef, setOrderRef] = useState<string>("");
  const [waUrl,    setWaUrl]    = useState<string>("");

  useEffect(() => {
    const reference = searchParams.get("reference") ?? searchParams.get("trxref");
    if (!reference) { setStatus("cancelled"); return; }

    const verify = async () => {
      // Poll up to 10 times with delays — MoMo confirms asynchronously
      const delays = [2000, 3000, 4000, 5000, 5000, 5000, 5000, 5000, 5000, 5000];

      for (let i = 0; i < delays.length; i++) {
        await new Promise((r) => setTimeout(r, delays[i]));

        try {
          const { status: pStatus, orderId, amount } = await checkPaystackStatus(reference);

          if (pStatus === "success" && orderId) {
            // Confirm the order via RPC (bypasses RLS)
            await supabase.rpc("confirm_order", {
              p_order_id:    orderId,
              p_reference:   reference,
              p_paid_amount: amount,
            });

            const ref = orderId.split("-")[0].toUpperCase();
            setOrderRef(ref);
            clearCart();

            // Fetch order for WhatsApp message
            const { data: order } = await supabase
              .from("orders")
              .select("*")
              .eq("id", orderId)
              .single();

            if (order) {
              setWaUrl(`https://wa.me/${WA_NUMBER}?text=${buildWhatsAppMessage(order as Order, ref)}`);
            }

            setStatus("success");
            return;
          }

          // Explicitly abandoned/cancelled — stop retrying
          if (pStatus === "abandoned" || pStatus === "cancelled") {
            setStatus("cancelled");
            return;
          }

          // Still pending — keep polling

        } catch {
          // Keep retrying on error
        }
      }

      // Exhausted all attempts
      setStatus("failed");
    };

    verify();
  }, [searchParams, clearCart]);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (status === "loading") {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Confirming your payment…</p>
        <p className="text-xs text-muted-foreground/60">Please wait — this can take up to 30 seconds for Mobile Money</p>
      </div>
    );
  }

  // ── Cancelled ──────────────────────────────────────────────────────────────
  if (status === "cancelled") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 16 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-muted text-muted-foreground"
        >
          <X className="h-8 w-8" strokeWidth={1.5} />
        </motion.div>
        <h1 className="mt-8 font-display text-4xl font-medium">Payment cancelled</h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-foreground/70">
          You cancelled the payment. Nothing was charged.
        </p>
        <div className="mt-10 flex gap-4">
          <Link to="/checkout" className="border border-foreground px-8 py-3 text-[12px] uppercase tracking-luxe transition-colors hover:bg-foreground hover:text-background">
            Try again
          </Link>
          <Link to="/shop" className="bg-primary px-8 py-3 text-[12px] uppercase tracking-luxe text-primary-foreground transition-opacity hover:opacity-90">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  // ── Failed ─────────────────────────────────────────────────────────────────
  if (status === "failed") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 16 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
        >
          <X className="h-8 w-8" strokeWidth={1.5} />
        </motion.div>
        <h1 className="mt-8 font-display text-4xl font-medium">Payment unsuccessful</h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-foreground/70">
          Your payment could not be verified. If you were charged, please contact us at{" "}
          <a href="mailto:thecorperateaura@gmail.com" className="text-foreground underline">
            thecorperateaura@gmail.com
          </a>{" "}
          and we will sort it out immediately.
        </p>
        <div className="mt-10 flex gap-4">
          <Link to="/checkout" className="border border-foreground px-8 py-3 text-[12px] uppercase tracking-luxe transition-colors hover:bg-foreground hover:text-background">
            Try again
          </Link>
          <Link to="/shop" className="bg-primary px-8 py-3 text-[12px] uppercase tracking-luxe text-primary-foreground transition-opacity hover:opacity-90">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  // ── Success ────────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 16 }}
        className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground"
      >
        <Check className="h-8 w-8" strokeWidth={1.5} />
      </motion.div>
      <h1 className="mt-8 font-display text-4xl font-medium">Payment received.</h1>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-foreground/70">
        Your order is confirmed. Your pieces will be pressed, wrapped, and on their way.
      </p>
      {orderRef && (
        <p className="mt-3 text-xs text-foreground/40">Order ref: #{orderRef}</p>
      )}

      {waUrl && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-8 w-full rounded border border-[#25D366]/30 bg-[#25D366]/5 p-5 text-left"
        >
          <p className="text-sm font-medium text-foreground">📦 Notify us for delivery</p>
          <p className="mt-1 text-sm text-foreground/60">
            Tap below to send your order and delivery details to our WhatsApp.
          </p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2.5 bg-[#25D366] px-6 py-3 text-[12px] uppercase tracking-luxe text-white transition-opacity hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
            Send delivery details via WhatsApp
          </a>
        </motion.div>
      )}

      <Link
        to="/shop"
        className="mt-6 bg-primary px-10 py-4 text-[12px] uppercase tracking-luxe text-primary-foreground transition-opacity hover:opacity-90"
      >
        Continue Shopping
      </Link>
    </div>
  );
}
