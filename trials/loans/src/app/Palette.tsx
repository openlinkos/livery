import { Archive, LayoutDashboard, Package, Plus, Settings, Truck } from "lucide-react";
import { CommandPalette } from "../ledger/components/command-palette";
import { navigate } from "../ledger/lib/navigation";
import { stateOf } from "../logic/loans";
import { loanStates } from "../logic/words";
import { kindMarks } from "./kinds";
import { listAddress } from "./router";
import { borrowerOf, known, useStore } from "./store";

const pages = [
  { path: "/", label: "Overview", icon: LayoutDashboard },
  { path: "/loans", label: "Loans", icon: Package },
  { path: "/objects", label: "Objects", icon: Archive },
  { path: "/couriers", label: "Couriers", icon: Truck },
  { path: "/settings", label: "Settings", icon: Settings },
];

/** Every page, loan and object, reached by typing. */
export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { loans } = useStore();
  return (
    <CommandPalette
      open={open}
      onClose={onClose}
      label="Search"
      placeholder="Search loans, objects and pages"
      empty="Nothing has this name."
      groups={[
        {
          heading: "Pages",
          entries: pages.map(({ path, label, icon }) => ({
            id: path,
            label,
            icon,
            onChoose: () => navigate(listAddress(path)),
          })),
        },
        {
          heading: "Actions",
          entries: [
            {
              id: "new-loan",
              label: "New loan",
              icon: Plus,
              onChoose: () => navigate("/loans/new"),
            },
            {
              id: "new-courier",
              label: "Add courier",
              icon: Plus,
              onChoose: () => navigate("/couriers/new"),
            },
          ],
        },
        {
          heading: "Loans",
          onlyFound: true,
          entries: loans.map((loan) => ({
            id: `loan ${loan.id}`,
            label: loan.title,
            note: loanStates[stateOf(loan, known.today)].label,
            icon: Package,
            words: [
              loan.id,
              borrowerOf(loan.borrowerId)?.name ?? "",
              borrowerOf(loan.borrowerId)?.city ?? "",
            ],
            onChoose: () => navigate(`/loans/${loan.id}`),
          })),
        },
        {
          heading: "Objects",
          onlyFound: true,
          entries: known.objects.map((object) => ({
            id: `object ${object.id}`,
            label: object.name,
            note: object.id,
            icon: kindMarks[object.kind].icon,
            onChoose: () => navigate(`/objects/${object.id}`),
          })),
        },
      ]}
    />
  );
}
