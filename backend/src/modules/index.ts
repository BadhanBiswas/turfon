
import type { FastifyInstance } from "fastify";
import aiPlayerFinderRoutes from "./ai-player-finder/ai-player-finder.routes.js";
import playerProfilesRoutes from "./player-profiles/player-profiles.routes.js";
import authRoutes from "./auth/auth.routes.js";
import gamesRoutes from "./games/games.routes.js";
import demoUsersRoutes from "./demo-users/demo-users.routes.js";
import turfsRoutes from "./turfs/turfs.routes.js";
import bookingsRoutes from "./bookings/bookings.routes.js";
import tournamentsRoutes from "./tournaments/tournaments.routes.js";
import registrationsRoutes from "./registrations/registrations.routes.js";
import teamsRoutes from "./teams/teams.routes.js";
import fixturesRoutes from "./fixtures/fixtures.routes.js";
import mapsRoutes from "./maps/maps.routes.js";
import paymentsRoutes from "./payments/payments.routes.js";
import gamePaymentsRoutes from "./game-payments/game-payments.routes.js";

const registerModules = async (app: FastifyInstance) => {

    // Authentication API
    await app.register(authRoutes, {
        prefix: "/api/v1/auth"
    });

    // Player Profiles API
    await app.register(playerProfilesRoutes, {
        prefix: "/api/v1/player-profiles"
    });

    // Games API
    await app.register(gamesRoutes, {
        prefix: "/games"
    });

    // Demo Users API
    await app.register(demoUsersRoutes, {
        prefix: "/demo-users"
    });

    // Same demo users at the /api/v1 address
    await app.register(demoUsersRoutes, {
        prefix: "/api/v1/demo-users"
    });

    // Turfs API
    await app.register(turfsRoutes, {
        prefix: "/api/v1/turfs"
    });

    // Bookings API
    await app.register(bookingsRoutes, {
        prefix: "/api/v1/bookings"
    });

    // Tournaments API
    await app.register(tournamentsRoutes, {
        prefix: "/api/v1/tournaments"
    });

    // Tournament Registrations API
    await app.register(registrationsRoutes, {
        prefix: "/api/v1/tournaments"
    });

    // Teams API
    await app.register(teamsRoutes, {
        prefix: "/api/v1/teams"
    });

    // Fixtures API
    await app.register(fixturesRoutes, {
        prefix: "/api/v1/tournaments"
    });

    // Existing Turf Booking Payments API
    await app.register(paymentsRoutes, {
        prefix: "/api/v1/payments"
    });

    // Game Participation Payments API
    await app.register(gamePaymentsRoutes, {
        prefix: "/api/v1/game-payments"
    });
    // AI Assisted Player Finder API
    await app.register(aiPlayerFinderRoutes, {
        prefix: "/api/v1/ai-player-finder"
    });
    // Maps API
    await app.register(mapsRoutes, {
        prefix: "/api/v1/maps"
    });
};

export default registerModules;
