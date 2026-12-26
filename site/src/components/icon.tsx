import { Icon } from "@openlinkos/livery";
import { type IconName, iconNames, icons } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";

const inGroup = (group: string) =>
  function Group() {
    return (
      <ul className="icons">
        {iconNames
          .filter((name: IconName) => icons[name].group === group)
          .map((name) => (
            <li key={name}>
              <Icon name={name} /> {name}
            </li>
          ))}
      </ul>
    );
  };

export const examples: readonly Example[] = [
  { title: "Actions", Show: inGroup("action") },
  { title: "Directions", Show: inGroup("direction") },
  { title: "States", Show: inGroup("state") },
  { title: "Things", Show: inGroup("object") },
];
