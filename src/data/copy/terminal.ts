/** help's text: a line on the site, the commands in groups (any not listed are left out), then the keys */
export const helpCopy = {
  intro: "This site is a file system: folders are pages, files are what agents read.",
  groups: [
    ["Files", ["ls", "cd", "pwd", "tree", "cat", "open"]],
    ["This site", ["theme", "view", "fullscreen", "exit"]],
    ["Other", ["whoami", "echo", "date", "clear", "help", "dev"]]
  ] as const,
  hints: ["↑/↓ for history, Tab to complete commands, paths and themes", "Esc steps back: full screen → split → closed (small screens: closes)"]
};
