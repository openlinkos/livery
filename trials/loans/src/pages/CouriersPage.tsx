import { Plus, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import { listAddress } from "../app/router";
import { store, useStore } from "../app/store";
import { ButtonLink, IconButton } from "../ledger/components/button";
import { SegmentedControl } from "../ledger/components/choice";
import { Field, TextField } from "../ledger/components/field";
import { Person } from "../ledger/components/person";
import { type Column, Name, Table } from "../ledger/components/table";
import { toast } from "../ledger/components/toast";
import { navigate } from "../ledger/lib/navigation";
import { FormDialog, FormGroup } from "../ledger/recipes/form-dialog";
import { ListPage } from "../ledger/recipes/list-page";
import { Nothing } from "../ledger/recipes/states";
import { type Errors, isEmail } from "../logic/draft";
import type { Courier } from "../logic/types";

const ways = [
  { value: "road", label: "By road" },
  { value: "air", label: "By air" },
  { value: "sea", label: "By sea" },
];

const columns: Column<Courier>[] = [
  {
    key: "name",
    label: "Name",
    sort: (one) => one.name,
    cell: (one) => (
      <Name name={one.name} mark={<Person name={one.name} short />} note={one.email} />
    ),
  },
  {
    key: "travels",
    label: "Travels",
    phone: "under",
    width: "20%",
    cell: (one) => ways.find((way) => way.value === one.travels)?.label,
  },
  {
    key: "phone",
    label: "Telephone",
    from: "narrow",
    phone: "under",
    width: "24%",
    cell: (one) => one.phone || "–",
  },
];

export function CouriersPage({ adding }: { adding: boolean }) {
  const { couriers } = useStore();
  return (
    <>
      <ListPage
        title="Couriers"
        action={
          <ButtonLink kind="main" icon={Plus} to="/couriers/new">
            Add courier
          </ButtonLink>
        }
      >
        {couriers.length === 0 ? (
          <Nothing
            icon={Truck}
            title="No couriers yet"
            what="People who travel with objects are listed here, with how they travel."
          />
        ) : (
          <Table
            label="Couriers"
            rows={couriers}
            rowId={(one) => one.id}
            columns={columns}
            actions={(one) => (
              <IconButton
                label={`Remove ${one.name}`}
                icon={Trash2}
                onClick={() => {
                  const undo = store.removeCourier(one.id);
                  toast(`${one.name} removed`, { undo: { label: "Undo", onUndo: undo } });
                }}
              />
            )}
          />
        )}
      </ListPage>
      <NewCourier open={adding} />
    </>
  );
}

const empty: Omit<Courier, "id"> = { name: "", email: "", phone: "", travels: "road" };

function check(courier: typeof empty): Errors<typeof empty> {
  return {
    ...(!courier.name.trim() && { name: "Enter the name." }),
    ...(!isEmail(courier.email) && { email: "Enter an address such as name@museum.example." }),
  };
}

function NewCourier({ open }: { open: boolean }) {
  const [courier, setCourier] = useState(empty);
  const [sent, setSent] = useState(false);
  const errors = sent ? check(courier) : {};
  const close = () => {
    setCourier(empty);
    setSent(false);
    navigate(listAddress("/couriers"));
  };
  return (
    <FormDialog
      open={open}
      title="Add courier"
      changed={JSON.stringify(courier) !== JSON.stringify(empty)}
      onClose={close}
      onSubmit={() => {
        if (Object.keys(check(courier)).length > 0) {
          setSent(true);
          return false;
        }
        store.addCourier({ ...courier, name: courier.name.trim(), email: courier.email.trim() });
        close();
        toast(`${courier.name.trim()} added`);
        return true;
      }}
      submit="Add courier"
      cancel="Cancel"
      discard={{
        title: "Discard this courier?",
        what: "What you entered is lost.",
        confirm: "Discard courier",
        cancel: "Keep editing",
      }}
    >
      <FormGroup>
        <Field label="Name" error={errors.name}>
          <TextField value={courier.name} onChange={(name) => setCourier({ ...courier, name })} />
        </Field>
        <Field label="E-mail" error={errors.email}>
          <TextField
            type="email"
            value={courier.email}
            onChange={(email) => setCourier({ ...courier, email })}
          />
        </Field>
        <Field label="Telephone" help="Not needed">
          <TextField
            type="tel"
            value={courier.phone}
            onChange={(phone) => setCourier({ ...courier, phone })}
          />
        </Field>
        <Field label="Travels" group>
          <SegmentedControl
            label="Travels"
            options={ways}
            value={courier.travels}
            onChange={(travels) =>
              setCourier({ ...courier, travels: travels as Courier["travels"] })
            }
          />
        </Field>
      </FormGroup>
    </FormDialog>
  );
}
