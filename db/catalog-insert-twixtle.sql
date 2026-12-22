-- Promote a shared catalog entry to curated. Upserts by the unique name, so
-- an existing row (and every games.catalog_game_id link pointing at it)
-- keeps its id. Run against the target database with:
--   void db execute [--remote] --file db/catalog-insert-twixtle.sql
INSERT INTO catalog_games (id, name, url, description, icon, curated, category)
VALUES (
  lower(hex(randomblob(16))),
  'Twixtle',
  'https://twixtle.games/',
  'A free daily word puzzle: transform the start word into the end word in exactly four moves — anagram, verb, homophone and compound, each used once. A new puzzle every day.',
  'https://twixtle.games/apple-touch-icon.png?v=20260706',
  1,
  'word'
)
ON CONFLICT (name) DO UPDATE SET
  url = excluded.url,
  description = excluded.description,
  icon = excluded.icon,
  curated = 1,
  category = excluded.category;
