# Neon: PostgreSQL en la nube (clase 18-06)

Neon es Postgres gestionado: el cómputo y el almacenamiento van separados, hay ramas (branches) y el cómputo puede ir a **scale to zero** cuando no hay consultas. En este proyecto Neon guarda los datos del CRUD de clientes. Prisma entra en la clase 18-07.

Documentación: [Neon Docs](https://neon.com/docs), [Connect from any app](https://neon.com/docs/connect/connect-from-any-app), [Connect securely](https://neon.com/docs/connect/connect-securely).

**Este repo usa la base `astro-http-db` dentro del proyecto Neon `astro-demos`.** La base `reviews-database` y la tabla `Place` pertenecen a `08-reviews-app`. No las mezcles: un `prisma db pull` sobre `reviews-database` importaría `Place`.

## Ruta rápida

1. Entrá a [Neon Console](https://console.neon.tech/) (GitHub u otro proveedor). El plan Free alcanza para el curso.
2. Abrí el proyecto `astro-demos` (o el tuyo). Región cercana; este entorno usa `eu-central-1`.
3. Confirmá que existe la base **`astro-http-db`**. Si no está: en el proyecto, creá una base nueva con ese nombre. Host, usuario y password son los mismos; cambia el nombre de la base.
4. **Connect** → driver **PostgreSQL** (todavía no Prisma). Copiá la cadena de **tu** proyecto. No uses la del vídeo: el instructor la borra después de grabar.
5. Guardá la cadena en `.env` en la raíz del repo. `.env` ya está en `.gitignore`. No subas secretos.
6. Conectá TablePlus como en [TablePlus y Neon](./02-tableplus.md) y creá la tabla `client`.

## Cuenta, proyecto y base

| Tema | Qué hacer |
| ---- | --------- |
| Registro | [neon.tech](https://neon.tech/) → Sign up / Log in. No pide tarjeta en el plan del curso. |
| Proyecto | En el vídeo se llama `astro-demos`. Un proyecto puede tener varias bases. |
| Base de este repo | `astro-http-db`. |
| Base del 08 | `reviews-database` (tabla `Place`). Dejala intacta. |
| Consola | SQL Editor, Tables y Connect viven en la consola. El curso trabaja el día a día desde TablePlus. |

## Cadenas de conexión

La URL tiene esta forma (valores ficticios):

```text
postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require&channel_binding=require
```

| Parte | De dónde sale |
| ----- | ------------- |
| `USER` | Rol de Neon, suele terminar en `_owner`. |
| `PASSWORD` | Lo que Neon muestra en Connect (View password). |
| `HOST` | Todo lo que va después de `@` y antes de `/`. |
| `DBNAME` | `astro-http-db` en este proyecto. |

| Uso | Cadena | Notas |
| --- | ------ | ----- |
| App / runtime | Host con **`-pooler`** | Variable típica: `DATABASE_URL`. |
| Prisma CLI (`db pull`, migraciones) | Host **sin** `-pooler` | Neon suele llamarla `DATABASE_URL_UNPOOLED`. El pooler (PgBouncer) no sirve para esas operaciones de sesión. |
| TablePlus | El host pooled o el directo | Puerto `5432`. SSL obligatorio. |

Ejemplo de forma:

```bash
# Aplicación (pooler)
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxx-pooler.region.aws.neon.tech/astro-http-db?sslmode=require&channel_binding=require"

# Prisma CLI (directa, sin -pooler)
DATABASE_URL_UNPOOLED="postgresql://USER:PASSWORD@ep-xxx.region.aws.neon.tech/astro-http-db?sslmode=require&channel_binding=require"
```

Neon **exige SSL/TLS**. Las cadenas del modal ya traen `sslmode=require`. Guía: [Elegir cadena pooled o directa](https://neon.com/docs/connect/choose-connection), [Prisma migrations on Neon](https://neon.com/docs/guides/prisma-migrations).

## Tabla `client` (clase 18-06)

El curso crea la tabla desde TablePlus, en singular: `client`.

| Columna | Tipo | Notas del vídeo |
| ------- | ---- | ---------------- |
| `id` | `uuid` | PK, no nulo. El curso prefiere UUID frente a `serial`. |
| `name` | `varchar` | No nulo. |
| `age` | entero | Demo de CRUD; default `0` si lo dejás así. |
| `is_active` | `bool` | No nulo; default `true`. |

Para persistir el cambio en TablePlus: **Ctrl+S** / **Cmd+S**. El cambio ocurre en Neon, no en un archivo local.

Default de UUID en SQL (sin comillas):

```sql
DEFAULT gen_random_uuid()
```

Si el GUI guarda `DEFAULT 'gen_random_uuid()'` **con comillas**, Postgres lo rechaza y TablePlus puede hacer **ROLLBACK**. La tabla no queda creada. Revisá el SQL generado antes de confirmar.

La API de este repo (`src/pages/api/clients/`) todavía usa clientes **en memoria** con `id` numérico. Conectar Prisma a `client` es trabajo de clases posteriores a 18-07.

## Scale to zero

Si el cómputo está **Idle**, la primera conexión (consola, TablePlus o la app) lo despierta y puede tardar unos segundos. TablePlus, por defecto, hace ping cada 30 segundos (**Keep connection alive**), y eso puede impedir el scale to zero mientras la conexión sigue abierta. Detalle: [Scale to zero](https://neon.com/docs/introduction/scale-to-zero).

## Checklist (18-06)

- [ ] Proyecto Neon abierto (`astro-demos` o el tuyo).
- [ ] Base `astro-http-db` creada y seleccionada en Connect.
- [ ] Cadena PostgreSQL copiada a `.env` (placeholders en cualquier archivo que sí vaya a git).
- [ ] TablePlus conectado a esa base, no a `reviews-database`.
- [ ] Tabla `client` visible en Neon **Tables** y en TablePlus.
- [ ] Ningún secreto en git.

## Siguiente paso

[TablePlus y Neon](./02-tableplus.md) para la conexión local. Después, clase **18-07**: [Prisma y PostgreSQL con Astro](./03-prisma-postgresql-astro.md).
