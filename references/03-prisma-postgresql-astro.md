# Prisma y PostgreSQL con Astro (clase 18-07)

[Prisma](https://www.prisma.io/) es un ORM para Node.js/TypeScript: el schema describe las tablas y el cliente generado (`prisma.client`, etc.) consulta sin escribir SQL a mano. En esta clase se **conecta** Astro a la base que ya está en Neon. El CRUD por endpoints viene después.

Material del curso:

- [Prisma](https://www.prisma.io/)
- Ejemplo oficial: [astro-starter `src/pages/db.ts`](https://github.com/prisma/prisma-examples/blob/latest/accelerate/astro-starter/src/pages/db.ts)
- Docs: [Introspection (`db pull`)](https://www.prisma.io/docs/orm/prisma-schema/introspection), [Neon + Prisma](https://neon.com/docs/guides/prisma)

**Prerequisito:** [Neon](./01-neon-postgresql-nube.md) y [TablePlus](./02-tableplus.md) — base `astro-http-db` con tabla `client`.

Esta guía documenta el flujo de la clase. En el repo, Prisma **5.22.0** ya está instalado (`prisma` + `@prisma/client`), con `prisma/schema.prisma`, `.env` local y el singleton en `src/db/index.ts`.

## Ruta rápida

1. En la raíz: `npx prisma init` (el curso usa `npx` para no instalar el CLI como dependencia fija). Con **pnpm**: `pnpm exec prisma init --datasource-provider postgresql`. En Node 24, Prisma 5.22.0 falla en `init` (`isError is not a function`); usá Node 22 LTS para ese comando. `prisma -v`, `db pull` y `generate` sí corren en Node 24.
2. En `prisma/schema.prisma`: `provider = "postgresql"` y `url = env("DATABASE_URL")`.
3. En `.env`, pegá la cadena de **tu** Neon (`astro-http-db`). El `prisma init` deja un ejemplo; tiene que ser Postgres, no SQLite.
4. Copiá `.env` → `.env.template` (o el nombre que uses) **sin** la cadena real, para que el archivo sí pueda ir a git.
5. `npx prisma db pull` — lee `client` en Neon y escribe el modelo.
6. Instalá el cliente: `pnpm add @prisma/client` y `npx prisma generate`.
7. Creá el singleton (abajo). El instructor pone el archivo en `database/index.ts`; el ejemplo de Prisma lo pone en `src/pages/db.ts`.
8. Cuando cambies la tabla en Neon: otra vez **`db pull`** y **`generate`**.

## Qué hace cada comando

| Paso | Comando | Efecto |
| ---- | ------- | ------ |
| Inicializar | `npx prisma init` | `prisma/schema.prisma` y `.env` con `DATABASE_URL`. |
| Introspección | `npx prisma db pull` | Trae tablas y columnas de Neon al schema. |
| Cliente runtime | `pnpm add @prisma/client` | Paquete que importa la app. |
| Generar | `npx prisma generate` | API tipada según el schema actual. |

Sin `generate`, el cliente no coincide con el schema. El curso prefiere cambiar la base (TablePlus o SQL) y volver a hacer `db pull`, en lugar de `prisma migrate`.

`db pull` sobre `reviews-database` traería `Place`. Por eso este proyecto usa `astro-http-db`.

## `schema.prisma` (forma esperada)

Tras `db pull` en este repo, el modelo quedó así (introspección real de `astro-http-db`; `id` no trajo default de base, y `name` tiene default `"DEFAULT"`):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model client {
  id        String  @id @db.Uuid
  name      String  @default("DEFAULT") @db.VarChar
  age       Int?    @default(0)
  is_active Boolean @default(true)
}
```

Prisma nombra el modelo como la tabla. El acceso en código sigue el nombre del modelo (`prisma.client`). Si `db pull` agrega `@map` / `@@map`, dejalos: conservan el nombre SQL.

## Variables de entorno

| Variable | Uso en 18-07 |
| -------- | ------------ |
| `DATABASE_URL` | Cadena que lee `schema.prisma`. En runtime, Neon recomienda el host **con** `-pooler`. |
| `DATABASE_URL_UNPOOLED` | Host **sin** `-pooler`. Prisma CLI la necesita para migraciones; para `db pull` usá también la directa si el pooler falla. |

Detalle pooled vs directa: [Neon: cadenas de conexión](./01-neon-postgresql-nube.md#cadenas-de-conexión).

`.env` no va a git (`.gitignore`). Un template sí, con placeholders:

```bash
# Cadena de tu proyecto Neon (Connect → PostgreSQL, base astro-http-db)
DATABASE_URL="postgresql://USER:PASSWORD@HOST/astro-http-db?sslmode=require"
```

Astro carga `.env` según [variables de entorno](https://docs.astro.build/en/guides/environment-variables/). Este proyecto despliega con `@astrojs/cloudflare`: en Cloudflare las variables se configuran en el entorno del Worker, no solo en el `.env` local.

## El ejemplo `db.ts` (Accelerate)

El enlace del curso apunta al starter de **Prisma Accelerate**, no a un Postgres directo. El archivo real hace esto:

```ts
import { PrismaClient } from '../../prisma/generated/client'
import { withAccelerate } from '@prisma/extension-accelerate'

const prismaClientSingleton = () => {
  return new PrismaClient({
    accelerateUrl: process.env.DATABASE_URL,
  }).$extends(withAccelerate())
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma
```

Qué conservar y qué no, según el vídeo:

| Pieza | En esta clase |
| ----- | ------------- |
| Singleton en `globalThis` | Sí: evita abrir un `PrismaClient` nuevo en cada recarga. |
| `withAccelerate()` y `accelerateUrl` | No: Accelerate es un servicio de pago; el instructor lo saca. |
| Archivo dentro de `src/pages/` | Mala idea: Astro trataría `db.ts` como ruta. Mejor `src/database/index.ts` o `src/db/index.ts`. |
| Import desde `@prisma/client` | Sí, después de `prisma generate`. El starter importa un cliente generado en otra ruta. |

Versión mínima alineada al curso (sin Accelerate):

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

Importá siempre el mismo módulo (`@/src/database` o la ruta que elijas). El frontmatter de `.astro` corre en el **servidor**: ahí es seguro usar Prisma. En clases siguientes se usa este objeto para insertar y leer `client`.

## Versiones actuales (fuera del vídeo)

Neon y Prisma, en guías de 2026, documentan **Prisma 7** con adapter (`@prisma/adapter-neon` o `@prisma/adapter-pg`) y `prisma.config.ts`. El vídeo de 18-07 usa el flujo clásico: `prisma init`, `url = env("DATABASE_URL")` y `new PrismaClient()`. Seguí el vídeo para la clase. Si más adelante instalás Prisma 7+, no copies a ciegas el schema de arriba: el `url` del datasource cambió de sitio.

`npx prisma` / `pnpm dlx prisma` sin pin puede resolver un major distinto al del curso. Si el init no coincide con esta guía, fijá la versión que pida la clase o actualizá esta nota.

## ORM en una frase

Un ORM traduce modelos en código a filas en Postgres: tipos, consultas parametrizadas y un solo estilo de acceso. El curso elige Prisma. Alternativas habituales: SQL directo, Drizzle, TypeORM.

## Checklist (18-07)

- [ ] `prisma/schema.prisma` con `postgresql` y `DATABASE_URL`.
- [ ] `.env` apunta a `astro-http-db`; `.env.template` sin secretos.
- [ ] `db pull` trajo `client` (y no `Place`).
- [ ] `@prisma/client` instalado y `prisma generate` sin errores.
- [ ] Singleton exportado fuera de `src/pages/`.
- [ ] Sin Accelerate, salvo que decidas pagarlo.
- [ ] `.env` fuera de git.

## Siguiente paso

Usar `prisma` desde los endpoints de `src/pages/api/clients/` para el CRUD contra Neon. Hasta entonces la API sigue en memoria.
