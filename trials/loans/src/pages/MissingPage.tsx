import { MapPinOff } from "lucide-react";
import { listAddress } from "../app/router";
import { ButtonLink } from "../ledger/components/button";
import { Empty } from "../ledger/components/record";
import { SinglePage } from "../ledger/recipes/single-page";

/** An address that leads nowhere, or to a loan or an object that is not there. */
export function MissingPage({ what, id }: { what?: "loan" | "object"; id?: string }) {
  if (!what)
    return (
      <SinglePage title="Page not found">
        <Empty
          icon={MapPinOff}
          title="Nothing is at this address"
          what="The address may have been cut short."
          action={<ButtonLink to="/">Go to the overview</ButtonLink>}
        />
      </SinglePage>
    );
  const list = what === "loan" ? "/loans" : "/objects";
  return (
    <SinglePage title={what === "loan" ? "Loan not found" : "Object not found"}>
      <Empty
        icon={MapPinOff}
        title={`There is no ${what} ${id}`}
        what={
          what === "loan"
            ? "A number has the year and three digits, such as 2026-041."
            : "A number has the year and two digits, such as 1908-14."
        }
        action={
          <ButtonLink to={listAddress(list)}>
            {what === "loan" ? "Go to the loans" : "Go to the objects"}
          </ButtonLink>
        }
      />
    </SinglePage>
  );
}
