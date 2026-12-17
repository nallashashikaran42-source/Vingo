
import mongoose from "mongoose";
import Order from "../models/order.model.js";

const deliveryTracking = (io, socket) => {

    // CUSTOMER JOINS THEIR OWN ORDER'S TRACKING ROOM
    socket.on("join-order-tracking", async ({ orderId } = {}) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(orderId)) {
                return socket.emit("tracking-error", {
                    message: "Invalid order ID"
                });
            }

            const order = await Order.findOne({
                _id: orderId,
                user: socket.userId,
                deliveryman: { $ne: null },
                deliveryStatus: "picked up",
                orderStatus: "out for delivery"
            }).select("_id");

            if (!order) {
                return socket.emit("tracking-error", {
                    message: "Tracking is not available for this order"
                });
            }

            const room = `order:${orderId}`;

            await socket.join(room);

            socket.emit("tracking-joined", {
                message: "Live tracking connected"
            });

        } catch (error) {
            console.error("JOIN TRACKING ERROR:", error);

            socket.emit("tracking-error", {
                message: "Unable to connect to tracking"
            });
        }
    });


    // DELIVERYMAN SENDS LOCATION UPDATES
    socket.on("delivery-location-update", async (data = {}) => {
        try {
            const { orderId, latitude, longitude } = data;

            if (
                !mongoose.Types.ObjectId.isValid(orderId) ||
                typeof latitude !== "number" ||
                typeof longitude !== "number" ||
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                return socket.emit("tracking-error", {
                    message: "Invalid location data"
                });
            }

            // Basic rate limit: one update every 1.5 seconds per socket
            const now = Date.now();

            if (
                socket.data.lastLocationAt &&
                now - socket.data.lastLocationAt < 1500
            ) {
                return;
            }

            const order = await Order.findOne({
                _id: orderId,
                deliveryman: socket.userId,
                deliveryStatus: "picked up",
                orderStatus: "out for delivery"
            }).select("_id");

            if (!order) {
                return socket.emit("tracking-error", {
                    message: "You are not assigned to an active delivery"
                });
            }

            socket.data.lastLocationAt = now;

            // Send location only to the customer's authorized order room
            io.to(`order:${orderId}`).emit("delivery-location", {
                orderId,
                latitude,
                longitude,
                updatedAt: new Date().toISOString()
            });

        } catch (error) {
            console.error("LOCATION UPDATE ERROR:", error);

            socket.emit("tracking-error", {
                message: "Unable to send location"
            });
        }
    });

};

export default deliveryTracking;
