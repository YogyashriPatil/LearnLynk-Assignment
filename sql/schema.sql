-- schema.sql
-- Run this in Supabase SQL editor (make sure uuid-ossp extension is enabled if needed)
create extension if not exists "uuid-ossp";

-- LEADS
create table if not exists leads (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  owner_id uuid null,
  stage text not null default 'new',
  name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_owner_id on leads(owner_id);
create index if not exists idx_leads_stage_created_at on leads(stage, created_at);

-- APPLICATIONS
create table if not exists applications (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  lead_id uuid not null references leads(id) on delete cascade,
  status text not null default 'pending',
  payment_request jsonb null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_lead_id on applications(lead_id);

-- TASKS
create table if not exists tasks (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null,
  related_id uuid not null references applications(id) on delete cascade,
  title text,
  type text not null,
  status text not null default 'pending',
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint task_type_chk check (type in ('call','email','review')),
  constraint tasks_due_at_after_created_at check (due_at >= created_at)
);

create index if not exists idx_tasks_due_at on tasks(due_at);

-- trigger to update updated_at on update
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_set_updated_at_leads on leads;
create trigger trg_set_updated_at_leads before update on leads
for each row execute procedure set_updated_at();

drop trigger if exists trg_set_updated_at_applications on applications;
create trigger trg_set_updated_at_applications before update on applications
for each row execute procedure set_updated_at();

drop trigger if exists trg_set_updated_at_tasks on tasks;
create trigger trg_set_updated_at_tasks before update on tasks
for each row execute procedure set_updated_at();
