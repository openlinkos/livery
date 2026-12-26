import { Pagination } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Growing() {
  const [shown, setShown] = useState(50);
  const [busy, setBusy] = useState(false);
  const fetchMore = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setShown((shown) => shown + 50);
    }, 800);
  };
  return (
    <Pagination
      label="More events"
      shown={Math.min(shown, 180)}
      count={180}
      onLoadMore={fetchMore}
      busy={busy}
    />
  );
}

export const examples: readonly Example[] = [
  {
    title: "Pages",
    Show: () => (
      <Pagination label="Pages of sign-ins" count={1204} pageSize={50} defaultPage={12} />
    ),
  },
  {
    title: "The first of a few, with addresses",
    Show: () => (
      <Pagination
        label="Pages of invoices"
        count={180}
        pageSize={50}
        page={1}
        pageHref={() => "/components/pagination"}
      />
    ),
  },
  {
    title: "One page, and none",
    Show: () => (
      <>
        <Pagination label="Pages of keys" count={12} pageSize={50} />
        <Pagination label="Pages of tokens" count={0} pageSize={50} />
      </>
    ),
  },
  { title: "More of the same", Show: Growing },
  {
    title: "More of the same: under way, unknown, all",
    Show: () => (
      <>
        <Pagination label="More jobs" shown={50} count={1204} busy onLoadMore={() => {}} />
        <Pagination label="More messages" shown={50} onLoadMore={() => {}} />
        <Pagination label="More backups" shown={73} />
      </>
    ),
  },
  {
    title: "Long numbers",
    Show: () => (
      <Pagination label="数据库主节点的备份" count={98765432} pageSize={20} defaultPage={2469134} />
    ),
  },
];
