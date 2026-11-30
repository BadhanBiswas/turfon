import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRegistrationStatus } from "@/lib/data/tournaments";
import { FORMAT_LABELS } from "@/lib/validations/tournament";
import type { Tournament } from "@prisma/client";

const STATUS_STYLES = {
  OPEN: { label: "Registration open", variant: "default" as const },
  UPCOMING: { label: "Opens soon", variant: "secondary" as const },
  CLOSED: { label: "Registration closed", variant: "outline" as const },
};

const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function TournamentCard({ tournament }: { tournament: Tournament }) {
  const status = STATUS_STYLES[getRegistrationStatus(tournament)];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg">{tournament.name}</CardTitle>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        <CardDescription>
          {tournament.venue ? `${tournament.venue}, ` : ""}
          {tournament.location}
        </CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-2 text-sm">
        {tournament.description && (
          <p className="line-clamp-2 text-muted-foreground">
            {tournament.description}
          </p>
        )}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">Format</dt>
          <dd>{FORMAT_LABELS[tournament.format]}</dd>
          <dt className="text-muted-foreground">Starts</dt>
          <dd>{fmt.format(tournament.startDate)}</dd>
          <dt className="text-muted-foreground">Register by</dt>
          <dd>{fmt.format(tournament.registrationDeadline)}</dd>
          <dt className="text-muted-foreground">Teams</dt>
          <dd>Up to {tournament.maxTeams}</dd>
          <dt className="text-muted-foreground">Entry fee</dt>
          <dd>{tournament.entryFee === 0 ? "Free" : `৳${tournament.entryFee}`}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}
