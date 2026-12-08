-- Optional: Enable automatic minute-by-minute iPhone Web Push for scheduled_time tasks
-- 1. Enable pg_cron & pg_net extensions in Supabase Dashboard -> Integrations
-- 2. Store your project's secret key in Supabase Vault:
--    select vault.create_secret('sb_secret_YOUR_KEY', 'secret_key');
-- 3. Replace YOUR_PROJECT_REF and run this once in SQL Editor:

select cron.schedule(
  'lock-tf-in-minute-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/cron-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'secret_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
