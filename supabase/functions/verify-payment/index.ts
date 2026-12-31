// Supabase Edge Function: verify-payment
// Called by the frontend callback page to check a Paystack transaction status.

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
    const { reference, trxref } = await req.json();
    const refToVerify = reference ?? trxref;

    if (!refToVerify) {
      return new Response(
        JSON.stringify({ error: "Missing reference" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    // Try verifying with the reference we got
    const verifyRes  = await fetch(`https://api.paystack.co/transaction/verify/${refToVerify}`, {
      headers: { "Authorization": `Bearer ${PAYSTACK_SECRET}` },
    });
    const verifyData = await verifyRes.json();

    const paymentStatus = verifyData?.data?.status ?? "failed";

    // Try to get order_id from Paystack metadata first
    let orderId = verifyData?.data?.metadata?.order_id
      ?? verifyData?.data?.metadata?.custom_fields?.[0]?.value;

    // If not in metadata, look up order in DB by paystack_reference
    // Paystack may return trxref which differs from our stored reference
    if (!orderId) {
      // Try matching our stored reference (TCA-XXXX format in the reference field)
      const { data: orderByRef } = await supabase
        .from("orders")
        .select("id")
        .eq("paystack_reference", refToVerify)
        .maybeSingle();

      if (orderByRef) {
        orderId = orderByRef.id;
      } else if (trxref && trxref !== reference) {
        // Try the other reference
        const { data: orderByTrx } = await supabase
          .from("orders")
          .select("id")
          .eq("paystack_reference", trxref)
          .maybeSingle();
        if (orderByTrx) orderId = orderByTrx.id;
      }
    }

    // If still no orderId, search by amount + email as last resort
    if (!orderId && verifyData?.data?.customer?.email) {
      const amountGhs = (verifyData.data.amount ?? 0) / 100;
      const { data: orderByEmail } = await supabase
        .from("orders")
        .select("id")
        .eq("email", verifyData.data.customer.email)
        .eq("total", amountGhs)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (orderByEmail) orderId = orderByEmail.id;
    }

    if (paymentStatus === "success") {
      if (orderId) {
        await supabase
          .from("orders")
          .update({
            status:             "confirmed",
            paystack_reference: refToVerify,
            paid_at:            new Date().toISOString(),
            paid_amount:        (verifyData.data.amount ?? 0) / 100,
          })
          .eq("id", orderId);
      }
    } else if (paymentStatus !== "success") {
      if (orderId) {
        await supabase
          .from("orders")
          .update({ status: "cancelled" })
          .eq("id", orderId)
          .eq("status", "pending");
      }
    }

    return new Response(
      JSON.stringify({ payment_status: paymentStatus, order_id: orderId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
