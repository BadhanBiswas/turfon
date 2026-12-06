
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const games = await prisma.game.findMany({
      include: {
        host: true,
        _count: {
          select: {
            participants: true,
          },
        },
      },
      orderBy: {
        startsAt: "asc",
      },
    });

    const formattedGames = games.map((game) => ({
      id: game.id,
      hostName: game.host.name,
      hostImage: game.host.image,
      joinedPlayers: game._count.participants,
      maxPlayers: game.maxPlayers,
      positionsNeeded: game.positionsNeeded,
      location: game.location,
      dateTime: game.startsAt.toISOString(),
      endsAt: game.endsAt.toISOString(),
      level: game.skillLevel,
      price: Math.ceil(game.totalPrice / game._count.participants),
    }));

    return NextResponse.json(formattedGames);
  } catch (error) {
    console.error("Error fetching games:", error);

    return NextResponse.json(
      { error: "Failed to fetch games" },
      { status: 500 }
    );
  }
}


export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { gameId, userId } = body;

    if (!gameId || !userId) {
      return NextResponse.json(
        { error: "Game ID and User ID are required" },
        { status: 400 }
      );
    }

    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    if (!game) {
      return NextResponse.json(
        { error: "Game not found" },
        { status: 404 }
      );
    }

    if (game._count.participants >= game.maxPlayers) {
      return NextResponse.json(
        { error: "This game is already full" },
        { status: 400 }
      );
    }

    const existingParticipant = await prisma.gameParticipant.findUnique({
      where: {
        gameId_userId: {
          gameId,
          userId,
        },
      },
    });

    if (existingParticipant) {
      return NextResponse.json(
        { error: "You have already joined this game" },
        { status: 409 }
      );
    }

    await prisma.gameParticipant.create({
      data: {
        gameId,
        userId,
      },
    });

    const updatedGame = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        _count: {
          select: {
            participants: true,
          },
        },
      },
    });

    if (!updatedGame) {
      throw new Error("Could not retrieve updated game");
    }

    return NextResponse.json({
      message: "Successfully joined the game",
      joinedPlayers: updatedGame._count.participants,
      maxPlayers: updatedGame.maxPlayers,
      price: Math.ceil(
        updatedGame.totalPrice / updatedGame._count.participants
      ),
    });

  } catch (error) {
    console.error("Error joining game:", error);

    return NextResponse.json(
      { error: "Failed to join game" },
      { status: 500 }
    );
  }
}
