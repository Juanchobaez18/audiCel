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

Antes de iniciar la app, cambia `JWT_SECRET` en `.env` por una clave aleatoria de al menos 32 caracteres. La API aplica las migraciones al arrancar y no crea empresas de demostración. La migración 003 elimina las tres empresas de ejemplo y sus expedientes/documentos asociados; conserva las demás empresas y cuentas.

```powershell
npm run dev
```

La aplicación web estará en `http://localhost:5173`; Express escucha en `http://localhost:3001`. Vite reenvía las peticiones `/api` al backend.
pgAdmin estará en `http://localhost:5050`; usa `PGADMIN_DEFAULT_EMAIL` y `PGADMIN_DEFAULT_PASSWORD` de `.env`. Para registrar PostgreSQL en pgAdmin, usa el host `db`, puerto `5432`, base de datos `auditpro`, usuario `auditpro` y la contraseña definida en `docker-compose.yml`.

## Uso del prototipo

Inicia sesión con la cuenta del auditor. El auditor puede crear empresas manualmente; no hay portal de acceso para clientes. Las cuentas nuevas no reciben permisos de auditor.

Desde una empresa, abre **Documentos del expediente** para seleccionar una categoría y cargar varios archivos. Se permiten PDF, Excel, CSV, Word, TXT e imágenes PNG/JPG, con un máximo de 25 MB por archivo. El contenido binario se guarda en PostgreSQL y el auditor puede listar y descargar los documentos.

El prototipo no extrae cifras de los archivos. En **Balances y cédulas sumarias**, agrega cuentas y registra importes mensuales en pesos colombianos: movimientos del mes para ingresos, costos y gastos, y saldos al cierre para activos, pasivos y patrimonio. Clasifica cada cuenta para incluirla en los estados. **Informes financieros** prepara borradores mensuales o anuales del estado de resultados, situación financiera, flujos de efectivo (estimación indirecta), cambios en el patrimonio, notas y anexos, y hallazgos de control interno. Puedes imprimirlos o guardarlos como PDF desde el navegador. Los vacíos se tratan como cero en algunos cálculos y se señalan para revisión; valida las cifras, saldos de apertura, clasificación y conciliaciones antes de presentar cualquier informe.

También puedes registrar procedimientos, notas y hallazgos. Las empresas y sus cuentas empiezan vacías y sin clasificar. No uses este prototipo para información confidencial ni lo expongas a Internet: requiere una revisión de seguridad antes de cualquier uso productivo.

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
