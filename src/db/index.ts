/*
    *  ---------------------------------------------  *
    *  -----  index.ts  --  /src/db/index.ts  -----  *
    *  ---------------------------------------------  *
 */

import { neon } from "@neondatabase/serverless";
import { PrismaNeonHTTP } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client/wasm";


/** - `cadena de conexion a Neon` */
const connectionString = import.meta.env.DATABASE_URL;

/** - `cliente http de Neon para el runtime de Cloudflare` */
const sql = neon(connectionString);

/** - `adaptador de Prisma sobre el driver serverless de Neon` */
const adapter = new PrismaNeonHTTP(sql);

/** - `instancia exportada para consultas a Neon` */
export const prisma = new PrismaClient({ adapter });
