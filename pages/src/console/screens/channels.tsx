import { available, channels } from "../data/channels.ts";
import { ChannelsPage, type ChannelsPageProps } from "../pages/channels.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, works } from "./shared.tsx";

const channelCards = (props: Partial<ChannelsPageProps> = {}) =>
  framed(
    "channels",
    <ChannelsPage
      channels={channels}
      available={available}
      onSave={nothing}
      onTest={works}
      onConnect={nothing}
      {...props}
    />,
  );

export const screens = {
  channels: () => channelCards(),
  "channels.editing": () => channelCards({ defaultOpen: "webhook" }),
  "channels.first-use": () => channelCards({ channels: [] }),
  "channels.loading": () => channelCards({ channels: [], busy: true }),
} satisfies Screens;
