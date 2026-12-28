/*
    *  -----------------------------------------------------------  *
    *  -----  index.ts  --  /src/pages/api/clients/index.ts  -----  *
    *  -----------------------------------------------------------  *
 */

import type { APIRoute } from "astro";
import { createClient, listClients, parseClientInput } from "@/src/pages/api/clients/_helpers";
import { errorResponse, jsonResponse, parseJsonBody } from "@/src/helpers/http";


/** - `modo ssr: la colección se ejecuta en el servidor en cada request` */
export const prerender = false;

/**
 * ---------------------
 * -----  `GET()`  -----
 * ---------------------
 * `@async`
 * - Devuelve todos los clientes de PostgreSQL.
 */
export const GET: APIRoute = async () => {

    //  -----  intentar listar los clientes  -----
    try {
        /** - `clientes actuales` */
        const clients = await listClients();

        //  -----  devolver los clientes  -----
        return jsonResponse(clients);
    }

    catch {
        //  -----  si la consulta falla, devolver error 500  -----
        //  -----  responder que no se pudieron listar los clientes  -----
        return errorResponse("Could not list clients", 500);
    }
};



/**
 * ---------------------------------
 * -----  `POST({ request })`  -----
 * ---------------------------------
 * `@async`
 * - Crea un nuevo cliente en PostgreSQL.
 */
export const POST: APIRoute = async ({ request }) => {

    /** - `parsear el body de la request` */
    const body = await parseJsonBody(request);

    //  -----  si el body no es válido, devolver un error 400  -----
    if (body instanceof Response) {
        //  -----  devolver el error del body  -----
        return body;
    }

    /** - `parsear los datos del cliente` */
    const input = parseClientInput(body);

    //  -----  si los datos del cliente no son válidos, devolver un error 400  -----
    if (input instanceof Response) {
        //  -----  devolver el error de validación  -----
        return input;
    }

    //  -----  intentar crear el cliente  -----
    try {
        /** - `crear el cliente` */
        const created = await createClient(input);

        //  -----  devolver el cliente creado  -----
        return jsonResponse(created, 201);
    }

    catch {
        //  -----  si la inserción falla, devolver error 500  -----
        //  -----  responder que no se pudo crear el cliente  -----
        return errorResponse("Could not create client", 500);
    }
};
