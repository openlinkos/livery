import { currentAddress } from "@openlinkos/livery-example";

/** The address at which a row is open on a page whose rows have none of their own. Its filters stay. */
export function openOn(path: string, id: string | null) {
  const [before = "/", query = ""] = currentAddress().split("?");
  const next = new URLSearchParams(before === path ? query : "");
  if (id) next.set("open", id);
  else next.delete("open");
  const written = next.toString();
  return path + (written && `?${written}`);
}
