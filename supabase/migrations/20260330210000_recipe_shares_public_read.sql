-- Allow anyone with the share id to read the recipe payload (public one-pager).

drop policy if exists "Authenticated can read recipe shares" on public.recipe_shares;

create policy "Anyone can read recipe shares"
  on public.recipe_shares for select
  to anon, authenticated
  using (true);
