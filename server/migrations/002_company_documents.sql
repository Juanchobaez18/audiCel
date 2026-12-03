CREATE UNIQUE INDEX IF NOT EXISTS companies_nit_unique
  ON companies (lower(nit));

CREATE TABLE IF NOT EXISTS company_documents (
  id UUID PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  original_filename TEXT NOT NULL CHECK (char_length(original_filename) BETWEEN 1 AND 255),
  category TEXT NOT NULL CHECK (category IN ('Contabilidad', 'Estados financieros', 'Tributario', 'Soportes', 'Societario', 'Otros')),
  content_type TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0 AND file_size <= 26214400),
  content BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS company_documents_company_created_idx
  ON company_documents (company_id, created_at DESC);
