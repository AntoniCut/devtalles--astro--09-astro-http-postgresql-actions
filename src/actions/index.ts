/*
    *  -------------------------------------------------  *
    *  -----  index.ts  --  /src/actions/index.ts  -----  *
    *  -------------------------------------------------  *
 */

import { getLikes } from "@/src/actions/posts/get-likes.action";
import { updateLikeCount } from "@/src/actions/posts/update-like-count.action";


/**
 * -------------------------
 * -----  `server {}`  -----
 * -------------------------
 * - `actions registradas en el servidor`
 */
export const server = {
    getLikes,
    updateLikeCount,
};
