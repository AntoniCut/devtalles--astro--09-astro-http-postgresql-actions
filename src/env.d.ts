/*
    *  -----------------------------------------  *
    *  -----  env.d.ts  --  /src/env.d.ts  -----  *
    *  -----------------------------------------  *
 */

/// <reference types="astro/client" />
/// <reference types="@astrojs/vue/vue-shims" />

declare module "*.vue" {
    import type { DefineComponent } from "vue";

    /** - `componente vue importado como módulo` */
    const component: DefineComponent;
    export default component;
}