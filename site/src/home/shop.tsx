import { Button, Grid, Inline, LineChart, Section, Stat, StatusBadge } from "@openlinkos/livery";
import { limit, type Monitor } from "./monitor.ts";

const badges = {
  up: <StatusBadge status="success" label="Up" />,
  down: <StatusBadge status="danger" label="Down" />,
  paused: <StatusBadge status="neutral" label="Paused" />,
};

export function Shop({ status, response, points, outage, isChecking, check, pause }: Monitor) {
  return (
    <Section title="Shop" description="https://shop.example.com" actions={badges[status]}>
      <Grid>
        <Stat label="Uptime" value={99.96} measure="percent" reference="Last 30 days" />
        <Stat label="Response" value={response} unit="ms" reference="Last answer" />
      </Grid>
      <LineChart
        label="Response time"
        unit="ms"
        series={[{ id: "fra", label: "Frankfurt", points }]}
        limits={[{ id: "alert", label: "Alert", value: limit, status: "warning" }]}
        stretches={[{ id: "outage", label: "Down", ...outage, status: "danger" }]}
      />
      <Inline>
        <Button intent="primary" icon="refresh" busy={isChecking} onPress={check}>
          Check now
        </Button>
        <Button icon={status === "paused" ? "play" : "pause"} onPress={pause}>
          {status === "paused" ? "Resume" : "Pause"}
        </Button>
      </Inline>
    </Section>
  );
}
