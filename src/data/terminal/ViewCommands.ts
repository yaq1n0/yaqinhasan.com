import type { Ref } from "vue";
import { completeWord } from "../../site/shell";
import type { Command, AddOutputFn } from "./Command";
import type { View } from "../../composables/useView";

const VIEWS: View[] = ["human", "agent"];
const USAGE = "usage: view agent | human";

/** `view agent|human`: the sidebar's toggle, from the terminal (the choice persists the same way). */
export function createViewCommands(addOutput: AddOutputFn, view: Ref<View>): Command[] {
  return [
    {
      name: "view",
      description: "Switch view (view agent | view human)",
      complete: (args) => (args.length === 1 ? completeWord(args[0], VIEWS) : { word: args.at(-1) ?? "", matches: [] }),
      execute: (args) => {
        const arg = args[0]?.toLowerCase();
        if (!arg) {
          addOutput("output", `${view.value} view`);
          return addOutput("dim", USAGE);
        }
        if (!VIEWS.includes(arg as View)) {
          addOutput("error", `view: ${arg}: unknown view`);
          return addOutput("dim", USAGE);
        }
        view.value = arg as View;
        addOutput("output", `${arg} view`);
      }
    }
  ];
}
