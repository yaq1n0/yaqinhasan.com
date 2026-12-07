import type { Ref } from "vue";
import { completeFirstArg } from "@/terminal/complete";
import type { Command, AddOutputFn } from "./command";

const USAGE = "usage: dev --enable | --disable | --status";

/** Dev mode: a joke atop the home page and the Joke projects first in the project lists; the prompt's user becomes `dev`. */
export function createDevCommands(addOutput: AddOutputFn, isDevMode: Ref<boolean>): Command[] {
  const status = () => addOutput("output", `dev mode ${isDevMode.value ? "on" : "off"}`);

  return [
    {
      name: "dev",
      description: "Developer mode (--enable, --disable, --status)",
      complete: (args) => completeFirstArg(args, ["--enable", "--disable", "--status"]),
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
