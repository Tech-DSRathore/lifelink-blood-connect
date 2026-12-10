-- =====================================================================
-- LifeLink Blood Connect — database schema
-- Run this whole file ONCE in Supabase: Dashboard → SQL Editor → New query → Run
-- =====================================================================

-- ---------- PROFILES (one row per user, created automatically on sign-up)
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  user_type     text not null default 'individual' check (user_type in ('individual','hospital')),
  full_name     text not null default '',
  phone         text,
  blood_group   text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  address       text,
  city          text,
  age           int check (age is null or (age between 16 and 100)),
  last_donation date,
  is_available  boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------- BLOOD REQUESTS
create table if not exists public.blood_requests (
  id            uuid primary key default gen_random_uuid(),
  requester_id  uuid not null references public.profiles(id) on delete cascade,
  patient_name  text not null,
  blood_group   text not null check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  units         int  not null check (units between 1 and 20),
  location      text not null,
  contact_phone text,
  is_emergency  boolean not null default false,
  status        text not null default 'pending' check (status in ('pending','fulfilled','cancelled')),
  created_at    timestamptz not null default now()
);

-- ---------- BLOOD DONATION CAMPS
create table if not exists public.camps (
  id            uuid primary key default gen_random_uuid(),
  organizer_id  uuid not null references public.profiles(id) on delete cascade,
  name          text not null,
  camp_date     date not null,
  time_slot     text not null,
  venue         text not null,
  city          text,
  capacity      int  not null check (capacity > 0),
  description   text,
  created_at    timestamptz not null default now()
);

create table if not exists public.camp_registrations (
  camp_id    uuid not null references public.camps(id) on delete cascade,
  donor_id   uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (camp_id, donor_id)
);

-- ---------- HOSPITAL BLOOD BANK INVENTORY
create table if not exists public.inventory (
  hospital_id uuid not null references public.profiles(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  units       int  not null default 0 check (units >= 0),
  updated_at  timestamptz not null default now(),
  primary key (hospital_id, blood_group)
);

create table if not exists public.distributions (
  id           uuid primary key default gen_random_uuid(),
  hospital_id  uuid not null references public.profiles(id) on delete cascade,
  patient_name text not null,
  blood_group  text not null,
  units        int  not null check (units > 0),
  created_at   timestamptz not null default now()
);

-- =====================================================================
-- Helper: is the logged-in user a hospital?
-- =====================================================================
create or replace function public.is_hospital()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and user_type = 'hospital');
$$;

-- =====================================================================
-- Auto-create profile (and empty inventory for hospitals) on sign-up
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_type text := coalesce(new.raw_user_meta_data->>'user_type', 'individual');
  v_bg   text := nullif(new.raw_user_meta_data->>'blood_group', '');
begin
  if v_type not in ('individual','hospital') then v_type := 'individual'; end if;
  if v_bg not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then v_bg := null; end if;

  insert into public.profiles (id, user_type, full_name, phone, blood_group, address, city)
  values (
    new.id, v_type,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    case when v_type = 'individual' then v_bg else null end,
    new.raw_user_meta_data->>'address',
    new.raw_user_meta_data->>'city'
  );

  if v_type = 'hospital' then
    insert into public.inventory (hospital_id, blood_group, units)
    select new.id, g, 0 from unnest(array['A+','A-','B+','B-','AB+','AB-','O+','O-']) g;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Is there still room in a camp (and is it not in the past)?
create or replace function public.camp_has_space(p_camp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.camps c
    where c.id = p_camp and c.camp_date >= current_date
      and (select count(*) from public.camp_registrations r where r.camp_id = c.id) < c.capacity);
$$;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles           enable row level security;
alter table public.blood_requests     enable row level security;
alter table public.camps              enable row level security;
alter table public.camp_registrations enable row level security;
alter table public.inventory          enable row level security;
alter table public.distributions      enable row level security;

-- profiles: you can only read/update your own row (others are found via search functions below)
drop policy if exists "own profile read"   on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile read"   on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- users may not switch themselves between individual and hospital
create or replace function public.lock_user_type()
returns trigger language plpgsql as $$
begin new.user_type := old.user_type; return new; end; $$;
drop trigger if exists profiles_lock_user_type on public.profiles;
create trigger profiles_lock_user_type before update on public.profiles
  for each row execute function public.lock_user_type();

-- blood_requests: owner manages own; hospitals can see and fulfil all
drop policy if exists "requests read"   on public.blood_requests;
drop policy if exists "requests insert" on public.blood_requests;
drop policy if exists "requests update" on public.blood_requests;
create policy "requests read"   on public.blood_requests for select using (requester_id = auth.uid() or public.is_hospital());
create policy "requests insert" on public.blood_requests for insert with check (requester_id = auth.uid());
create policy "requests update" on public.blood_requests for update using (requester_id = auth.uid() or public.is_hospital());

-- camps: anyone can view; only hospitals create; organizer edits/deletes
drop policy if exists "camps read"   on public.camps;
drop policy if exists "camps insert" on public.camps;
drop policy if exists "camps modify" on public.camps;
drop policy if exists "camps delete" on public.camps;
create policy "camps read"   on public.camps for select using (true);
create policy "camps insert" on public.camps for insert with check (organizer_id = auth.uid() and public.is_hospital());
create policy "camps modify" on public.camps for update using (organizer_id = auth.uid());
create policy "camps delete" on public.camps for delete using (organizer_id = auth.uid());

-- camp_registrations: donor sees/manages own; organizer sees registrations for their camps
drop policy if exists "reg read"   on public.camp_registrations;
drop policy if exists "reg insert" on public.camp_registrations;
drop policy if exists "reg delete" on public.camp_registrations;
create policy "reg read" on public.camp_registrations for select using (
  donor_id = auth.uid() or exists (select 1 from public.camps c where c.id = camp_id and c.organizer_id = auth.uid()));
create policy "reg insert" on public.camp_registrations for insert with check (donor_id = auth.uid() and public.camp_has_space(camp_id));
create policy "reg delete" on public.camp_registrations for delete using (donor_id = auth.uid());

-- inventory: hospital manages own stock (public stock search is via function below)
drop policy if exists "inv read"   on public.inventory;
drop policy if exists "inv update" on public.inventory;
create policy "inv read"   on public.inventory for select using (hospital_id = auth.uid());
create policy "inv update" on public.inventory for update using (hospital_id = auth.uid());

drop policy if exists "dist read" on public.distributions;
create policy "dist read" on public.distributions for select using (hospital_id = auth.uid());

-- =====================================================================
-- FUNCTIONS used by the app
-- =====================================================================

-- Which donor groups can give to a recipient group
create or replace function public.compatible_donors(p_group text)
returns text[] language sql immutable as $$
  select case p_group
    when 'O-'  then array['O-']
    when 'O+'  then array['O+','O-']
    when 'A-'  then array['A-','O-']
    when 'A+'  then array['A+','A-','O+','O-']
    when 'B-'  then array['B-','O-']
    when 'B+'  then array['B+','B-','O+','O-']
    when 'AB-' then array['AB-','A-','B-','O-']
    when 'AB+' then array['AB+','AB-','A+','A-','B+','B-','O+','O-']
    else array[]::text[] end;
$$;

-- Find available, eligible donors (only name, group, city, phone are exposed)
create or replace function public.search_donors(p_group text, p_city text default null)
returns table (id uuid, full_name text, blood_group text, city text, phone text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.blood_group, p.city, p.phone
  from public.profiles p
  where auth.uid() is not null
    and p.user_type = 'individual'
    and p.is_available
    and p.id <> auth.uid()
    and p.blood_group = any(public.compatible_donors(p_group))
    and (p.last_donation is null or p.last_donation <= current_date - 90)
    and (coalesce(p_city,'') = '' or p.city ilike '%' || p_city || '%' or p.address ilike '%' || p_city || '%')
  order by (p.blood_group = p_group) desc, p.full_name
  limit 50;
$$;

-- Find hospitals/blood banks holding compatible stock
create or replace function public.search_blood_banks(p_group text, p_city text default null)
returns table (hospital_id uuid, hospital_name text, city text, address text, phone text, blood_group text, units int)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.city, p.address, p.phone, i.blood_group, i.units
  from public.inventory i join public.profiles p on p.id = i.hospital_id
  where auth.uid() is not null
    and i.units > 0
    and i.blood_group = any(public.compatible_donors(p_group))
    and (coalesce(p_city,'') = '' or p.city ilike '%' || p_city || '%' or p.address ilike '%' || p_city || '%')
  order by (i.blood_group = p_group) desc, i.units desc
  limit 50;
$$;

-- Atomically issue blood from a hospital's own stock
create or replace function public.distribute_blood(p_patient text, p_group text, p_units int)
returns int language plpgsql security definer set search_path = public as $$
declare v_left int;
begin
  if not public.is_hospital() then raise exception 'Only hospitals can distribute blood'; end if;
  if p_units is null or p_units < 1 then raise exception 'Units must be at least 1'; end if;
  update public.inventory set units = units - p_units, updated_at = now()
   where hospital_id = auth.uid() and blood_group = p_group and units >= p_units
   returning units into v_left;
  if v_left is null then raise exception 'Not enough % units in stock', p_group; end if;
  insert into public.distributions (hospital_id, patient_name, blood_group, units)
  values (auth.uid(), p_patient, p_group, p_units);
  return v_left;
end;
$$;

-- Registration counts per camp (public, counts only — no donor details)
create or replace function public.camp_registration_counts()
returns table (camp_id uuid, registered bigint)
language sql stable security definer set search_path = public as $$
  select camp_id, count(*) from public.camp_registrations group by camp_id;
$$;

grant execute on function public.search_donors(text, text)        to authenticated;
grant execute on function public.search_blood_banks(text, text)   to authenticated;
grant execute on function public.distribute_blood(text, text, int) to authenticated;
grant execute on function public.camp_registration_counts()       to anon, authenticated;
