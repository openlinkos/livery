import { Button, Grid, Inline, LineChart, Section, Stat, StatusBadge } from "@openlinkos/livery";
import { limit, type Monitor } from "./monitor.ts";

const badges = {
  up: <StatusBadge status="success" label="正常" />,
  down: <StatusBadge status="danger" label="宕机" />,
  paused: <StatusBadge status="neutral" label="已暂停" />,
};

export function Shop({ status, response, points, outage, isChecking, check, pause }: Monitor) {
  return (
    <Section title="商城" description="https://shop.example.com" actions={badges[status]}>
      <Grid>
        <Stat label="可用率" value={99.96} measure="percent" reference="最近 30 天" />
        <Stat label="响应时间" value={response} unit="ms" reference="最近一次应答" />
      </Grid>
      <LineChart
        label="响应时间"
        unit="ms"
        series={[{ id: "fra", label: "法兰克福", points }]}
        limits={[{ id: "alert", label: "告警线", value: limit, status: "warning" }]}
        stretches={[{ id: "outage", label: "宕机", ...outage, status: "danger" }]}
      />
      <Inline>
        <Button intent="primary" icon="refresh" busy={isChecking} onPress={check}>
          立即检查
        </Button>
        <Button icon={status === "paused" ? "play" : "pause"} onPress={pause}>
          {status === "paused" ? "继续" : "暂停"}
        </Button>
      </Inline>
    </Section>
  );
}
