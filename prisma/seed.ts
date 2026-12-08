// Run from backend/: npm run db:seed  (idempotent: uses upsert, never deletes)
import { PrismaClient } from "../backend/node_modules/@prisma/client";

const prisma = new PrismaClient();

const roles = [
  { key: "PLAYER", name: "Player" },
  { key: "TEAM_MANAGER", name: "Team Manager" },
  { key: "TURF_OWNER", name: "Turf Owner" },
  { key: "ADMIN", name: "Admin" },
];

async function main() {
  for (const r of roles) {
    await prisma.role.upsert({ where: { key: r.key }, update: {}, create: r });
  }
  await prisma.user.upsert({
    where: { email: "demo@turfon.dev" },
    update: {},
    create: { email: "demo@turfon.dev", name: "Demo User" },
  });
  const count = await prisma.game.count();
  if (count === 0) {
    await prisma.game.create({
      data: { location: "Dhanmondi", maxPlayers: 12, startsAt: new Date(Date.now() + 86400000) },
    });
  }

  const tournamentCount = await prisma.tournament.count();
  if (tournamentCount === 0) {
    await prisma.tournament.createMany({
      data: [
        { name: "Sylhet Winter Showdown", venue: "Green Field Turf", city: "Sylhet", description: "Group stage then knockout", format: "GROUP_KNOCKOUT", startsAt: new Date("2026-12-03"), registrationOpensAt: new Date("2026-11-01"), registrationDeadline: new Date("2026-11-28"), maxTeams: 12, entryFee: 0 },
        { name: "Dhaka Turf Cup", venue: "Dhanmondi Turf", city: "Dhaka", description: "Five-a-side knockout for local teams", format: "KNOCKOUT", startsAt: new Date("2026-12-20"), registrationOpensAt: new Date("2026-12-01"), registrationDeadline: new Date("2026-12-10"), maxTeams: 16, entryFee: 2000 },
        { name: "Chattogram Premier League", venue: "Port City Arena", city: "Chattogram", description: "Round robin league", format: "ROUND_ROBIN", startsAt: new Date("2027-01-09"), registrationOpensAt: new Date("2026-12-15"), registrationDeadline: new Date("2026-12-30"), maxTeams: 8, entryFee: 3000 },
        { name: "Dhaka Weekend League", venue: "Uttara Sports Hub", city: "Dhaka", description: "Weekly league", format: "LEAGUE", startsAt: new Date("2027-01-29"), registrationOpensAt: new Date("2026-12-01"), registrationDeadline: new Date("2027-01-14"), maxTeams: 10, entryFee: 1500 },
      ],
    });
  }

  // --- Feature 2: team registration demo data (idempotent) ---
  const admin = await prisma.role.findUniqueOrThrow({ where: { key: "ADMIN" } });
  const demo = await prisma.user.findUniqueOrThrow({ where: { email: "demo@turfon.dev" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: demo.id, roleId: admin.id } },
    update: {},
    create: { userId: demo.id, roleId: admin.id },
  });
  const organizer = await prisma.user.upsert({
    where: { email: "organizer@turfon.dev" },
    update: {},
    create: { email: "organizer@turfon.dev", name: "Demo Organizer" },
  });
  const captains = [
    { email: "captain1@turfon.dev", name: "Demo Captain 1", team: "Dhaka Strikers" },
    { email: "captain2@turfon.dev", name: "Demo Captain 2", team: "Uttara United" },
  ];
  for (const c of captains) {
    const user = await prisma.user.upsert({ where: { email: c.email }, update: {}, create: { email: c.email, name: c.name } });
    const team = await prisma.team.upsert({ where: { name: c.team }, update: {}, create: { name: c.team } });
    await prisma.teamMember.upsert({
      where: { teamId_userId: { teamId: team.id, userId: user.id } },
      update: {},
      create: { teamId: team.id, userId: user.id, role: "CAPTAIN" },
    });
  }
  // Tournaments created before Feature 2 get the demo organizer.
  await prisma.tournament.updateMany({ where: { organizerId: null }, data: { organizerId: organizer.id } });
}

main().finally(() => prisma.$disconnect());
