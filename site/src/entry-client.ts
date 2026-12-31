import { createApp, createSSRApp } from "vue";
import App from "@/App.vue";
import { localeOfPath } from "@/utils/locale";
import "@/assets/main.scss";

const create = import.meta.env.DEV ? createApp : createSSRApp;

create(App, { locale: localeOfPath(location.pathname) }).mount("#app");
