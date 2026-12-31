-- RPC function that the frontend can call with the anon key
-- to confirm an order after Paystack payment succeeds.
-- Uses SECURITY DEFINER so it runs with elevated privileges.

create or replace function public.confirm_order(
  p_order_id        uuid,
  p_reference       text,
  p_paid_amount     numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
  set
    status              = 'confirmed',
    paystack_reference  = p_reference,
    paid_at             = now(),
    paid_amount         = p_paid_amount
  where id = p_order_id
    and status = 'pending';
end;
$$;

-- Grant execute to the anon role so the frontend can call it
grant execute on function public.confirm_order(uuid, text, numeric) to anon;
