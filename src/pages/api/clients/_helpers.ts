/*
    *  -----------------------------------------------------------------  *
    *  -----  _helpers.ts  --  /src/pages/api/clients/_helpers.ts  -----  *
    *  -----------------------------------------------------------------  *
 */

import { v4 as UUID } from "uuid";
import { prisma } from "@/src/db";
import { errorResponse } from "@/src/helpers/http";
import type { Client, ClientInput, ClientPatchInput } from "@/src/interfaces/types";


/** - `formato uuid de un id de cliente` */
const CLIENT_ID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * -----------------------------
 * -----  `toClient(row)`  -----
 * -----------------------------
 * - Convierte una fila de Prisma al cliente de la api.
 */
const toClient = (row: { id: string; name: string; age: number | null; is_active: boolean; }): Client => {

    //  -----  devolver el cliente con isActive en camelCase  -----
    return {
        id: row.id,
        name: row.name,
        age: row.age ?? 0,
        isActive: row.is_active,
    };
};



/**
 * ---------------------------------
 * -----  `parseClientId(id)`  -----
 * ---------------------------------
 * - Valida el uuid de la url o devuelve un error 400.
 */
export const parseClientId = (id: string | undefined): string | Response => {

    //  -----  si falta el id, devolver error 400  -----
    if (id === undefined) {
        //  -----  responder que el id es obligatorio  -----
        return errorResponse("Client id is required", 400);
    }

    //  -----  si el id no es un uuid, devolver error 400  -----
    if (!CLIENT_ID_PATTERN.test(id)) {
        //  -----  responder que el id no es válido  -----
        return errorResponse("Invalid client id", 400);
    }

    //  -----  devolver el id del cliente  -----
    return id;
};



/**
 * --------------------------------------
 * -----  `parseClientInput(body)`  -----
 * --------------------------------------
 * - Valida el body completo para crear o reemplazar un cliente.
 */
export const parseClientInput = (body: Record<string, unknown>): ClientInput | Response => {

    /** - `nombre, edad y estado recibidos en el body` */
    const { name, age, isActive } = body;

    //  -----  si el nombre no es un texto, devolver error 400  -----
    if (typeof name !== "string" || name.trim() === "") {
        //  -----  responder que el nombre es obligatorio  -----
        return errorResponse(
            "name is required and must be a non-empty string",
            400,
        );
    }

    //  -----  si la edad no es un entero positivo o cero, devolver error 400  -----
    if (typeof age !== "number" || !Number.isInteger(age) || age < 0) {
        //  -----  responder que la edad no es válida  -----
        return errorResponse(
            "age is required and must be a non-negative integer",
            400,
        );
    }

    //  -----  si isActive no es booleano, devolver error 400  -----
    if (typeof isActive !== "boolean") {
        //  -----  responder que isActive debe ser booleano  -----
        return errorResponse("isActive is required and must be a boolean", 400);
    }

    //  -----  devolver el cliente validado  -----
    return {
        name: name.trim(),
        age,
        isActive,
    };
};



/**
 * -------------------------------------------
 * -----  `parseClientPatchInput(body)`  -----
 * -------------------------------------------
 * - Valida el body parcial para actualizar un cliente.
 */
export const parseClientPatchInput = (body: Record<string, unknown>): ClientPatchInput | Response => {

    /**
     * ------------------------
     * -----  `patch {}`  -----
     * ------------------------
     * - `campos válidos que se van a actualizar`
     */
    const patch: ClientPatchInput = {};

    //  -----  si el body trae nombre, validarlo  -----
    if ("name" in body) {
        //  -----  si el nombre no es un texto, devolver error 400  -----
        if (typeof body.name !== "string" || body.name.trim() === "") {
            //  -----  responder que el nombre no es válido  -----
            return errorResponse("name must be a non-empty string", 400);
        }

        //  -----  guardar el nombre validado  -----
        patch.name = body.name.trim();
    }

    //  -----  si el body trae edad, validarla  -----
    if ("age" in body) {
        //  -----  si la edad no es un entero positivo o cero, devolver error 400  -----
        if (
            typeof body.age !== "number" ||
            !Number.isInteger(body.age) ||
            body.age < 0
        ) {
            //  -----  responder que la edad no es válida  -----
            return errorResponse("age must be a non-negative integer", 400);
        }

        //  -----  guardar la edad validada  -----
        patch.age = body.age;
    }

    //  -----  si el body trae isActive, validarlo  -----
    if ("isActive" in body) {
        //  -----  si isActive no es booleano, devolver error 400  -----
        if (typeof body.isActive !== "boolean") {
            //  -----  responder que isActive debe ser booleano  -----
            return errorResponse("isActive must be a boolean", 400);
        }

        //  -----  guardar el estado validado  -----
        patch.isActive = body.isActive;
    }

    //  -----  si no llega ningún campo, devolver error 400  -----
    if (Object.keys(patch).length === 0) {
        //  -----  responder que hace falta al menos un campo  -----
        return errorResponse("At least one field is required", 400);
    }

    //  -----  devolver los campos válidos  -----
    return patch;
};



/**
 * -----------------------------
 * -----  `listClients()`  -----
 * -----------------------------
 * `@async`
 * - Devuelve todos los clientes de PostgreSQL.
 */
export const listClients = async (): Promise<Client[]> => {

    //  -----  intentar leer los clientes  -----
    try {
        /** - `filas de la tabla client` */
        const rows = await prisma.client.findMany();

        //  -----  devolver los clientes mapeados  -----
        return rows.map(toClient);
    }

    catch (error) {
        //  -----  si la consulta falla, relanzar el error  -----
        //  -----  relanzar el error para que la ruta responda 500  -----
        throw error;
    }
};



/**
 * -----------------------------------
 * -----  `createClient(input)`  -----
 * -----------------------------------
 * `@async`
 * - Crea un cliente en PostgreSQL y le asigna un uuid.
 */
export const createClient = async (input: ClientInput): Promise<Client> => {

    //  -----  intentar crear el cliente  -----
    try {
        /** - `fila insertada en la tabla client` */
        const row = await prisma.client.create({
            data: {
                id: UUID(),
                name: input.name,
                age: input.age,
                is_active: input.isActive,
            },
        });

        //  -----  devolver el cliente creado  -----
        return toClient(row);
    }

    catch (error) {
        //  -----  si la inserción falla, relanzar el error  -----
        //  -----  relanzar el error para que la ruta responda 500  -----
        throw error;
    }
};



/**
 * ---------------------------------
 * -----  `getClientById(id)`  -----
 * ---------------------------------
 * `@async`
 * - Obtiene un cliente por id o devuelve una respuesta de error.
 */
export const getClientById = async (id: string): Promise<Client | Response> => {

    //  -----  intentar obtener el cliente  -----
    try {
        /** - `fila con ese id` */
        const row = await prisma.client.findUnique({
            where: { id },
        });

        //  -----  si no existe, devolver error 404  -----
        if (!row) {
            //  -----  responder que el cliente no existe  -----
            return errorResponse(`Client "${id}" not found`, 404);
        }

        //  -----  devolver el cliente encontrado  -----
        return toClient(row);
    }

    catch (error) {
        //  -----  si la consulta falla, relanzar el error  -----
        //  -----  si la consulta falla, devolver error 500  -----
        //  -----  responder que no se pudo obtener el cliente  -----
        return errorResponse("Could not get client", 500);
    }
};



/**
 * ----------------------------------------
 * -----  `replaceClient(id, input)`  -----
 * ----------------------------------------
 * `@async`
 * - Reemplaza por completo un cliente existente.
 */
export const replaceClient = async (id: string, input: ClientInput): Promise<Client | Response> => {

    /** - `cliente actual` */
    const current = await getClientById(id);

    //  -----  si no existe o la consulta falla, devolver el error  -----
    if (current instanceof Response) {
        //  -----  devolver el error del cliente  -----
        return current;
    }

    //  -----  intentar reemplazar el cliente  -----
    try {
        /** - `fila reemplazada en la tabla client` */
        const row = await prisma.client.update({
            where: { id },
            data: {
                name: input.name,
                age: input.age,
                is_active: input.isActive,
            },
        });

        //  -----  devolver el cliente reemplazado  -----
        return toClient(row);
    }

    catch (error) {
        //  -----  si la actualización falla, relanzar el error  -----
        //  -----  si la actualización falla, devolver error 500  -----
        //  -----  responder que no se pudo reemplazar el cliente  -----
        return errorResponse("Could not replace client", 500);
    }
};



/**
 * --------------------------------------
 * -----  `patchClient(id, patch)`  -----
 * --------------------------------------
 * `@async`
 * - Actualiza parcialmente un cliente existente.
 */
export const patchClient = async (id: string, patch: ClientPatchInput): Promise<Client | Response> => {

    /** - `cliente actual` */
    const current = await getClientById(id);

    //  -----  si no existe o la consulta falla, devolver el error  -----
    if (current instanceof Response) {
        //  -----  devolver el error del cliente  -----
        return current;
    }

    //  -----  intentar actualizar el cliente  -----
    try {
        /** - `fila actualizada en la tabla client` */
        const row = await prisma.client.update({
            where: { id },
            data: {
                name: patch.name,
                age: patch.age,
                is_active: patch.isActive,
            },
        });

        //  -----  devolver el cliente actualizado  -----
        return toClient(row);
    }

    catch {
        //  -----  si la actualización falla, relanzar el error  -----
        //  -----  si la actualización falla, devolver error 500  -----
        //  -----  responder que no se pudo actualizar el cliente  -----
        return errorResponse("Could not update client", 500);
    }
};



/**
 * --------------------------------
 * -----  `deleteClient(id)`  -----
 * --------------------------------
 * `@async`
 * - Elimina un cliente por id o devuelve un error 404.
 */
export const deleteClient = async (id: string): Promise<Client | Response> => {

    /** - `cliente actual` */
    const current = await getClientById(id);

    //  -----  si no existe o la consulta falla, devolver el error  -----
    if (current instanceof Response) {
        //  -----  devolver el error del cliente  -----
        return current;
    }

    //  -----  intentar eliminar el cliente  -----
    try {
        //  -----  borrar la fila de la tabla client  -----
        await prisma.client.delete({
            where: { id },
        });

        //  -----  devolver el cliente eliminado  -----
        return current;
    }

    catch {
        //  -----  si el borrado falla, devolver error 500  -----
        //  -----  responder que no se pudo eliminar el cliente  -----
        return errorResponse("Could not delete client", 500);
    }
};
