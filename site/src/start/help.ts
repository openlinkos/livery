// What `livery` writes when it is asked for nothing. test/words.test.ts runs it again, so the page
// says what the command can do today.

export const help = `Usage: livery <command>

  init                       Put Livery and a style into a project
  find <words>...            Say which component is for something, and how it is written
  check <file or folder>...  Find code that ties a page to one style
  shot [page]...             Take pictures of the pages, and look for what is cut off
  switch <style>             Put the project into another style
  upgrade                    Move to a newer version, and list what is left to decide

livery <command> --help says more. Every command takes --json.
`;

/** The names of the commands. */
export const commands = [...help.matchAll(/^ {2}(\w+) .*$/gm)].map(([, name = ""]) => name);
