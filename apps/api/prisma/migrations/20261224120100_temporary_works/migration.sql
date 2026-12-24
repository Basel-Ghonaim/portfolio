-- Stand-ins, so the public page has something to show until the real works arrive. Each one plays a
-- file under /media/temp/, by which a later migration finds and deletes them.
INSERT INTO "works" ("title", "client", "sector", "description", "video_url", "cover_url", "width", "height", "position", "visible", "updated_at") VALUES
  ('عمل مؤقت 1', 'جهة مؤقتة', 'restaurant', 'وصف مؤقت.', '/media/temp/work-portrait.mp4', '/media/temp/work-portrait.jpg', 360, 640, 1, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 2', 'جهة مؤقتة', 'restaurant', NULL, '/media/temp/work-landscape.mp4', '/media/temp/work-landscape.jpg', 640, 360, 2, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 3', 'جهة مؤقتة', 'education', 'وصف مؤقت.', '/media/temp/work-portrait.mp4', '/media/temp/work-portrait.jpg', 360, 640, 3, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 4', NULL, 'education', NULL, '/media/temp/work-square.mp4', '/media/temp/work-square.jpg', 480, 480, 4, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 5', 'جهة مؤقتة', 'store', NULL, '/media/temp/work-portrait.mp4', '/media/temp/work-portrait.jpg', 360, 640, 5, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 6', NULL, 'store', 'وصف مؤقت.', '/media/temp/work-square.mp4', '/media/temp/work-square.jpg', 480, 480, 6, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 7', 'جهة مؤقتة', 'company', NULL, '/media/temp/work-landscape.mp4', '/media/temp/work-landscape.jpg', 640, 360, 7, true, CURRENT_TIMESTAMP),
  ('عمل مؤقت 8', 'جهة مؤقتة', 'company', 'وصف مؤقت.', '/media/temp/work-portrait.mp4', '/media/temp/work-portrait.jpg', 360, 640, 8, true, CURRENT_TIMESTAMP);
