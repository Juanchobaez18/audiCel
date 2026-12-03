ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'owner'
  CHECK (role IN ('owner', 'auditor'));

UPDATE users
SET role = 'auditor'
WHERE lower(email) = 'auditor@prueba.com';

DELETE FROM companies
WHERE id IN ('inversiones-andinas', 'transportes-boyaca', 'clinica-del-valle');
