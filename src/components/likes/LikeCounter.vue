<!--

    *  ------------------------------------------------------------------------  *
    *  -----  LikeCounter.vue  --  /src/components/likes/LikeCounter.vue  -----  *
    *  ------------------------------------------------------------------------  *
-->

<!--
    - Componente en Vue js para mostrar el contador de likes de un post
      y permitir incrementar el número de likes de un post.
-->



<template>

    <div class="like-counter">
        <div v-if="isLoading" class="like-counter__loading">Loading...</div>

        <button v-else-if="likeCount === 0" type="button" @click="likePost">
            Like this post
        </button>

        <button v-else type="button" @click="likePost">
            Like
            <span> {{ likeCount }} </span>
        </button>

        <p class="like-counter__clicks">Clicks: {{ likeClicks }}</p>
    </div>

</template>



<script lang="ts" setup>

    import { ref, watch } from "vue";
    import confetti from "canvas-confetti";
    import debounce from "@/src/lib/debounce";

    /**
     * -----------------------------------
     * -----  interface  -  `Props`  -----
     * -----------------------------------
     * - `props del contador de likes`
     */
    interface Props {
        /** - `id del post` */
        postId: string;
    }

    /** - `props del componente` */
    const props = defineProps<Props>();

        
    //*  -----  referencias reactivas  -----

    /** - `contador de likes` */
    const likeCount = ref(0);
    
    /** - `contador de clicks` */
    const likeClicks = ref(0);
    
    /** - `estado de carga` */
    const isLoading = ref(true);


    /**
     * --------------------------
     * -----  `likesUrl()`  -----
     * --------------------------
     * URL base del API de likes
     */
    const likesUrl = (): string => {

        /** - `base url del API de likes` */
        const base = import.meta.env.BASE_URL.replace(/\/$/, "");

        return `${base}/api/posts/likes/${encodeURIComponent(props.postId)}`;
    };

    /**
     * -------------------------------
     * -----  `persistLikes()`  -----
     * -------------------------------
     * - persiste likes vía PUT (debounced)
     */
    const persistLikes = debounce((newVal: number) => {

        if (isLoading.value || likeClicks.value === 0) {
            return;
        }

        const clicksToSave = likeClicks.value;
        likeClicks.value = 0;

        void fetch(likesUrl(), {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ likes: clicksToSave }),
        });
    }, 500);

    watch(likeCount, (newVal) => {

        persistLikes(newVal);
    });

    /**
     * ---------------------------
     * -----  `likePost()`  -----
     * ---------------------------
     * Incrementa el contador de likes en cliente y dispara persistencia.
     */
    const likePost = () => {

        likeCount.value++;
        likeClicks.value++;

        //*  -----  mostrar confetti  -----
        confetti({
            particleCount: 100,
            spread: 70,
            origin: {
                x: Math.random(),
                y: Math.random() - 0.2,
            },
        });
    };



    /**
     * ----------------------------------
     * -----  `getCurrentLikes()`  -----
     * ----------------------------------
     * `@async`
     * Obtiene el contador de likes actual desde el API.
     */
    const getCurrentLikes = async () => {

        /** - `respuesta de la petición` */
        const resp = await fetch(likesUrl());

        //  -----  si la respuesta no es ok, lanzar error  -----
        if (!resp.ok) {
            throw new Error("Failed to fetch likes");
        }

        /** - `datos de la respuesta` */
        const data = (await resp.json()) as { likes: number };

        likeCount.value = data.likes;

        isLoading.value = false;
    };

    getCurrentLikes();

</script>



<style scoped>

    .like-counter {
        min-height: 5.75rem;
    }

    .like-counter__loading {
        display: flex;
        align-items: center;
        min-height: 2.75rem;
        font-size: 16px;
        line-height: 1.25;
    }

    .like-counter__clicks {
        margin: 0.5rem 0 0;
        font-size: 16px;
        line-height: 1.25;
    }

    button {
        width: 100%;
        background-color: #5e51bc;
        color: #fff;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
        line-height: 1.25;
        transition: all 0.3s ease;
    }

    button:hover {
        background-color: #4a3d9c;
    }

</style>
