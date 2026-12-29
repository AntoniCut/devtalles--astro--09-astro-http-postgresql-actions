/*
    *  ----------------------------------------------------------  *
    *  -----  client-list.ts  --  /src/data/client-list.ts  -----  *
    *  ----------------------------------------------------------  *
 */

import { v4 as UUID } from "uuid";


/** - `clientes de ejemplo del curso para el seed` */
export const clients = [
    { id: UUID(), name: "John Doe", age: 29, is_active: true },
    { id: UUID(), name: "Jane Smith", age: 34, is_active: false },
    { id: UUID(), name: "Michael Johnson", age: 45, is_active: true },
    { id: UUID(), name: "Emily Davis", age: 22, is_active: false },
    { id: UUID(), name: "William Brown", age: 31, is_active: true },
    { id: UUID(), name: "Sophia Wilson", age: 27, is_active: false },
    { id: UUID(), name: "James Garcia", age: 38, is_active: true },
    { id: UUID(), name: "Olivia Miller", age: 41, is_active: false },
    { id: UUID(), name: "Daniel Martinez", age: 36, is_active: true },
    { id: UUID(), name: "Ava Anderson", age: 25, is_active: false },
];
