/*
    *  -----------------------------------------------  *
    *  -----  http.ts  --  /src/helpers/http.ts  -----  *
    *  -----------------------------------------------  *
 */

/** - `cabeceras json para respuestas de la api` */
const JSON_HEADERS = {
    "Content-Type": "application/json",
};

/**
 * -----------------------------------
 * -----  `isJsonObject(value)`  -----
 * -----------------------------------
 * - Comprueba si el valor es un objeto json plano.
 */
const isJsonObject = (value: unknown): value is Record<string, unknown> => {

    //  -----  devolver si el valor es un objeto plano  -----
    return typeof value === "object" && value !== null && !Array.isArray(value);
};



/**
 * ------------------------------------------
 * -----  `jsonResponse(data, status)`  -----
 * ------------------------------------------
 * - Devuelve una respuesta json con el status indicado.
 */
export const jsonResponse = (data: unknown, status = 200): Response => {

    //  -----  devolver la respuesta json  -----
    return new Response(JSON.stringify(data), {
        status,
        headers: JSON_HEADERS,
    });
};



/**
 * ----------------------------------------------
 * -----  `errorResponse(message, status)`  -----
 * ----------------------------------------------
 * - Devuelve una respuesta json de error.
 */
export const errorResponse = (message: string, status: number): Response => {

    //  -----  devolver el error json  -----
    return jsonResponse({ error: message }, status);
};



/**
 * --------------------------------------
 * -----  `parseJsonBody(request)`  -----
 * --------------------------------------
 * `@async`
 * - Parsea el body json del request o devuelve un error 400.
 */
export const parseJsonBody = async (request: Request): Promise<Record<string, unknown> | Response> => {

    //  -----  intentar parsear el body json  -----
    try {
        /** - `body del request` */
        const body: unknown = await request.json();

        //  -----  si el body no es un objeto json plano, devolver un error 400  -----
        if (!isJsonObject(body)) {
            //  -----  responder que el body no es válido  -----
            return errorResponse("Invalid JSON body", 400);
        }

        //  -----  devolver el body parseado  -----
        return body;
    }

    catch {
        //  -----  si el parseo falla, devolver error 400  -----
        //  -----  responder que el body no es válido  -----
        return errorResponse("Invalid JSON body", 400);
    }
};
