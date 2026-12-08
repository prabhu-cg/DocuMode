-- DocuMode signs people in by emailed link only, but Supabase's API still accepts password
-- sign-ups. Anyone could register another person's address with a password; if the real owner
-- then clicked that confirmation email, the password kept working. So no password is stored.
--
-- Before ever offering password sign-in, replace this with a design that handles that case.

create or replace function private.discard_password() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.encrypted_password := '';
  return new;
end $$;

create trigger discard_password
  before insert or update of encrypted_password on auth.users
  for each row execute function private.discard_password();

-- Remove any password stored before this rule existed.
update auth.users set encrypted_password = '' where coalesce(encrypted_password, '') <> '';
