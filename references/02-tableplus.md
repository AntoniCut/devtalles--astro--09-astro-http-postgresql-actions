# TablePlus con Neon (clase 18-06)

[TablePlus](https://tableplus.com/) es un cliente gráfico de bases de datos. El curso lo usa para conectarse a Neon, crear la tabla `client` y mirar filas. No es obligatorio: la consola de Neon (SQL Editor y Tables) hace lo mismo. En este equipo TablePlus ya está abierto.

Documentación: [TablePlus overview](https://docs.tableplus.com/), [Connections](https://tableplus.com/docs/gui-tools/manage-connections), [Connect a GUI to Neon](https://neon.com/docs/connect/connect-postgres-gui), [Connection errors / SNI](https://neon.com/docs/connect/connection-errors).

**Prerequisito:** [Neon: PostgreSQL en la nube](./01-neon-postgresql-nube.md) — base `astro-http-db` y cadena de **tu** proyecto.

## Ruta rápida

1. En Neon: **Connect** → base `astro-http-db` → driver PostgreSQL. Anotá host, usuario, password y nombre de base. No pegues secretos en markdown ni en git.
2. TablePlus → **+** → **PostgreSQL** → **Create**.
3. Completá el formulario (tabla de abajo). SSL: **REQUIRED** (Neon rechaza conexiones sin TLS).
4. **Test**. Si está en verde, **Connect**.
5. Creá `client` (clic derecho → New → Table) y guardá con **Ctrl+S** / **Cmd+S**.
6. En Neon Console → **Tables**, confirmá que `client` existe en `astro-http-db`.

## Campos de la conexión

Nombre local de este entorno: `astro-http-db-postgresql`. El nombre es solo una etiqueta.

| Campo TablePlus | Valor |
| --------------- | ----- |
| Name | El que quieras, p. ej. `astro-http-db-postgresql`. |
| Host/Socket | Host de Neon: lo que va después de `@` y antes de `/` en la cadena. Puede llevar `-pooler`. |
| Port | `5432`. |
| User | Rol de Neon (`…_owner`). |
| Password | Password de Neon. En macOS, TablePlus puede guardarlo en Keychain. |
| Database | `astro-http-db`. |
| SSL mode | `REQUIRED` como mínimo. `VERIFY-FULL` verifica también el certificado. |

También podés importar la URL: clic derecho → **Import Connection** → **From URL**.

Descarga Linux: [tableplus.com/linux](https://tableplus.com/linux).

## Linux y SNI

Neon enruta por **SNI** (el nombre del host TLS). Según [Neon: GUI apps](https://neon.com/docs/connect/connect-postgres-gui), TablePlus tiene SNI en macOS (build 436+) y Windows (build 202+). **En Linux, Neon indica que TablePlus todavía no soporta SNI.**

Si ves:

```text
ERROR: Endpoint ID is not specified.
```

usá el workaround B de Neon: en **Database**, en lugar de solo el nombre, poné (valores ficticios):

```text
dbname=astro-http-db options=endpoint=ep-cool-darkness-123456
```

El `endpoint` es el primer tramo del hostname (`ep-…`), **sin** `-pooler` y **sin** el resto del dominio. Si tu TablePlus en Linux ya conecta solo con `astro-http-db`, no hace falta el workaround.

No pongas `endpoint=…;PASSWORD` en el campo password salvo que el cliente no envíe SNI: si SNI sí funciona, Neon interpreta todo el campo como password y falla la autenticación.

## Crear `client` y confirmar el commit

Esquema del vídeo: [tabla `client`](./01-neon-postgresql-nube.md#tabla-client-clase-18-06).

1. Schema `public`.
2. Tabla `client` (singular).
3. `id` UUID, no nulo. Default SQL: `gen_random_uuid()` **sin** comillas.
4. Resto de columnas según el vídeo.
5. **Ctrl+S** / **Cmd+S** y revisá el SQL que TablePlus va a ejecutar.
6. Si el log muestra **ROLLBACK**, la tabla **no** existe aunque el GUI haya mostrado un intento.

En una sesión anterior de este repo, TablePlus armó `DEFAULT 'gen_random_uuid()'` como texto. Postgres lo rechazó, cada `CREATE` terminó en rollback y Neon no tenía la tabla. El SQL Editor de Neon es el respaldo fiable para ver el error real.

## Si TablePlus no muestra el error

En Linux (AppImage) un fallo de SQL puede disparar en la terminal de TablePlus líneas `sql_helper_postgres_error_pos` / `_result_ != NULL`. Eso es un bug del cliente al pintar el error, no el mensaje de Postgres.

Cuando el GUI calle:

1. Abrí **SQL Editor** en Neon, misma branch y base `astro-http-db`.
2. Ejecutá el mismo SQL.
3. Leé el error de Postgres ahí.

## Checklist

- [ ] Conexión a `astro-http-db`, no a `reviews-database`.
- [ ] SSL en REQUIRED (o VERIFY-FULL).
- [ ] **Test** en verde y **Connect**.
- [ ] En Linux, si aparece `Endpoint ID is not specified`, aplicado el workaround del Database.
- [ ] `client` visible en TablePlus **y** en Neon Tables.
- [ ] Ninguna password copiada a `references/` ni a git.

## Siguiente paso

Clase **18-07**: [Prisma y PostgreSQL con Astro](./03-prisma-postgresql-astro.md).
