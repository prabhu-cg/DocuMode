-- The tree index leads with design_system_id, so it does not serve this foreign key.
create index doc_pages_parent_fk_idx on public.doc_pages (parent_id, design_system_id);
