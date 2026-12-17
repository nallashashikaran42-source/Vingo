
import express from "express";
import isAuth from "../middlewares/isAuth.js";

import {
    placeOrder,
    getMyOrders,
    getShopOrders,
    updateOrderStatus,
    createRazorpayOrder,
    verifyRazorpayPayment
} from "../controllers/order.controller.js";
import {
    getAvailableOrders,
    acceptDeliveryOrder,
    updateDeliveryStatus,
    getMyDeliveries,
    getDeliverymanEarnings
} from "../controllers/order.controller.js";
import isDeliveryman from "../middlewares/isDeliveryman.js";


const orderRouter = express.Router();

// Customer routes
orderRouter.post("/place-order", isAuth, placeOrder);
orderRouter.post("/razorpay/create-order/:orderId", isAuth, createRazorpayOrder);
orderRouter.post("/razorpay/verify-payment/:orderId", isAuth, verifyRazorpayPayment);
orderRouter.get("/my-orders", isAuth, getMyOrders);

// Restaurant owner routes
orderRouter.get("/shop-orders", isAuth, getShopOrders);
orderRouter.put("/update-status/:orderId", isAuth, updateOrderStatus);
// Deliveryman routes
orderRouter.get("/available-orders", isAuth, getAvailableOrders);
orderRouter.put("/accept-order/:orderId",isAuth, acceptDeliveryOrder);
orderRouter.put("/update-delivery-status/:orderId", isAuth, updateDeliveryStatus);
orderRouter.get("/my-deliveries", isAuth, isDeliveryman, getMyDeliveries);
orderRouter.get("/deliveryman-earnings", isAuth, isDeliveryman, getDeliverymanEarnings);

export default orderRouter;
