import { Link } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "In a sentence",
    Show: () => (
      <p>
        The last backup of <Link href="/components/field">orders</Link> is two days old.{" "}
        <Link href="https://example.com/" external>
          Read how backups work
        </Link>
        .
      </p>
    ),
  },
  {
    title: "Quiet, where every line starts with one",
    Show: () => (
      <ul>
        {["api-gateway", "db-primary-eu-central-1a", "worker-01"].map((name) => (
          <li key={name}>
            <Link href="/components/link" emphasis="quiet">
              {name}
            </Link>
          </li>
        ))}
      </ul>
    ),
  },
];
