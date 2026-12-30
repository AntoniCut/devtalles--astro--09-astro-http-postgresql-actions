/*
    *  --------------------------------------------------------------  *
    *  -----  api-endpoints.ts  --  /src/data/api-endpoints.ts  -----  *
    *  --------------------------------------------------------------  *
 */

import type { ApiSection, ApiUseCase } from "@/src/interfaces/types";


/** - `casos de uso de la api de posts` */
export const POSTS_USE_CASES: ApiUseCase[] = [
    {
        title: "01 — Lectura (GET SSR)",
        description:
            "Lectura de la colección del blog. Puedes abrir los GET en el navegador.",
        endpoints: [
            {
                method: "GET",
                path: "/api/posts",
                title: "Listar todos los posts",
                description: "Devuelve la colección completa del blog en JSON.",
                mode: "ssr",
            },
            {
                method: "GET",
                path: "/api/posts/:slug",
                title: "Obtener post por slug",
                description: "Devuelve un post concreto por su slug.",
                mode: "ssr",
                relatedLinks: [
                    { label: "first-post", path: "/api/posts/first-post" },
                    { label: "second-post", path: "/api/posts/second-post" },
                    { label: "third-post", path: "/api/posts/third-post" },
                    {
                        label: "markdown-style-guide",
                        path: "/api/posts/markdown-style-guide",
                    },
                    { label: "using-mdx", path: "/api/posts/using-mdx" },
                ],
            },
            {
                method: "GET",
                path: "/api/get-person.json",
                title: "Get person (demo)",
                description: "Endpoint de ejemplo con datos de una persona.",
                mode: "static",
            },
        ],
    },
    {
        title: "02 — Creación (POST SSR)",
        description: "Requiere servidor en runtime. Prueba con Postman o curl.",
        endpoints: [
            {
                method: "POST",
                path: "/api/posts",
                title: "Crear post",
                description:
                    "Simula la creación de un post (demo, sin persistencia).",
                mode: "ssr",
                bodyExample: `{
  "title": "Nuevo post",
  "description": "Descripción de prueba"
}`,
            },
        ],
    },
    {
        title: "03 — Actualización (PUT / PATCH SSR)",
        description: "Actualiza un post existente por slug en la URL.",
        endpoints: [
            {
                method: "PUT",
                path: "/api/posts/first-post",
                title: "Actualizar post completo (PUT)",
                description: "Reemplaza los campos enviados en el body.",
                mode: "ssr",
                bodyExample: `{
  "title": "Título actualizado",
  "description": "Descripción actualizada"
}`,
            },
            {
                method: "PATCH",
                path: "/api/posts/first-post",
                title: "Actualizar post parcial (PATCH)",
                description: "Actualiza solo los campos enviados en el body.",
                mode: "ssr",
                bodyExample: `{
  "description": "Solo cambio la descripción"
}`,
            },
        ],
    },
    {
        title: "04 — Eliminación (DELETE SSR)",
        description: "Simula el borrado de un post por slug.",
        endpoints: [
            {
                method: "DELETE",
                path: "/api/posts/first-post",
                title: "Eliminar post",
                description: "No requiere body. El slug va en la URL.",
                mode: "ssr",
            },
        ],
    },
    {
        title: "05 — Likes (GET / POST / PUT SSR)",
        description:
            "Likes persistidos en la tabla post de PostgreSQL. Requiere runtime. Lo usa el LikeCounter del blog.",
        endpoints: [
            {
                method: "GET",
                path: "/api/posts/likes/:slug",
                title: "Obtener likes de un post",
                description:
                    'Devuelve `{ id, title, likes }`. Si el slug aún no tiene likes, responde 200 con `title: "Post not found"` y `likes: 0`.',
                mode: "ssr",
                relatedLinks: [
                    {
                        label: "first-post",
                        path: "/api/posts/likes/first-post",
                    },
                    {
                        label: "second-post",
                        path: "/api/posts/likes/second-post",
                    },
                    {
                        label: "third-post",
                        path: "/api/posts/likes/third-post",
                    },
                    {
                        label: "markdown-style-guide",
                        path: "/api/posts/likes/markdown-style-guide",
                    },
                    {
                        label: "using-mdx",
                        path: "/api/posts/likes/using-mdx",
                    },
                ],
            },
            {
                method: "POST",
                path: "/api/posts/likes/:slug",
                title: "Incrementar likes",
                description:
                    "Si el slug no existe, crea la fila e incrementa likes.",
                mode: "ssr",
                bodyExample: `{
  "likes": 1
}`,
            },
            {
                method: "PUT",
                path: "/api/posts/likes/:slug",
                title: "Incrementar likes (PUT)",
                description:
                    "Lo usa el LikeCounter. Si el slug no existe, crea la fila e incrementa likes.",
                mode: "ssr",
                bodyExample: `{
  "likes": 1
}`,
            },
        ],
    },
];

/** - `casos de uso de la api de clients` */
export const CLIENTS_USE_CASES: ApiUseCase[] = [
    {
        title: "01 — Lectura (GET SSR)",
        description:
            "Lectura de clientes en PostgreSQL. Requiere servidor en runtime.",
        endpoints: [
            {
                method: "GET",
                path: "/api/clients",
                title: "Listar clientes",
                description: "Devuelve todos los clientes.",
                mode: "ssr",
            },
            {
                method: "GET",
                path: "/api/clients/:id",
                title: "Obtener cliente por id",
                description:
                    "Devuelve un cliente concreto por su id UUID. Los enlaces de abajo usan clientes actuales de la base.",
                mode: "ssr",
            },
        ],
    },
    {
        title: "02 — Creación (POST SSR)",
        description: "Inserta un cliente. Prueba con Postman o curl.",
        endpoints: [
            {
                method: "POST",
                path: "/api/clients",
                title: "Crear cliente",
                description: "Crea un nuevo cliente.",
                mode: "ssr",
                bodyExample: `{
  "name": "Laura Martínez",
  "age": 29,
  "isActive": true
}`,
            },
        ],
    },
    {
        title: "03 — Actualización (PUT / PATCH SSR)",
        description: "Actualiza un cliente existente por id en la URL.",
        endpoints: [
            {
                method: "PUT",
                path: "/api/clients/:id",
                title: "Reemplazar cliente (PUT)",
                description: "Actualiza todos los campos del cliente indicado.",
                mode: "ssr",
                bodyExample: `{
  "name": "Laura Martínez",
  "age": 30,
  "isActive": false
}`,
            },
            {
                method: "PATCH",
                path: "/api/clients/:id",
                title: "Actualizar cliente parcial (PATCH)",
                description: "Actualiza solo los campos enviados en el body.",
                mode: "ssr",
                bodyExample: `{
  "isActive": true
}`,
            },
        ],
    },
    {
        title: "04 — Eliminación (DELETE SSR)",
        description: "Borra un cliente por id.",
        endpoints: [
            {
                method: "DELETE",
                path: "/api/clients/:id",
                title: "Eliminar cliente",
                description: "No requiere body. El id va en la URL.",
                mode: "ssr",
            },
        ],
    },
];

/** - `casos de uso del seed de clientes y posts` */
export const SEED_USE_CASES: ApiUseCase[] = [
    {
        title: "01 — Seed (GET SSR)",
        description:
            "Borra clientes y posts, y carga la lista de clientes del curso más los posts del blog.",
        endpoints: [
            {
                method: "GET",
                path: "/api/seed",
                title: "Ejecutar seed",
                description:
                    "Reinicia client con client-list.ts y post con los markdown del blog.",
                mode: "ssr",
            },
        ],
    },
];

/** - `secciones principales de la documentación api` */
export const API_SECTIONS: ApiSection[] = [
    {
        id: "posts",
        title: "Posts",
        description:
            "Endpoints del blog: lectura de content collections, mutaciones demo sin persistencia y likes bajo `/api/posts/likes/:slug`.",
        useCases: POSTS_USE_CASES,
    },
    {
        id: "clients",
        title: "Clients",
        description:
            "CRUD de clientes en PostgreSQL. Todas las rutas requieren servidor en runtime. El id es un UUID generado al crear.",
        useCases: CLIENTS_USE_CASES,
    },
    {
        id: "seed",
        title: "Seed",
        description:
            "Carga inicial de clientes y posts. GET /api/seed borra client y post, inserta client-list.ts y los markdown del blog.",
        useCases: SEED_USE_CASES,
    },
];
