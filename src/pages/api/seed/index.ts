/*
    *  --------------------------------------------------------  *
    *  -----  index.ts  --  /src/pages/api/seed/index.ts  -----  *
    *  --------------------------------------------------------  *
 */

import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { v4 as UUID } from "uuid";
import { clients } from "@/src/data/client-list";
import { prisma } from "@/src/db";
import { errorResponse, jsonResponse } from "@/src/helpers/http";


/** - `modo ssr: el seed se ejecuta en el servidor en cada request` */
export const prerender = false;

/**
 * ---------------------
 * -----  `GET()`  -----
 * ---------------------
 * - Borra clientes y posts, y carga los datos de ejemplo del curso.
 */
export const GET: APIRoute = async () => {

    //  -----  intentar reiniciar y sembrar clientes y posts  -----
    try {
        //*  -----  Clientes  -----

        //  -----  borrar los clientes actuales  -----
        await prisma.client.deleteMany({});

        //  -----  insertar cada cliente de ejemplo  -----
        for (const client of clients) {
            //  -----  crear el cliente en PostgreSQL con un uuid generado en el handler  -----
            await prisma.client.create({
                data: {
                    id: UUID(),
                    name: client.name,
                    age: client.age,
                    is_active: client.is_active,
                },
            });
        }

        //*  -----  Posts  -----

        /** - `posts del blog leídos desde la colección` */
        const posts = await getCollection("blog");

        //  -----  borrar los posts actuales  -----
        await prisma.post.deleteMany({});

        //  -----  insertar posts solo si la colección tiene entradas  -----
        if (posts.length > 0) {
            //  -----  insertar cada post con un número de likes aleatorio  -----
            for (const post of posts) {
                //  -----  crear el post en PostgreSQL  -----
                await prisma.post.create({
                    data: {
                        id: post.id,
                        title: post.data.title,
                        likes: Math.floor(Math.random() * 100),
                    },
                });
            }
        }

        //  -----  confirmar que el seed terminó  -----
        return jsonResponse({ message: "Seed executed" });
    }

    //  -----  si el seed falla, devolver error 500  -----
    catch (error) {
        //  -----  imprimir el error del seed  -----
        console.error(error);

        //  -----  responder que no se pudo ejecutar el seed  -----
        return errorResponse("Could not execute seed", 500);
    }
};
