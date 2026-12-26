/**
 * The screens that show something they have opened over themselves. HTML alone has no dialog, so in a
 * page these start at once, and do not sleep until somebody points at them. A test keeps the list true.
 */
export const opens: ReadonlySet<string> = new Set([
  "account.new-token",
  "account.second-factor",
  "alerts.muting",
  "audit.file",
  "audit.record",
  "channels.editing",
  "machines.adding",
  "machines.removing",
  "overview.notified",
  "overview.searching",
  "settings.deleting",
  "settings.leaving",
  "team.inviting",
  "team.removing",
]);
