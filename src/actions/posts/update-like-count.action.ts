/*
    *  ---------------------------------------------------------------------------------------------  *
    *  -----  update-like-count.action.ts  --  /src/actions/posts/update-like-count.action.ts  -----  *
    *  ---------------------------------------------------------------------------------------------  *
 */

import { defineAction } from "astro:actions";
import { z } from "astro/zod";
import { prisma } from "@/src/db";


/**
 * --------------------------------------------------
 * -----  `updateLikeCount = defineAction({})`  -----
 * --------------------------------------------------
 * - Incrementa los likes de un post en PostgreSQL.
 */
export const updateLikeCount = defineAction({
    accept: "json",

    //  -----  validar el id del post y el incremento  -----
    input: z.object({
        
        /** - `id del post` */
        postId: z.string(),
        
        /** - `incremento de likes` */
        increment: z.number(),
    }),

    
    //  -----  suma el incremento y crea el post si no existe  -----
    handler: async ({ postId, increment }) => {

        /** - `fila actual del post en la base de datos ` */
        const post = await prisma.post.findUnique({
            where: { id: postId },
        });

        //  -----  si el post no existe, crear la fila con el incremento  -----
        if (!post) {
            /** - `post nuevo con los likes recibidos` */
            const newPost = await prisma.post.create({
                data: {
                    id: postId,
                    likes: increment,
                    title: `${postId} - new post`,
                },
            });

            //  -----  devolver el post creado  -----
            return newPost;
        }

        /** - `post con los likes actualizados` */
        const updatedPost = await prisma.post.update({
            where: { id: postId },
            data: {
                likes: post.likes + increment,
            },
        });

        //  -----  devolver el post actualizado  -----
        return updatedPost;
    },
});
