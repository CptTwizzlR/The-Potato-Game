-- Lägg bara i en godkänd Supabase-instans avsedd för spelets kooperativa nättransport.
-- Kanalerna använder privat Realtime Broadcast; rummet väljs med en slumpad inbjudan.
-- Spelet verifierar avsändarens identitet separat. Ingen lagring av speldata i denna tabell.
drop policy if exists "Potato Game read broadcast" on realtime.messages;
drop policy if exists "Potato Game send broadcast" on realtime.messages;
create policy "Potato Game read broadcast" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) ~ '^potato-coop:[a-f0-9]{48}$');
create policy "Potato Game send broadcast" on realtime.messages for insert to authenticated
  with check (extension = 'broadcast' and (select realtime.topic()) ~ '^potato-coop:[a-f0-9]{48}$');
