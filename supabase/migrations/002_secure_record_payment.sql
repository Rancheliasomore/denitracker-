alter table public.customers
  add constraint customers_id_business_id_key unique (id, business_id);

alter table public.debts
  add constraint debts_id_business_customer_key unique (id, business_id, customer_id),
  add constraint debts_customer_business_fkey
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict;

alter table public.payments
  add constraint payments_customer_business_fkey
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  add constraint payments_debt_business_customer_fkey
    foreign key (debt_id, business_id, customer_id)
    references public.debts(id, business_id, customer_id)
    on delete restrict;

alter table public.reminders
  add constraint reminders_customer_business_fkey
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade;

create or replace function public.record_payment(
  p_debt_id bigint,
  p_amount integer,
  p_method text,
  p_date date,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_debt public.debts%rowtype;
begin
  select * into v_debt
  from public.debts
  where id = p_debt_id
  for update;

  if not found then
    raise exception 'Debt not found';
  end if;

  if not exists (
    select 1 from public.businesses
    where id = v_debt.business_id and owner_id = auth.uid()
  ) then
    raise exception 'Not authorized';
  end if;

  if p_amount is null or p_amount <= 0 or v_debt.amount_paid + p_amount > v_debt.original_amount then
    raise exception 'Invalid payment amount';
  end if;

  insert into public.payments(business_id, customer_id, debt_id, amount, method, payment_date, notes)
  values (v_debt.business_id, v_debt.customer_id, p_debt_id, p_amount, p_method, p_date, p_notes);

  update public.debts
  set amount_paid = v_debt.amount_paid + p_amount
  where id = p_debt_id;
end;
$$;

revoke all on function public.record_payment(bigint, integer, text, date, text) from public, anon;
grant execute on function public.record_payment(bigint, integer, text, date, text) to authenticated;
