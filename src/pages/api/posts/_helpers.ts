/*
    *  ---------------------------------------------------------------  *
    *  -----  _helpers.ts  --  /src/pages/api/posts/_helpers.ts  -----  *
    *  ---------------------------------------------------------------  *
 */

import type { CollectionEntry } from "astro:content";
import { getEntry } from "astro:content";
import { errorResponse } from "@/src/helpers/http";


/**
 * -----------------------------------
 * -----  `getPostBySlug(slug)`  -----
 * -----------------------------------
 * `@async`
 * - Obtiene un post por slug o devuelve una respuesta de error.
 */
export const getPostBySlug = async (slug: string | undefined): Promise<CollectionEntry<"blog"> | Response> => {

    //  -----  si el slug no es definido, devolver un error 400  -----
    if (slug === undefined) {
        //  -----  responder que el slug es obligatorio  -----
        return errorResponse("Slug is required", 400);
    }

    /** - `obtener el post por slug` */
    const post = await getEntry("blog", slug);

    //  -----  si el post no existe, devolver un error 404  -----
    if (!post) {
        //  -----  responder que el post no existe  -----
        return errorResponse(`Post "${slug}" not found`, 404);
    }

    //  -----  devolver el post  -----
    return post;
};
