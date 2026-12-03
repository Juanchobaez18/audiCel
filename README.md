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

## Cuenta y datos

Regístrate desde la pantalla de acceso con una contraseña de mínimo 12 caracteres. Cada cuenta recibe espacios de trabajo independientes para las tres empresas ficticias de demostración. La sesión usa una cookie HttpOnly y SameSite Strict.

Los expedientes (hallazgos, riesgos, materialidad, notas, marcas y nombres de documentos) se guardan en PostgreSQL. La carga de archivos es solo una demostración: se persisten los nombres, no el contenido binario. El balance de prueba y los documentos del portal también son datos de demostración.

## Migraciones y comandos

```powershell
npm run db:migrate
npm run start:api
npm run lint
npm run build
npm test
```

`npm run db:migrate` y `npm run start:api` requieren que PostgreSQL esté disponible y que `.env` tenga `DATABASE_URL` y `JWT_SECRET`.
