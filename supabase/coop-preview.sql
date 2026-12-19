-- Endast för det separata testprojektet för The Potato Game.
-- Rummet identifieras av en hemlig slumpad 192-bitars inbjudan i webbläsarens fragment.
-- Ingen publik kanal, inget rumregister och ingen ämneslista eller historik.
-- Policyn är behörighet genom inbjudningslänken, inte ett konto eller ägarskap.
-- För ett framtida beständigt/offentligt läge: skapa riktiga rum och medlemskap.
drop policy if exists "Potato preview read broadcast" on realtime.messages;
drop policy if exists "Potato preview send broadcast" on realtime.messages;
create policy "Potato preview read broadcast" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) ~ '^potato-coop:[a-f0-9]{48}$');
create policy "Potato preview send broadcast" on realtime.messages for insert to authenticated
  with check (extension = 'broadcast' and (select realtime.topic()) ~ '^potato-coop:[a-f0-9]{48}$');
