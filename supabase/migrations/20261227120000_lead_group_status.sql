-- Lead WhatsApp button-e kokhon click korlo ar group-e kokhon join holo. Purono data bodlay na.
alter table academy.leads
  add column if not exists clicked_at timestamptz,
  add column if not exists joined_at timestamptz;
