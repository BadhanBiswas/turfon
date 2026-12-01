
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Create demo users
  const ronaldo = await prisma.user.upsert({
    where: { email: "ronaldo@turfon.demo" },
    update: {},
    create: {
      email: "ronaldo@turfon.demo",
      name: "Cristiano Ronaldo",
      image: "/images/choshma_messi.jpg",
    },
  });

  const messi = await prisma.user.upsert({
    where: { email: "messi@turfon.demo" },
    update: {},
    create: {
      email: "messi@turfon.demo",
      name: "Lionel Messi",
      image: "/images/fokla_messi.jpg",
    },
  });

  const neymar = await prisma.user.upsert({
    where: { email: "neymar@turfon.demo" },
    update: {},
    create: {
      email: "neymar@turfon.demo",
      name: "Neymar Jr.",
      image: "/images/mini_ly.png",
    },
  });


  const salah = await prisma.user.upsert({
    where: { email: "salah@turfon.demo" },
    update: {},
    create: {
      email: "salah@turfon.demo",
      name: "Mohamed Salah",
    },
  });

  const haaland = await prisma.user.upsert({
    where: { email: "haaland@turfon.demo" },
    update: {},
    create: {
      email: "haaland@turfon.demo",
      name: "Erling Haaland",
    },
  });

  const debruyne = await prisma.user.upsert({
    where: { email: "debruyne@turfon.demo" },
    update: {},
    create: {
      email: "debruyne@turfon.demo",
      name: "Kevin De Bruyne",
    },
  });

  const mbappeJr = await prisma.user.upsert({
    where: { email: "mbappejr@turfon.demo" },
    update: {},
    create: {
      email: "mbappejr@turfon.demo",
      name: "Kylian Mbappe Jr.",
    },
  });

  const vinicius = await prisma.user.upsert({
    where: { email: "vinicius@turfon.demo" },
    update: {},
    create: {
      email: "vinicius@turfon.demo",
      name: "Vinicius Junior",
    },
  });

  // Create demo games
  const game1 = await prisma.game.upsert({
    where: { id: "demo-game-1" },
    update: { totalPrice: 600 },
    create: {
      id: "demo-game-1",
      hostId: ronaldo.id,
      location: "Dhanmondi, Dhaka",
      startsAt: new Date("2026-12-05T16:00:00+06:00"),
      endsAt: new Date("2026-12-05T18:00:00+06:00"),
      skillLevel: "Intermediate",
      maxPlayers: 14,
      positionsNeeded: "2 Defenders, 1 Goalkeeper",
      
totalPrice: 600,
    },
  });

  const game2 = await prisma.game.upsert({
    where: { id: "demo-game-2" },
    update: { totalPrice: 500 },
    create: {
      id: "demo-game-2",
      hostId: messi.id,
      location: "Gulshan, Dhaka",
      startsAt: new Date("2026-12-06T18:00:00+06:00"),
      endsAt: new Date("2026-12-06T20:00:00+06:00"),
      skillLevel: "Beginner",
      maxPlayers: 12,
      positionsNeeded: "3 Midfielders",
     
totalPrice: 700,
    },
  });

  const game3 = await prisma.game.upsert({
    where: { id: "demo-game-3" },
    update: { totalPrice: 700 },
    create: {
      id: "demo-game-3",
      hostId: neymar.id,
      location: "Banani, Dhaka",
      startsAt: new Date("2026-12-07T19:00:00+06:00"),
      endsAt: new Date("2026-12-07T21:00:00+06:00"),
      skillLevel: "Advanced",
      maxPlayers: 10,
      positionsNeeded: "1 Goalkeeper, 2 Defenders",
      
totalPrice: 700,
    },
  });



  // Add hosts and demo participants
  const participants = [
    { gameId: game1.id, userId: ronaldo.id },
    { gameId: game1.id, userId: messi.id },
    { gameId: game1.id, userId: neymar.id },

    { gameId: game2.id, userId: messi.id },
    { gameId: game2.id, userId: ronaldo.id },
    { gameId: game2.id, userId: neymar.id },

    { gameId: game3.id, userId: neymar.id },
    { gameId: game3.id, userId: ronaldo.id },
    { gameId: game3.id, userId: messi.id },
  ];

  for (const participant of participants) {
    await prisma.gameParticipant.upsert({
      where: {
        gameId_userId: {
          gameId: participant.gameId,
          userId: participant.userId,
        },
      },
      update: {},
      create: participant,
    });
  }

  console.log("Demo users and games created successfully!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
