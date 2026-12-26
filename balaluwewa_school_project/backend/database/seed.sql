-- =====================================================================
-- A/ Balaluwewa Muslim Maha Vidhyalayam — Sample PostgreSQL Seed Data
-- Run via `npm run db:init` (hashes passwords cleanly in database/init.js)
-- =====================================================================

-- Grades 1 to 13 Classes
INSERT INTO grades_classes (grade, section, stream, room_number) VALUES
  (1,  'A', 'Primary',           'P-01'),
  (2,  'A', 'Primary',           'P-02'),
  (3,  'A', 'Primary',           'P-03'),
  (4,  'A', 'Primary',           'P-04'),
  (5,  'A', 'Primary (Schol.)',  'P-05'),
  (6,  'A', 'Junior Secondary',  'J-01'),
  (7,  'A', 'Junior Secondary',  'J-02'),
  (8,  'A', 'Junior Secondary',  'J-03'),
  (9,  'A', 'Junior Secondary',  'J-04'),
  (10, 'A', 'Senior (O/L)',      'S-01'),
  (11, 'A', 'Senior (O/L)',      'S-02'),
  (12, 'A', 'A/L Arts & Com.',   'AL-01'),
  (13, 'A', 'A/L Science & Com.','AL-02')
ON CONFLICT (grade, section) DO NOTHING;

-- Events: Special Functions, Annual Sports Meet, Announcements
INSERT INTO events (title, category, event_date, venue, description, featured, created_by) VALUES
  ('Annual Inter-House Sports Meet 2026', 'sports', '2026-03-18', 'Main School Ground', 'A vibrant day of track & field events, march-past parades, and house relays celebrating teamwork and sportsmanship across Grades 1–13.', TRUE, 'Principal Office'),
  ('Annual Prize Giving & Excellence Ceremony', 'function', '2026-07-24', 'School Main Hall', 'Honoring top performers in Grade 5 Scholarship, G.C.E. O/L, G.C.E. A/L, Quran recital, and co-curricular leadership.', TRUE, 'Principal Office'),
  ('Meelad-un-Nabi Cultural Day', 'function', '2026-09-05', 'Auditorium Courtyard', 'Qira''ath, nasheed, essay competitions, and community gathering led by students and teachers.', TRUE, 'Principal Office'),
  ('Term 2 Examination Timetable Released', 'announcement', '2026-08-10', 'All Classrooms (Grades 1–13)', 'Term 2 assessments begin on 17 August. Students are requested to bring valid school IDs and required stationery.', FALSE, 'Principal Office'),
  ('Parent–Teacher Academic Review Day', 'announcement', '2026-08-29', 'Respective Grade Rooms', 'Parents of Grades 1–13 are warmly invited to discuss Term 2 progress reports with class teachers from 8:30 AM to 12:30 PM.', FALSE, 'Principal Office'),
  ('District Cricket & Netball Qualifiers', 'sports', '2026-10-12', 'Balaluwewa Ground', 'Under-17 Cricket and Under-19 Netball squads represent A/ Balaluwewa Muslim Maha Vidhyalayam at the zonal championship.', FALSE, 'Sports Department')
ON CONFLICT DO NOTHING;
