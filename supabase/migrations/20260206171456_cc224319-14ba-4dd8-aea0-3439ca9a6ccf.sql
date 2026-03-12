
ALTER TABLE public.trades
ADD COLUMN entry_time time DEFAULT NULL,
ADD COLUMN exit_time time DEFAULT NULL;
