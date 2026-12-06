
import type { FastifyInstance } from "fastify";

import gamesRoutes from "./games/games.routes.js";
import demoUsersRoutes from "./demo-users/demo-users.routes.js";

const registerModules = async (app: FastifyInstance) => {

    // Games API
    await app.register(gamesRoutes, {
        prefix: "/games"
    });

    // Demo Users API
    await app.register(demoUsersRoutes, {
        prefix: "/demo-users"
    });

};

export default registerModules;
