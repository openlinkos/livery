import { ines, invitations, people, teams } from "../data/people.ts";
import { TeamClosedPage, TeamPage, type TeamPageProps } from "../pages/team.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, works } from "./shared.tsx";

const team = (props: Partial<TeamPageProps> = {}) =>
  framed(
    "team",
    <TeamPage
      people={people}
      teams={teams}
      invitations={invitations}
      onInvite={nothing}
      onChange={nothing}
      onRemove={nothing}
      onWithdraw={nothing}
      onSendAgain={works}
      onNewGroup={nothing}
      {...props}
    />,
  );

export const screens = {
  team: () => team(),
  "team.inviting": () => team({ defaultInviting: true }),
  "team.removing": () => {
    const [, , , , ravi] = people;
    return team(ravi && { defaultRemoving: ravi });
  },
  "team.no-access": () =>
    framed("team", <TeamClosedPage onAsk={nothing} />, { account: people[9] ?? ines }),
} satisfies Screens;
