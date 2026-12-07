import { ViteSSG } from "vite-ssg";
import App from "./App.vue";
import { routeRecords, scrollBehavior } from "./router";

import "@fontsource-variable/inter";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@/styles/tailwind.css";

export const createApp = ViteSSG(App, { routes: routeRecords, scrollBehavior });
