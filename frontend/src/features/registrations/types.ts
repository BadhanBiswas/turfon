export type RegistrationStatus = "PENDING" | "APPROVED" | "REJECTED";

export const REGISTRATION_LABEL: Record<RegistrationStatus, string> = {
  PENDING: "Pending approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export type TournamentSummary = {
  id: string;
  name: string;
  venue: string;
  location: string;
  startDate: string;
  registrationDeadline: string;
  maxTeams: number;
  entryFee: number;
  approvedTeams: number;
  status: "OPEN" | "CLOSED" | "UPCOMING";
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
