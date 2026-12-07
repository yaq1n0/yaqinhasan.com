import { DefineComponent } from "vue";

// Default export for .vue files
declare module "*.vue" {
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}
