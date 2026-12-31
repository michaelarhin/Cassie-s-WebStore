// Supabase Edge Function: verify-payment
// Verifies a Paystack transaction and returns the payment status.
// JWT verification is disabled so the frontend anon key can call this.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAYSTACK_SECRET = Deno.env.get("PAYSTACK_SECRET_KEY")!;
const SUPABASE_URL    = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_KEY    = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const reference = body.reference ?? body.trxref;

    if (!reference) {
      return new Response(
        JSON.stringify({ error: "Missing reference" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify with Paystack
    const verifyRes  = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { "Authorization": `Bearer ${PAYSTACK_SECRET}` },
    });
    const verifyData = await verifyRes.json();

    const paymentStatus = verifyData?.data?.status ?? "failed";
    const orderId = verifyData?.data?.metadata?.order_id
      ?? verifyData?.data?.metadata?.custom_fields?.[0]?.value
      ?? null;

    const paidAmount = (verifyData?.data?.amount ?? 0) / 100;

    // If confirmed, update the order using service role key
    if (paymentStatus === "success" && orderId) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
      await supabase
        .from("orders")
        .update({
          status:             "confirmed",
          paystack_reference: reference,
          paid_at:            new Date().toISOString(),
          paid_amount:        paidAmount,
        })
        .eq("id", orderId)
        .eq("status", "pending");
    }

    return new Response(
      JSON.stringify({
        payment_status: paymentStatus,
        order_id:       orderId,
        paid_amount:    paidAmount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err), payment_status: "failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
