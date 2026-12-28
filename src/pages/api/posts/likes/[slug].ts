/*
    *  -----------------------------------------------------------------  *
    *  -----  [slug].ts  --  /src/pages/api/posts/likes/[slug].ts  -----  *
    *  -----------------------------------------------------------------  *
 */

import type { APIRoute } from "astro";
import { jsonResponse, parseJsonBody } from "@/src/helpers/http";


/** - `modo ssr: los likes se leen y escriben en memoria en cada request` */
export const prerender = false;

/**
 * --------------------------------
 * -----  interface  -  `PostLikes`  -----
 * --------------------------------
 * - `fila de likes de un post mientras no hay persistencia`
 */
interface PostLikes {
    /** - `slug del post` */
    id: string;

    /** - `título de la fila` */
    title: string;

    /** - `cantidad de likes` */
    likes: number;
}

/** - `likes en memoria hasta conectar PostgreSQL` */
const likesBySlug = new Map<string, PostLikes>();

/**
 * -----------------------------------------
 * -----  `getOrCreatePostLikes(slug)`  -----
 * -----------------------------------------
 * - Devuelve la fila de likes o la crea con cero.
 */
const getOrCreatePostLikes = (slug: string): PostLikes => {

    /** - `fila actual del post` */
    const current = likesBySlug.get(slug);

    //  -----  si ya existe, devolverla  -----
    if (current) {
        //  -----  devolver la fila existente  -----
        return current;
    }

    /**
     * -----------------------
     * -----  `post {}`  -----
     * -----------------------
     * - `fila nueva para un slug que aún no tiene likes`
     */
    const post: PostLikes = {
        id: slug,
        title: "Post not found",
        likes: 0,
    };

    //  -----  guardar la fila nueva  -----
    likesBySlug.set(slug, post);

    //  -----  devolver la fila nueva  -----
    return post;
};



/**
 * -----------------------------------------------
 * -----  `incrementPostLikes(slug, likes)`  -----
 * -----------------------------------------------
 * - Suma likes en memoria y crea la fila si no existe.
 */
const incrementPostLikes = (slug: string, likes: number): PostLikes => {

    /** - `fila sobre la que se suman los likes` */
    const post = getOrCreatePostLikes(slug);

    post.likes = post.likes + likes;

    //  -----  devolver la fila actualizada  -----
    return post;
};



/**
 * -------------------------------
 * -----  `GET({ params })`  -----
 * -------------------------------
 * - Lee los likes de un post por slug.
 */
export const GET: APIRoute = async ({ params }) => {

    /** - `slug del post pedido en la url` */
    const postId = params.slug ?? "";

    /** - `fila de likes; si no existe, una vacía sin insertar` */
    const post = likesBySlug.get(postId) ?? {
        id: postId,
        title: "Post not found",
        likes: 0,
    };

    //  -----  devolver los likes del post  -----
    return jsonResponse(post);
};



/**
 * -----------------------------------------
 * -----  `POST({ params, request })`  -----
 * -----------------------------------------
 * - Crea la fila si no existe e incrementa los likes.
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

    //  -----  sumar los likes en memoria  -----
    incrementPostLikes(postId, likes);

    //  -----  confirmar el incremento  -----
    return jsonResponse({ ok: true });
};



/**
 * ----------------------------------------
 * -----  `PUT({ params, request })`  -----
 * ----------------------------------------
 * - Incrementa los likes. Lo usará el contador del post.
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

    //  -----  sumar los likes en memoria  -----
    incrementPostLikes(postId, likes);

    //  -----  confirmar el incremento  -----
    return jsonResponse({ ok: true });
};
