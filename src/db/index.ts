/*
    *  ---------------------------------------------  *
    *  -----  index.ts  --  /src/db/index.ts  -----  *
    *  ---------------------------------------------  *
 */

import { getSecret } from "astro:env/server";
import { neon } from "@neondatabase/serverless";
import { PrismaNeonHTTP } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client/wasm";


/** - `cliente prisma reutilizado entre requests` */
let prismaClient: PrismaClient | undefined;



/**
 * -------------------------------------
 * -----  `createPrismaClient()`  -----
 * -------------------------------------
 * - Crea el cliente de Prisma con la URL de Neon leída en runtime.
 */
const createPrismaClient = (): PrismaClient => {

    /** - `cadena de conexion a Neon leída como secreto de runtime` */
    const connectionString = getSecret("DATABASE_URL");

    //  -----  si falta el secreto, cortar antes de conectar  -----
    if (!connectionString) {
        //  -----  avisar que DATABASE_URL no está disponible  -----
        throw new Error("DATABASE_URL is not set");
    }

    /** - `cliente http de Neon para el runtime de Cloudflare` */
    const sql = neon(connectionString);

    /** - `adaptador de Prisma sobre el driver serverless de Neon` */
    const adapter = new PrismaNeonHTTP(sql);

    //  -----  devolver el cliente de Prisma ya conectado al adaptador  -----
    return new PrismaClient({ adapter });
};



/**
 * ----------------------------------
 * -----  `getPrismaClient()`  -----
 * ----------------------------------
 * - Devuelve el cliente de Prisma y lo crea la primera vez que se usa.
 */
const getPrismaClient = (): PrismaClient => {

    //  -----  si todavía no hay cliente, crearlo con el secreto de runtime  -----
    if (!prismaClient) {
        //  -----  guardar el cliente para reutilizarlo  -----
        prismaClient = createPrismaClient();
    }

    //  -----  devolver el cliente ya inicializado  -----
    return prismaClient;
};



/**
 * ----------------------
 * -----  `prisma`  -----
 * ----------------------
 * - Cliente perezoso: las consultas existentes siguen usando `prisma.post` y `prisma.client`.
 */
export const prisma = new Proxy({} as PrismaClient, {

    //  -----  resolver cada propiedad contra el cliente real  -----
    get: (_target, property, receiver) => {

        /** - `cliente prisma listo para consultar` */
        const client = getPrismaClient();

        /** - `valor de la propiedad pedida en el cliente` */
        const value = Reflect.get(client, property, receiver);

        //  -----  si la propiedad es un método, ligarlo al cliente  -----
        if (typeof value === "function") {
            //  -----  devolver el método ligado al cliente  -----
            return value.bind(client);
        }

        //  -----  devolver el valor de la propiedad  -----
        return value;
    },
});
