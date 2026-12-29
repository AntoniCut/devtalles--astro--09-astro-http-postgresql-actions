/*
    *  -----------------------------------------------------------------  *
    *  -----  [slug].ts  --  /src/pages/api/posts/likes/[slug].ts  -----  *
    *  -----------------------------------------------------------------  *
 */

import type { APIRoute } from "astro";
import { prisma } from "@/src/db";
import { jsonResponse, parseJsonBody } from "@/src/helpers/http";


/** - `modo ssr: los likes se leen y escriben en PostgreSQL en cada request` */
export const prerender = false;

/**
 * -------------------------------------------------
 * -----  `incrementPostLikes(postId, likes)`  -----
 * -------------------------------------------------
 * - Incrementa los likes de un post en PostgreSQL y crea la fila si no existe.
 */
const incrementPostLikes = async (postId: string, likes: number): Promise<void> => {

    /** - `fila actual del post` */
    const current = await prisma.post.findUnique({
        where: { id: postId },
    });

    //  -----  si el post no existe, crear la fila con los likes recibidos  -----
    if (!current) {
        //  -----  crear la fila del post  -----
        await prisma.post.create({
            data: {
                id: postId,
                title: "Post not found",
                likes,
            },
        });

        //  -----  salir después de crear la fila  -----
        return;
    }

    //  -----  guardar los likes actualizados  -----
    await prisma.post.update({
        where: { id: postId },
        data: {
            likes: current.likes + likes,
        },
    });
};



/**
 * -------------------------------
 * -----  `GET({ params })`  -----
 * -------------------------------
 * - Lee los likes de la tabla post por slug.
 */
export const GET: APIRoute = async ({ params }) => {

    /** - `slug del post pedido en la url` */
    const postId = params.slug ?? "";

    /** - `fila del post en PostgreSQL` */
    const post = await prisma.post.findUnique({
        where: { id: postId },
    });

    //  -----  si el post no existe, devolver una fila vacía  -----
    if (!post) {
        //  -----  devolver la fila vacía  -----
        return jsonResponse({
            id: postId,
            title: "Post not found",
            likes: 0,
        });
    }

    //  -----  devolver los likes del post  -----
    return jsonResponse(post);
};



/**
 * -----------------------------------------
 * -----  `POST({ params, request })`  -----
 * -----------------------------------------
 * - Crea el post en PostgreSQL si no existe e incrementa los likes.
 */
export const POST: APIRoute = async ({ params, request }) => {

    /** - `slug del post pedido en la url` */
    const postId = params.slug ?? "";

    /** - `parsear el body de la request` */
    const body = await parseJsonBody(request);

    //  -----  si el body no es válido, devolver un error 400  -----
    if (body instanceof Response) {
        //  -----  devolver el error del body  -----
        return body;
    }

    /** - `likes a sumar; cero si el body no los trae` */
    const likes = typeof body.likes === "number" ? body.likes : 0;

    //  -----  sumar los likes en PostgreSQL  -----
    await incrementPostLikes(postId, likes);

    //  -----  confirmar el incremento  -----
    return jsonResponse({ ok: true });
};



/**
 * ----------------------------------------
 * -----  `PUT({ params, request })`  -----
 * ----------------------------------------
 * - Incrementa los likes. Lo usa el contador del post.
 */
export const PUT: APIRoute = async ({ params, request }) => {

    /** - `slug del post pedido en la url` */
    const postId = params.slug ?? "";

    /** - `parsear el body de la request` */
    const body = await parseJsonBody(request);

    //  -----  si el body no es válido, devolver un error 400  -----
    if (body instanceof Response) {
        //  -----  devolver el error del body  -----
        return body;
    }

    /** - `likes a sumar; cero si el body no los trae` */
    const likes = typeof body.likes === "number" ? body.likes : 0;

    //  -----  sumar los likes en PostgreSQL  -----
    await incrementPostLikes(postId, likes);

    //  -----  confirmar el incremento  -----
    return jsonResponse({ ok: true });
};
