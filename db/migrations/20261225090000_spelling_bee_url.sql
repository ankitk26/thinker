-- Data migration: fix the Spelling Bee link. The NYT serves the puzzle at
-- /puzzles/spelling-bee; the seeded catalog row (20261222093000) points at
-- /games/spelling-bee, which is not the right page.
UPDATE catalog_games SET url = 'https://www.nytimes.com/puzzles/spelling-bee' WHERE name = 'Spelling Bee';
