import type { FastifyInstance } from "fastify";

import gamesRoutes from "./games/games.routes.js";
import demoUsersRoutes from "./demo-users/demo-users.routes.js";
import turfsRoutes from "./turfs/turfs.routes.js";
import bookingsRoutes from "./bookings/bookings.routes.js";
import tournamentsRoutes from "./tournaments/tournaments.routes.js";
import registrationsRoutes from "./registrations/registrations.routes.js";

const registerModules = async (app: FastifyInstance) => {

    // Games API
    await app.register(gamesRoutes, {
        prefix: "/games"
    });

    // Demo Users API
    await app.register(demoUsersRoutes, {
        prefix: "/demo-users"
    });

    // NEW: same demo users at the /api/v1 address (used by the registration pages)
    await app.register(demoUsersRoutes, {
        prefix: "/api/v1/demo-users"
    });

    //turfsroutes api
    await app.register(turfsRoutes, {
        prefix: "/api/v1/turfs",
    });
    //bookingsroutes api
    await app.register(bookingsRoutes, {
        prefix: "/api/v1/bookings",
    });

    // Tournaments API
    await app.register(tournamentsRoutes, {
        prefix: "/api/v1/tournaments",
    });
    await app.register(registrationsRoutes, {
        prefix: "/api/v1/tournaments",
    });

};
export default registerModules;