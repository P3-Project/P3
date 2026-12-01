-- Only the owner (MANAGER) logs in with a password. Stored as a BCrypt hash (60 characters),
-- never as plain text. NULL for waiters and kitchen staff, who log in with their staff number.
ALTER TABLE staff ADD COLUMN password_hash VARCHAR(100);