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

    import { actions } from "astro:actions";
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
     * -------------------------------------------------------
     * -----  `persistLikes = debounce(async () => {})`  -----
     * -------------------------------------------------------
     * - persiste likes con server action (debounced)
     */
    const persistLikes = debounce(async () => {

        //  -----  si todavía carga o no hay clicks, salir  -----
        if (isLoading.value || likeClicks.value === 0) {
            //  -----  no persistir likes  -----
            return;
        }

        /** - `clicks acumulados a guardar` */
        const clicksToSave = likeClicks.value;

        //  -----  reiniciar el contador de clicks  -----
        likeClicks.value = 0;

        /** - `respuesta de la action que incrementa likes` */
        const { data, error } = await actions.updateLikeCount({
            postId: props.postId,
            increment: clicksToSave,
        });

        //  -----  si la action falla, devolver los clicks y salir  -----
        if (error) {
            //  -----  restaurar los clicks no persistidos  -----
            likeClicks.value += clicksToSave;

            //  -----  salir sin actualizar el contador  -----
            return;
        }

        //  -----  si la action devolvió el post, sincronizar el contador  -----
        if (data) {
            //  -----  guardar los likes persistidos  -----
            likeCount.value = data.likes;
        }
    }, 500);


    //  -----  watcher para persistir los likes acumulados  -----
    watch(likeCount, () => {

        //  -----  persistir los likes acumulados  -----
        void persistLikes();
    });

    
    /**
     * ---------------------------
     * -----  `likePost()`  -----
     * ---------------------------
     * Incrementa el contador de likes en cliente y dispara persistencia.
     */
    const likePost = () => {

        //  -----  incrementar el contador visible  -----
        likeCount.value++;

        //  -----  incrementar los clicks pendientes  -----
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
     * Obtiene el contador de likes actual con server action.
     */
    const getCurrentLikes = async () => {

        /** - `respuesta de la action que lee likes` */
        const { data, error } = await actions.getLikes(props.postId);

        //  -----  si la action falla, lanzar error  -----
        if (error) {
            //  -----  lanzar el error de lectura  -----
            throw new Error("Failed to fetch likes");
        }

        //  -----  guardar los likes leídos  -----
        likeCount.value = data?.likes ?? 0;

        //  -----  marcar la carga como terminada  -----
        isLoading.value = false;
    };

    //  -----  leer los likes al montar el componente  -----
    void getCurrentLikes();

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
