
import type { FastifyInstance } from "fastify";

import gamesRoutes from "./games/games.routes.js";
import demoUsersRoutes from "./demo-users/demo-users.routes.js";
import turfsRoutes from "./turfs/turfs.routes.js";
import bookingsRoutes from "./bookings/bookings.routes.js";

const registerModules = async (app: FastifyInstance) => {

    // Games API
    await app.register(gamesRoutes, {
        prefix: "/games"
    });

    // Demo Users API
    await app.register(demoUsersRoutes, {
        prefix: "/demo-users"
    });
    //turfsroutes api
    await app.register(turfsRoutes, {
        prefix: "/api/v1/turfs",
    });
    //bookingsroutes api
    await app.register(bookingsRoutes, {
        prefix: "/api/v1/bookings",
    });

};

export default registerModules;
