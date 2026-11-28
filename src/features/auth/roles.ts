export const ROLE_KEYS = {
  PLAYER: "PLAYER",
  TURF_OWNER: "TURF_OWNER",
  TOURNAMENT_ORGANIZER: "TOURNAMENT_ORGANIZER",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;

export type RoleKey = (typeof ROLE_KEYS)[keyof typeof ROLE_KEYS];
