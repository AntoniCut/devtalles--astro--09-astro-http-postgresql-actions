/*
    *  -----------------------------------------------------------------------------  *
    *  -----  get-likes.action.ts  --  /src/actions/posts/get-likes.action.ts  -----  *
    *  -----------------------------------------------------------------------------  *
 */

import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import { prisma } from "@/src/db";


/**
 * -------------------------------------------
 * -----  `getLikes = defineAction({})`  -----
 * -------------------------------------------
 * - Devuelve los likes actuales de un post.
 */
export const getLikes = defineAction({
    
    accept: "json",

    //  -----  validar el id del post  -----
    input: z.string(),

    //  -----  lee los likes del post indicado en PostgreSQL  -----
    handler: async (postId) => {

        /** - `fila del post en PostgreSQL` */
        const post = await prisma.post.findUnique({
            where: { id: postId },
        });

        //  -----  si el post no existe, devolver cero likes  -----
        if (!post) {
            //  -----  devolver cero likes  -----
            return { likes: 0 };
        }

        //  -----  devolver los likes guardados  -----
        return {
            likes: post.likes,
        };
    },
});
