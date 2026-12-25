-- The English of the works that are on the page. Each is known by its row's clip, which is its own. A work
-- the owner has since given another video is left as it is: its English is written in the dashboard.
UPDATE "works" SET "title_en" = "words"."title_en", "description_en" = "words"."description_en", "updated_at" = CURRENT_TIMESTAMP
FROM (VALUES
  ('znw6vda6ntywlnibxbvd', 'Photography course', 'Education. Bayt Al-Talib.'),
  ('spfvxbztuktdv4f91uoa', 'Pharmacy course', 'Education. Bayt Al-Talib.'),
  ('cr26d6a6q9ehtififuah', 'Who brought the sweets?', 'Sweets. With Bidaya.'),
  ('brj9jwff4ocqfxkg9hsn', 'Arabic Language Day', 'Event coverage. Bayt Al-Talib.'),
  ('zf0iumkvf3trlebpljpb', 'Not just cargo', 'Security. With Bidaya.'),
  ('cczlbtnsysezfnyxgbxc', 'New Year perfumes', 'Perfume. With Vivid Pulse.'),
  ('s4abvogm85iel6myaw72', 'The gap', 'Education. Al Waha Center.'),
  ('svfohrlcah8oruvkudiu', 'Free workshop', 'Bidaya Creative Solutions.'),
  ('yzlcnifidve6kqjd1454', 'Logo intro', 'Real estate consulting.'),
  ('cvku2pushpm0h3g7ybvn', 'A look that suits your step', 'Shoes, for in-store screens. With Vivid Pulse.'),
  ('awrtskvy9kkoqrcz7agq', 'Four stores, four fields', 'Marketing. Bidaya Creative Solutions.'),
  ('tuh0vqghdmrqdz0m93ds', 'For every taste', 'Shoes, for in-store screens. With Vivid Pulse.'),
  ('re74yxlgpw5zt8b6ay29', 'Kunafa?!', 'Education. Al Waha Center.'),
  ('hu5vik4afb0gkrjbbsjv', 'A journey to the Kingdom of Light', 'Novel trailer. Bayt Al-Talib.'),
  ('uetfqnnayxv1zux9f3du', 'The two neighbors', 'Education. Al Waha Center.'),
  ('mqqbbcq8cxssq5xblbmw', 'For one student only', 'Education. Al Waha Center.'),
  ('pqrfxv7592shelfexzzp', 'Stairs of books', 'Education. Al Waha Center.'),
  ('lxkmlmqaeklcrieqwqhe', 'The rehearsal', 'Education. Al Waha Center.'),
  ('nrldmsouhpqj4ufhm1cf', 'Exam season offer', 'Education. Al Waha Center.'),
  ('nduyaeaqftul203uxkf8', 'A talk about math', 'Education. Al Waha Center.'),
  ('mzdx2iujpwojhr0pvjxw', 'Breaking news 2', 'Bidaya Creative Solutions.'),
  ('zejnktx4up6mo5ishcdh', '5 New Year offers', 'Restaurant. With Bidaya.'),
  ('s98co1kbji0mksgb1tno', 'Breaking news 1', 'Bidaya Creative Solutions.')
) AS "words" ("clip", "title_en", "description_en")
WHERE "works"."clip_url" LIKE '%/portfolio/videos/' || "words"."clip" || '.mp4';
