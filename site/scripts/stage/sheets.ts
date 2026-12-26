// Comes before src/styles.ts, which reads from the page where the sheets of the styles are. The build
// of the site writes that into its own pages, and this page is not one of them.
const written = import.meta.glob<string>("../../../styles/*/css/style.css", {
  query: "?url",
  import: "default",
  eager: true,
});
const looks = document.createElement("meta");
looks.name = "looks";
looks.content = JSON.stringify(
  Object.fromEntries(
    Object.entries(written).map(([file, address]) => [file.split("/").at(-3), address]),
  ),
);
document.head.append(looks);
