
import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import multer from "multer";
import { createServer } from "http";
import { Server } from "socket.io";

import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.routes.js";
import shopRouter from "./routes/shop.routes.js";
import itemRouter from "./routes/item.routes.js";
import orderRouter from "./routes/order.routes.js";
import { handleRazorpayWebhook } from "./controllers/order.controller.js";
import socketAuth from "./middlewares/socketAuth.js";
import deliveryTracking from "./socket/deliveryTracking.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 1985;

// SOCKET.IO CONFIGURATION
const io = new Server(httpServer, {
    cors: {
        origin:[ "http://localhost:5173",
         "https://vingo-five.vercel.app"],
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Make Socket.IO available to controllers through Express
app.set("io", io);

// SOCKET AUTHENTICATION
io.use(socketAuth);

io.on("connection", async (socket) => {
    console.log("Authenticated socket connected:", socket.userId);

    // Each user joins their own private room
    socket.join(`user:${socket.userId}`);

    deliveryTracking(io, socket);

    socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.userId);
    });
});
// MIDDLEWARE
app.use(cors({
    origin: ["http://localhost:5173", "https://vingo-five.vercel.app"],
    credentials: true
}));

// Razorpay signatures must be checked against the original raw request body.
app.post(
    "/api/order/razorpay/webhook",
    express.raw({ type: "application/json" }),
    handleRazorpayWebhook
);

app.use(express.json());
app.use(cookieParser());

// ROUTES
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/shop", shopRouter);
app.use("/api/item", itemRouter);
app.use("/api/order", orderRouter);

// ERROR HANDLING
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                message: "Image must be smaller than 5 MB"
            });
        }
    }

    console.log("SERVER ERROR:", error);

    return res.status(500).json({
        message: "Something went wrong"
    });
});

// START SERVER
const startServer = async () => {
    try {
        await connectDB();

        httpServer.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log("Socket.IO server is ready");
        });

    } catch (error) {
        console.log("Database connection failed:", error);
    }
};

startServer();
