const answers = import.meta.glob<string>("./found.generated.json", {
  import: "said",
  eager: true,
});

/** What `livery find` answers to the question of the page. */
export const answer = (Object.values(answers)[0] ?? "").trim();
