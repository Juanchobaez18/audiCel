# AuditPro RF

Prototipo web de revisoría fiscal y auditoría multiempresa para Colombia.

## Requisitos

- Node.js 20.19+ o 22.12+
- Docker Desktop para PostgreSQL local, o una instancia PostgreSQL compatible

## Configuración local

```powershell
npm install
Copy-Item .env.example .env
docker compose up -d
```

Antes de iniciar la app, cambia `JWT_SECRET` en `.env` por una clave aleatoria de al menos 32 caracteres. La API crea el esquema e inicializa las empresas de demostración al arrancar.

```powershell
npm run dev
```

La aplicación web estará en `http://localhost:5173`; Express escucha en `http://localhost:3001`. Vite reenvía las peticiones `/api` al backend.
pgAdmin estará en `http://localhost:5050`; usa `PGADMIN_DEFAULT_EMAIL` y `PGADMIN_DEFAULT_PASSWORD` de `.env`. Para registrar PostgreSQL en pgAdmin, usa el host `db`, puerto `5432`, base de datos `auditpro`, usuario `auditpro` y la contraseña definida en `docker-compose.yml`.

## Uso del prototipo

Inicia sesión con una cuenta que tenga el rol de auditor. El auditor puede crear empresas manualmente; no hay registro ni acceso para clientes. Las empresas ficticias precargadas son solo datos de demostración.

Desde una empresa, abre **Documentos del expediente** para seleccionar una categoría y cargar varios archivos. Se permiten PDF, Excel, CSV, Word, TXT e imágenes PNG/JPG, con un máximo de 25 MB por archivo. El contenido binario se guarda en PostgreSQL y el auditor puede listar y descargar los documentos.

El prototipo no extrae cifras de los archivos. En **Balances y cédulas sumarias**, agrega rubros e ingresa el código PUC, el nombre de la cuenta y los saldos de 2025 y 2026; la variación se calcula automáticamente y los cambios se guardan en PostgreSQL. También puedes registrar procedimientos, notas y hallazgos. Las cifras de balances y los dictámenes de las empresas de demostración son ejemplos; los balances de empresas nuevas empiezan vacíos. No uses este prototipo para información confidencial ni lo expongas a Internet: requiere una revisión de seguridad antes de cualquier uso productivo.

Los expedientes (hallazgos, riesgos, materialidad y notas) también se guardan en PostgreSQL. La sesión usa una cookie HttpOnly y SameSite Strict. Las migraciones se aplican al arrancar la API.

## Migraciones y comandos

```powershell
npm run db:migrate
npm run start:api
npm run lint
npm run build
npm test
```

`npm run db:migrate` y `npm run start:api` requieren que PostgreSQL esté disponible y que `.env` tenga `DATABASE_URL` y `JWT_SECRET`.
