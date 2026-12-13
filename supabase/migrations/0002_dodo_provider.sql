-- Allow Dodo Payments (merchant of record for international cards) as a payment provider.
alter table payment_orders drop constraint if exists payment_orders_provider_check;
alter table payment_orders add constraint payment_orders_provider_check check (provider in ('razorpay', 'sandbox', 'dodo'));
