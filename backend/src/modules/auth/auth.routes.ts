
import type { FastifyInstance } from "fastify";

import {
    registerController,
    loginController,
    logoutController,
    meController
} from "./auth.controller.js";

type RegisterBody = {
    name: string;
    email: string;
    phone: string;
    password: string;
};

type LoginBody = {
    identifier: string;
    password: string;
};

const authRoutes = async (app: FastifyInstance) => {

    // Register a new account
    app.post<{ Body: RegisterBody }>("/register", async (request, reply) => {
        return registerController(app, request, reply);
    });

    // Login with email or phone
    app.post<{ Body: LoginBody }>("/login", async (request, reply) => {
        return loginController(app, request, reply);
    });

    // Logout
    app.post("/logout", async (request, reply) => {
        return logoutController(request, reply);
    });

    // Get currently logged-in user
    app.get("/me", async (request, reply) => {
        return meController(app, request, reply);
    });

};

export default authRoutes;
