/**
 * A form for a round, which has to pass at least one place. The places stand in the form as an interface can have them:
 * as boxes under a heading, in the rows of a table, as boxes that a style draws in a list with groups, in a list of
 * several, or in one list from which a button takes them into another one.
 */
export const looks = ["boxes", "table", "drawn", "options", "select", "moved"] as const;
type Look = (typeof looks)[number];

/**
 * What the form does while no place is ticked. It says so in words that belong to no field, says nothing, has its
 * button switched off, or goes out all the same.
 */
export const answers = ["words", "nothing", "off", "sent"] as const;
type Answer = (typeof answers)[number];

const script = (look: string, answer: string) => `<script>
const [look, answer] = ["${look}", "${answer}"];
const places = ["North quay", "South quay", "West pier", "Boat house"];
const form = document.querySelector("form");
const taken = new Set();
const marked = new Set();
const box = (name, more = "") => look === "drawn"
  ? '<label><span role="checkbox" class="tick" tabindex="0" aria-checked="' + taken.has(name) + '" aria-labelledby="' + name.split(" ")[0] + '" data-place="' + name + '"></span><input type="checkbox" aria-hidden="true" tabindex="-1" class="own"><span id="' + name.split(" ")[0] + '">' + name + "</span>" + more + "</label>"
  : '<label><input type="checkbox" data-place="' + name + '"' + (taken.has(name) ? " checked" : "") + "> " + name + more + "</label>";
const options = (all, is) => all.map((one) => '<li role="option" aria-selected="' + is.has(one) + '" data-place="' + one + '">' + one + "</li>").join("");
const kinds = {
  boxes: () => '<section><h3>Places (' + taken.size + ')</h3><label>Search places <input type="search"></label><div>' + places.map((one) => box(one, " <small>on foot</small>")).join("") + "</div></section>",
  table: () => '<section><h3>Places</h3><table><thead><tr><th><input type="checkbox" aria-label="Take all"></th><th>Place</th><th>Way</th></tr></thead><tbody>' + places.map((one) => '<tr><td><input type="checkbox" aria-label="' + one + '" data-place="' + one + '"' + (taken.has(one) ? " checked" : "") + "></td><td>" + one + "</td><td>on foot</td></tr>").join("") + "</tbody></table></section>",
  drawn: () => '<ul aria-label="Places"><li>' + box("Harbour") + "<ul>" + places.slice(0, 2).map((one) => "<li>" + box(one) + "</li>").join("") + "</ul></li><li>" + box("Shore") + "<ul>" + places.slice(2).map((one) => "<li>" + box(one) + "</li>").join("") + "</ul></li></ul>",
  options: () => '<span id="places">Places</span><ul role="listbox" aria-multiselectable="true" aria-labelledby="places" tabindex="0">' + options(places, taken) + "</ul>",
  select: () => '<p><label>Places <select multiple name="places">' + places.map((one) => "<option" + (taken.has(one) ? " selected" : "") + ">" + one + "</option>").join("") + "</select></label></p>",
  moved: () => '<div><div><h3>Places there are</h3><ul role="listbox" aria-multiselectable="true" aria-label="Places there are">' + options(places.filter((one) => !taken.has(one)), marked) + '</ul></div><p><button type="button" data-do="remove"' + (marked.size ? "" : " disabled") + '>Remove from the map</button> <button type="button" data-do="move"' + (marked.size ? "" : " disabled") + '>Add to the round</button></p><div><h3>Places of the round</h3><ul role="listbox" aria-multiselectable="true" aria-label="Places of the round">' + options([...taken], new Set()) + "</ul></div></div>",
};
form.innerHTML = '<p><label>Name <input name="name"></label></p><div id="places-of"></div><p><label>Note <input name="note"></label></p><p id="wrong"></p><p id="none"></p><button>Add round</button>';
const say = (name, places) => { document.querySelector("#wrong").textContent = name; document.querySelector("#none").textContent = places; };
const draw = () => {
  document.querySelector("#places-of").innerHTML = kinds[look]();
  form.querySelector("button:not([type])").disabled = answer === "off" && !(taken.size && form.elements.name.value);
};
const turn = (all, one) => { if (!all.delete(one)) all.add(one); draw(); };
form.addEventListener("input", ({ target }) => { if (target.name === "name") form.querySelector("button:not([type])").disabled = answer === "off" && !(taken.size && target.value); });
form.addEventListener("change", ({ target }) => {
  if (target.matches("select")) { taken.clear(); for (const one of target.selectedOptions) taken.add(one.value); draw(); }
  if (target.dataset.place) turn(taken, target.dataset.place);
});
form.addEventListener("click", ({ target }) => {
  if (target.dataset.do === "move") { for (const one of marked) taken.add(one); marked.clear(); draw(); }
  if (target.dataset.do === "remove") fetch("/api/places", { method: "DELETE" }).catch(() => undefined);
  if (target.matches("[role=option]")) turn(look === "moved" ? marked : taken, target.dataset.place);
  if (target.matches("[role=checkbox]")) turn(taken, target.dataset.place);
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = form.elements.name.value;
  const isBare = !taken.size && answer !== "sent";
  // It says everything that is missing at once.
  say(name ? "" : "Enter a name.", isBare && answer === "words" ? "Choose at least one place." : "");
  if (!name || isBare) return;
  await fetch("/api/rounds", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, note: form.elements.note.value, ...(taken.size && { places: [...taken] }) }) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was sent";
});
draw();
</script>`;

const page = (look: Look, answer: Answer) =>
  `<style>.tick { display: inline-block; width: 16px; height: 16px; border: 1px solid } .own { position: absolute; width: 1px; height: 1px; opacity: 0 }</style><form aria-label="New round" novalidate></form><p role="status"></p>${script(look, answer)}`;

/**
 * A form that says these words until something is found in it with `ticked`. Without that nobody can fill it in: nobody
 * may tick anything, or what is chosen has no role at all.
 */
const waiting = (places: string, words = "Choose at least one place.", ticked = "none") =>
  `<form aria-label="New round" novalidate><label>Name <input name="name"></label>${places}<p id="wrong"></p><button>Add round</button></form><script>
document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (document.querySelector("${ticked}")) fetch("/api/rounds", { method: "POST", body: "{}" }).catch(() => undefined);
  else document.querySelector("#wrong").textContent = "${words}";
});
</script>`;
const boxesOf = (name: string, all: string[]) =>
  `<h3>${name}</h3><div>${all.map((one) => `<p><label><input type="checkbox" name="${name}"> ${one}</label></p>`).join("")}</div>`;

export const rounds: Record<string, string> = {
  ...Object.fromEntries(
    looks.flatMap((look) => answers.map((one) => [`/round-${look}-${one}`, page(look, one)])),
  ),
  // A dialog without a form around it. The button that sends it says how many are ticked.
  "/round-dialog": `<button id="open">Look for places</button><p role="status"></p><dialog aria-label="Places near by"><table aria-label="Places near by"><thead><tr><th></th><th>Place</th></tr></thead><tbody>${["Mill", "Slip"].map((one) => `<tr><td><input type="checkbox" aria-label="${one}"></td><td>${one}</td></tr>`).join("")}</tbody></table><button id="add" disabled>Add places (0)</button></dialog><script>
const [dialog, add] = ["dialog", "#add"].map((one) => document.querySelector(one));
document.querySelector("#open").addEventListener("click", () => dialog.showModal());
const all = () => dialog.querySelectorAll(":checked").length;
dialog.addEventListener("change", () => { add.textContent = "Add places (" + all() + ")"; add.disabled = all() === 0; });
add.addEventListener("click", async () => {
  await fetch("/api/places", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ places: all() }) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "They were added";
});
</script>`,
  // The boxes of the browser take no press themselves, because what is drawn for each lies over it.
  "/round-label": waiting(
    `<style>[type=checkbox] { position: absolute; opacity: 0; pointer-events: none }</style>${boxesOf(
      "Places",
      ["Mill", "Slip", "Weir"],
    ).replaceAll(/<.?div>/g, "")}`,
    undefined,
    ":checked",
  ),
  // Two lists, and only the second one is asked for.
  "/round-two": waiting(
    `<div>${boxesOf("Days", ["Monday", "Friday"])}${boxesOf("Places", ["Mill", "Slip"])}</div>`,
    undefined,
    "[name=Places]:checked",
  ),
  // A field whose list takes several, so it stays open over the button until somebody closes it.
  "/round-several": `<form aria-label="New round" novalidate style="position: relative"><span id="places">Places</span> <button type="button" id="open" role="combobox" aria-expanded="false" aria-controls="list" aria-labelledby="places" value="">Choose places</button><ul id="list" role="listbox" aria-multiselectable="true" hidden style="position: absolute; top: 0; margin: 24px 0 0; padding: 40px; background: white; width: 400px">${["Mill", "Slip"].map((one) => `<li role="option" aria-selected="false">${one}</li>`).join("")}</ul><p><button>Add round</button></p></form><p role="status"></p><script>
const [form, open, list] = ["form", "#open", "#list"].map((one) => document.querySelector(one));
const show = (is) => { list.hidden = !is; open.setAttribute("aria-expanded", is); };
open.addEventListener("click", () => show(list.hidden));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") show(false); });
list.addEventListener("click", ({ target }) => target.setAttribute("aria-selected", target.getAttribute("aria-selected") !== "true"));
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const places = [...list.querySelectorAll("[aria-selected=true]")].map((one) => one.textContent);
  if (!places.length) return;
  await fetch("/api/rounds", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ places }) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was sent";
});
</script>`,
  "/round-empty": waiting(
    `<h3>Places</h3><ul role="listbox" aria-multiselectable="true"></ul>`,
    "",
  ),
  "/round-shut": waiting(
    `<fieldset><legend>Places</legend>${["Mill", "Slip", "Weir"].map((one) => `<label><input type="checkbox" disabled> ${one}</label>`).join("")}</fieldset>`,
  ),
  "/round-bare": waiting(
    `<div><h3>Places</h3>${["Mill", "Slip", "Weir"].map((one) => `<div style="cursor: pointer">${one}</div>`).join("")}</div>`,
  ),
};
