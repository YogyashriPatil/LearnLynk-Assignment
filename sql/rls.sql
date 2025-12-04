-- rls.sql
-- Enable row level security on leads and create policies
-- Assumptions:
-- - auth.jwt() contains { role: 'admin' | 'counselor', sub: '<uid>' }
-- - user_teams(user_id, team_id) is a function or view that maps users to teams
-- - leads.owner_id is the counselor user id
-- - teams(team_id) exists and leads may have a team_id (optional)
-- Modify as per your DB schema for teams/user_teams.

-- Example helper function (optional)
-- create or replace view user_teams_view as select * from user_teams;

-- Enable RLS
alter table leads enable row level security;

-- Admins can select all
create policy "admins_can_select_all_leads" on leads
  for select
  using ( auth.jwt() ->> 'role' = 'admin' );

-- Counselors can select leads assigned to them OR assigned to their team.
-- This assumes a function user_teams(user_id, team_id) exists or a table user_teams(user_id, team_id)
create policy "counselor_select_assigned_or_team" on leads
  for select
  using (
    auth.jwt() ->> 'role' = 'counselor'
    and (
      owner_id = auth.uid()
      or exists (
        select 1 from user_teams ut
        where ut.user_id = auth.uid()
          and ut.team_id = (select team_id from teams where teams.id = leads.tenant_id limit 1)
      )
    )
  );

-- Combined select policy: allow if admin OR counselor policy satisfied
-- Note: Supabase evaluates all policies; above policies suffice if roles are set.

-- Insert policy: allow counselors to insert leads with owner_id = auth.uid()
create policy "counselor_insert_own" on leads
  for insert
  with check (
    auth.jwt() ->> 'role' = 'counselor'
    and owner_id = auth.uid()
  );

-- Admin insert
create policy "admin_insert" on leads
  for insert
  with check ( auth.jwt() ->> 'role' = 'admin' );
