import type { Ref } from "vue";
import { completeWord } from "@/terminal/complete";
import type { Command, AddOutputFn } from "./command";

const USAGE = "usage: dev --enable | --disable | --status";

/** Dev mode: a joke line atop the main column and the Joke projects; the prompt's user becomes `dev`. */
export function createDevCommands(addOutput: AddOutputFn, isDevMode: Ref<boolean>): Command[] {
  const status = () => addOutput("output", `dev mode ${isDevMode.value ? "on" : "off"}`);

  return [
    {
      name: "dev",
      description: "Developer mode (--enable, --disable, --status)",
      complete: (args) => (args.length === 1 ? completeWord(args[0], ["--enable", "--disable", "--status"]) : { word: args.at(-1) ?? "", matches: [] }),
      execute: (args) => {
        const flag = args[0]?.toLowerCase();
        if (flag === "--enable" || flag === "-e") {
          isDevMode.value = true;
          return status();
        }
        if (flag === "--disable" || flag === "-d") {
          isDevMode.value = false;
          return status();
        }
        if (flag === "--status" || flag === "-s" || !flag) {
          status();
          if (!flag) addOutput("dim", USAGE);
          return;
        }
        addOutput("error", `dev: ${flag}: unknown flag`);
        addOutput("dim", USAGE);
      }
    }
  ];
}
