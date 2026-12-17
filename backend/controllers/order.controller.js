
import mongoose from "mongoose";
import Order from "../models/order.model.js";
import Item from "../models/item.model.js";
import Shop from "../models/shop.model.js";
import calculateDistance from "../utils/calculateDistance.js";
import calculateDeliveryEarning from "../utils/calculateDeliveryEarning.js";
import {
    generateDeliveryOtp,
    decryptDeliveryOtp,
    verifyDeliveryOtp
} from "../utils/deliveryOtp.js";
import crypto from "crypto";
import Razorpay from "razorpay";

const getRazorpayClient = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        return null;
    }

    return new Razorpay({
        key_id: keyId,
        key_secret: keySecret
    });
};

// PLACE ORDER


export const placeOrder = async (req, res) => {
    try {
        const { shopId, items, deliveryAddress, paymentMethod } = req.body;

        if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
            return res.status(400).json({ message: "Invalid restaurant" });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: "Your cart is empty" });
        }

        const requiredAddressFields = [
            "name", "mobile", "address", "city", "state", "pincode"
        ];

        if (
            !deliveryAddress ||
            requiredAddressFields.some(
                field => !deliveryAddress[field]?.toString().trim()
            )
        ) {
            return res.status(400).json({
                message: "Please provide complete delivery details"
            });
        }

        const selectedPayment = paymentMethod || "cod";

        if (!["cod", "razorpay"].includes(selectedPayment)) {
            return res.status(400).json({
                message: "Unsupported payment method"
            });
        }

        const shop = await Shop.findById(shopId);

        if (!shop) {
            return res.status(404).json({ message: "Restaurant not found" });
        }

        const itemIds = items.map(entry => entry.itemId);

        if (
            itemIds.some(id => !mongoose.Types.ObjectId.isValid(id)) ||
            new Set(itemIds.map(String)).size !== itemIds.length
        ) {
            return res.status(400).json({
                message: "Invalid or duplicate food items"
            });
        }

        for (const entry of items) {
            if (
                !Number.isInteger(entry.quantity) ||
                entry.quantity < 1 ||
                entry.quantity > 50
            ) {
                return res.status(400).json({
                    message: "Invalid item quantity"
                });
            }
        }

        const foodItems = await Item.find({
            _id: { $in: itemIds },
            shop: shopId
        });

        if (foodItems.length !== items.length) {
            return res.status(400).json({
                message: "Some food items are invalid or belong to another restaurant"
            });
        }

        let totalAmount = 0;

        const orderItems = items.map(entry => {
            const food = foodItems.find(
                food => food._id.toString() === entry.itemId
            );

            const itemTotal = food.price * entry.quantity;
            totalAmount += itemTotal;

            return {
                item: food._id,
                name: food.name,
                image: food.image,
                price: food.price,
                quantity: entry.quantity
            };
        });

        const { otp, hash, encrypted } = generateDeliveryOtp();

        const order = await Order.create({
            user: req.userId,
            shop: shopId,
            items: orderItems,
            deliveryAddress,
            totalAmount,
            paymentMethod: selectedPayment,
            paymentStatus: "pending",
            orderStatus: "pending",
            deliveryOtpHash: hash,
            deliveryOtpEncrypted: encrypted,
            deliveryOtpVerified: false,
            deliveryOtpAttempts: 0
        });
        // Notify restaurant owner about the new order
        if (selectedPayment === "cod") {
            const io = req.app.get("io");

            io.to(`user:${shop.owner}`).emit("new-order", {
                orderId: order._id,
                message: "You received a new order!"
            });
        }

        return res.status(201).json({
            message: selectedPayment === "cod"
                ? "Order placed successfully"
                : "Order created. Complete the Razorpay payment.",
            order,
            deliveryOtp: selectedPayment === "cod" ? otp : null
        });

    } catch (error) {
        console.log("PLACE ORDER ERROR:", error);

        return res.status(500).json({
            message: "Unable to place order"
        });
    }
};


// CREATE A RAZORPAY ORDER FOR AN EXISTING CUSTOMER ORDER
export const createRazorpayOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const razorpay = getRazorpayClient();

        if (!razorpay) {
            return res.status(503).json({
                message: "Razorpay is not configured on the server"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.userId,
            paymentMethod: "razorpay",
            paymentStatus: "pending",
            orderStatus: { $ne: "cancelled" }
        });

        if (!order) {
            return res.status(404).json({
                message: "Pending Razorpay order not found"
            });
        }

        const amount = Math.round(order.totalAmount * 100);

        if (!Number.isSafeInteger(amount) || amount < 100) {
            return res.status(400).json({
                message: "Razorpay payments must be at least ₹1"
            });
        }

        let razorpayOrder;

        if (order.razorpayOrderId) {
            razorpayOrder = await razorpay.orders.fetch(order.razorpayOrderId);

            if (
                razorpayOrder.amount !== amount ||
                razorpayOrder.currency !== "INR"
            ) {
                return res.status(409).json({
                    message: "Razorpay amount does not match this order"
                });
            }
        } else {
            razorpayOrder = await razorpay.orders.create({
                amount,
                currency: "INR",
                receipt: order._id.toString(),
                notes: {
                    appOrderId: order._id.toString(),
                    customerId: req.userId.toString()
                }
            });

            order.razorpayOrderId = razorpayOrder.id;
            await order.save();
        }

        return res.status(200).json({
            keyId: process.env.RAZORPAY_KEY_ID,
            order_id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            name: "Food Delivery",
            description: `Order ${order._id}`
        });
    } catch (error) {
        const razorpayError = {
            statusCode: error?.statusCode,
            code: error?.error?.code,
            description: error?.error?.description
        };
        console.error("CREATE RAZORPAY ORDER ERROR:", razorpayError);

        return res.status(502).json({
            message: razorpayError.description ||
                "Razorpay could not create the payment order. Check the backend logs."
        });
    }
};


// VERIFY RAZORPAY SIGNATURE AND CONFIRM THE CAPTURED PAYMENT
export const verifyRazorpayPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id: razorpayOrderId,
            razorpay_payment_id: razorpayPaymentId,
            razorpay_signature: razorpaySignature
        } = req.body;
        const { orderId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(orderId) ||
            !razorpayOrderId ||
            !razorpayPaymentId ||
            !razorpaySignature
        ) {
            return res.status(400).json({
                message: "Payment verification details are incomplete"
            });
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        const razorpay = getRazorpayClient();

        if (!keySecret || !razorpay) {
            return res.status(503).json({
                message: "Razorpay is not configured on the server"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            user: req.userId,
            paymentMethod: "razorpay"
        });

        if (!order || order.razorpayOrderId !== razorpayOrderId) {
            return res.status(404).json({
                message: "Razorpay order not found"
            });
        }

        if (order.paymentStatus === "paid") {
            if (order.razorpayPaymentId !== razorpayPaymentId) {
                return res.status(409).json({
                    message: "This order has already been paid"
                });
            }

            return res.status(200).json({
                message: "Payment already verified",
                order
            });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(409).json({
                message: "This order has been cancelled"
            });
        }

        const expectedSignature = crypto
            .createHmac("sha256", keySecret)
            .update(`${razorpayOrderId}|${razorpayPaymentId}`)
            .digest();
        const receivedSignature = Buffer.from(razorpaySignature, "hex");

        if (
            receivedSignature.length !== expectedSignature.length ||
            !crypto.timingSafeEqual(receivedSignature, expectedSignature)
        ) {
            return res.status(400).json({
                message: "Razorpay payment signature is invalid"
            });
        }

        const payment = await razorpay.payments.fetch(razorpayPaymentId);
        const expectedAmount = Math.round(order.totalAmount * 100);

        if (
            payment.order_id !== razorpayOrderId ||
            payment.amount !== expectedAmount ||
            payment.currency !== "INR"
        ) {
            return res.status(400).json({
                message: "Payment details do not match this order"
            });
        }

        if (payment.status !== "captured" && payment.captured !== true) {
            return res.status(409).json({
                message: "Payment is not captured yet. Please retry or contact support."
            });
        }

        const paidOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                user: req.userId,
                paymentStatus: "pending",
                orderStatus: { $ne: "cancelled" }
            },
            {
                $set: {
                    paymentStatus: "paid",
                    razorpayPaymentId,
                    paymentCompletedAt: new Date(),
                    orderStatus: "confirmed"
                }
            },
            { new: true, runValidators: true }
        );

        if (!paidOrder) {
            const latestOrder = await Order.findById(order._id);

            if (
                latestOrder?.paymentStatus === "paid" &&
                latestOrder.razorpayPaymentId === razorpayPaymentId
            ) {
                return res.status(200).json({
                    message: "Payment already verified",
                    order: latestOrder
                });
            }

            return res.status(409).json({
                message: "Order payment could not be confirmed"
            });
        }

        try {
            const shop = await Shop.findById(paidOrder.shop).select("owner");
            const io = req.app.get("io");

            if (shop && io) {
                io.to(`user:${shop.owner}`).emit("new-order", {
                    orderId: paidOrder._id,
                    message: "A new order has been paid successfully!"
                });
            }
        } catch (notificationError) {
            console.error("RAZORPAY ORDER NOTIFICATION ERROR:", notificationError);
        }

        return res.status(200).json({
            message: "Payment verified successfully",
            order: paidOrder
        });
    } catch (error) {
        console.error("RAZORPAY PAYMENT VERIFICATION ERROR:", {
            statusCode: error?.statusCode,
            code: error?.error?.code,
            description: error?.error?.description
        });

        return res.status(500).json({
            message: "Unable to verify Razorpay payment"
        });
    }
};


// HANDLE RAZORPAY CAPTURE EVENTS WHEN THE CUSTOMER BROWSER DOES NOT RETURN
export const handleRazorpayWebhook = async (req, res) => {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        const signature = req.get("x-razorpay-signature");

        if (!webhookSecret) {
            return res.status(503).json({
                message: "Razorpay webhook is not configured"
            });
        }

        if (!Buffer.isBuffer(req.body) || !signature) {
            return res.status(400).json({
                message: "Invalid Razorpay webhook request"
            });
        }

        const expectedSignature = crypto
            .createHmac("sha256", webhookSecret)
            .update(req.body)
            .digest();
        const receivedSignature = Buffer.from(signature, "hex");

        if (
            receivedSignature.length !== expectedSignature.length ||
            !crypto.timingSafeEqual(receivedSignature, expectedSignature)
        ) {
            return res.status(400).json({
                message: "Razorpay webhook signature is invalid"
            });
        }

        const event = JSON.parse(req.body.toString("utf8"));

        if (event.event !== "payment.captured") {
            return res.status(200).json({ received: true });
        }

        const payment = event.payload?.payment?.entity;

        if (
            !payment?.order_id ||
            !payment.id ||
            payment.status !== "captured" ||
            payment.captured !== true
        ) {
            return res.status(200).json({ received: true });
        }

        const order = await Order.findOne({
            razorpayOrderId: payment.order_id,
            paymentMethod: "razorpay"
        });

        if (!order) {
            return res.status(200).json({ received: true });
        }

        const expectedAmount = Math.round(order.totalAmount * 100);

        if (payment.amount !== expectedAmount || payment.currency !== "INR") {
            console.error("RAZORPAY WEBHOOK PAYMENT AMOUNT MISMATCH:", order._id);
            return res.status(400).json({
                message: "Razorpay payment does not match the order"
            });
        }

        if (order.paymentStatus === "paid") {
            return res.status(200).json({ received: true });
        }

        if (order.orderStatus === "cancelled") {
            return res.status(200).json({ received: true });
        }

        const paidOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                paymentStatus: "pending",
                orderStatus: { $ne: "cancelled" }
            },
            {
                $set: {
                    paymentStatus: "paid",
                    razorpayPaymentId: payment.id,
                    paymentCompletedAt: new Date(),
                    orderStatus: "confirmed"
                }
            },
            { new: true, runValidators: true }
        );

        if (paidOrder) {
            try {
                const shop = await Shop.findById(paidOrder.shop).select("owner");
                const io = req.app.get("io");

                if (shop && io) {
                    io.to(`user:${shop.owner}`).emit("new-order", {
                        orderId: paidOrder._id,
                        message: "A new order has been paid successfully!"
                    });
                }
            } catch (notificationError) {
                console.error("RAZORPAY WEBHOOK NOTIFICATION ERROR:", notificationError);
            }
        }

        return res.status(200).json({ received: true });
    } catch (error) {
        console.error("RAZORPAY WEBHOOK ERROR:", {
            statusCode: error?.statusCode,
            code: error?.error?.code,
            description: error?.error?.description || error?.message
        });

        return res.status(500).json({
            message: "Unable to process Razorpay webhook"
        });
    }
};





// GET CUSTOMER ORDERS

export const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.userId
        })
            .select("+deliveryOtpEncrypted")
            .populate("shop", "name image address city location")
            .sort({ createdAt: -1 });

        const customerOrders = orders.map(order => {
            const orderData = order.toObject();

            const paymentCompleted =
                order.paymentMethod === "cod" ||
                order.paymentStatus === "paid";

            orderData.deliveryOtp = (
                paymentCompleted &&
                !order.deliveryOtpVerified &&
                order.deliveryOtpEncrypted
            )
                ? decryptDeliveryOtp(order.deliveryOtpEncrypted)
                : null;

            delete orderData.deliveryOtpHash;
            delete orderData.deliveryOtpEncrypted;

            return orderData;
        });

        return res.status(200).json(customerOrders);

    } catch (error) {
        console.log("GET MY ORDERS ERROR:", error);

        return res.status(500).json({
            message: "Unable to fetch your orders"
        });
    }
};


// GET RESTAURANT OWNER ORDERS
export const getShopOrders = async (req, res) => {
    try {
        const shop = await Shop.findOne({
            owner: req.userId
        });

        if (!shop) {
            return res.status(404).json({
                message: "Restaurant not found"
            });
        }

        const orders = await Order.find({
            shop: shop._id
        })
            .populate("user", "name email mobile")
            .sort({ createdAt: -1 });

        return res.status(200).json(orders);

    } catch (error) {
        console.log("GET SHOP ORDERS ERROR:", error);

        return res.status(500).json({
            message: "Unable to fetch restaurant orders"
        });
    }
};


// UPDATE ORDER STATUS


export const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;

        const orderStatus = req.body.orderStatus
            ?.toString()
            .trim()
            .toLowerCase();

        const allowedStatuses = [
            "confirmed",
            "preparing",
            "out for delivery",
            "delivered",
            "cancelled"
        ];

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                message: "Invalid order status",
                receivedStatus: orderStatus
            });
        }

        const shop = await Shop.findOne({
            owner: req.userId
        });

        if (!shop) {
            return res.status(404).json({
                message: "Restaurant not found"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            shop: shop._id
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        // Prevent updating completed or cancelled orders
        if (
            order.orderStatus === "cancelled" ||
            order.orderStatus === "delivered"
        ) {
            return res.status(400).json({
                message: "This order can no longer be updated"
            });
        }

        // Online orders cannot be dispatched until payment is complete.
        if (
            orderStatus === "out for delivery" &&
            order.paymentMethod !== "cod" &&
            order.paymentStatus !== "paid"
        ) {
            return res.status(400).json({
                message: "Payment must be completed before dispatching this order"
            });
        }

        order.orderStatus = orderStatus;

        await order.save();
        // Notify deliverymen when a new order is ready for delivery
        if (orderStatus === "out for delivery") {
            try {
                const io = req.app.get("io");

                if (io) {
                    io.emit("new-available-order", {
                        orderId: order._id,
                        message: "A new order is available for delivery!"
                    });
                }
            } catch (notificationError) {
                console.error(
                    "DELIVERYMAN NOTIFICATION ERROR:",
                    notificationError
                );
            }
        }

        // Notify customer about the order status change
        try {
            const io = req.app.get("io");

            if (io) {
                io.to(`user:${order.user}`).emit(
                    "order-status-updated",
                    {
                        orderId: order._id,
                        orderStatus: order.orderStatus,
                        message: `Your order status is now ${order.orderStatus}`
                    }
                );
            }
        } catch (notificationError) {
            console.error(
                "ORDER STATUS NOTIFICATION ERROR:",
                notificationError
            );
        }

        return res.status(200).json({
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        console.log("UPDATE ORDER STATUS ERROR:", error);

        return res.status(500).json({
            message: "Unable to update order status"
        });
    }
};



// GET AVAILABLE ORDERS FOR DELIVERYMEN
export const getAvailableOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            orderStatus: "out for delivery",
            deliveryman: null,
            deliveryStatus: "pending",
            $or: [
                { paymentMethod: "cod" },
                { paymentMethod: "razorpay", paymentStatus: "paid" },
                { paymentMethod: "mock", paymentStatus: "paid" }
            ]
        })
            .populate("shop", "name image address city")
            .sort({ createdAt: -1 });

        return res.status(200).json(orders);

    } catch (error) {
        console.log("GET AVAILABLE ORDERS ERROR:", error);

        return res.status(500).json({
            message: "Unable to fetch available orders"
        });
    }
};


// ACCEPT DELIVERY ORDER
export const acceptDeliveryOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        // Atomic update: only one deliveryman can accept an order
        const order = await Order.findOneAndUpdate(
            {
                _id: orderId,
                orderStatus: "out for delivery",
                deliveryman: null,
                deliveryStatus: "pending"
            },
            {
                $set: {
                    deliveryman: req.userId,
                    deliveryStatus: "accepted"
                }
            },
            { returnDocument: "after" }
        )
            .populate("shop", "name image address city")
            .populate("user", "name mobile");

        if (!order) {
            return res.status(409).json({
                message: "This order is no longer available"
            });
        }

        return res.status(200).json({
            message: "Delivery order accepted successfully",
            order
        });

    } catch (error) {
        console.log("ACCEPT DELIVERY ORDER ERROR:", error);

        return res.status(500).json({
            message: "Unable to accept delivery order"
        });
    }
};


// UPDATE DELIVERY STATUS


export const updateDeliveryStatus = async (req, res) => {
    try {
        const { orderId } = req.params;

        const deliveryStatus = req.body.deliveryStatus
            ?.toString()
            .trim()
            .toLowerCase();

        const allowedStatuses = ["picked up", "delivered"];

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        if (!allowedStatuses.includes(deliveryStatus)) {
            return res.status(400).json({
                message: "Invalid delivery status"
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            deliveryman: req.userId,
            deliveryStatus: {
                $in: deliveryStatus === "picked up"
                    ? ["accepted"]
                    : ["picked up"]
            }
        }).select("+deliveryOtpHash");

        if (!order) {
            return res.status(404).json({
                message: "Assigned order not found or invalid status transition"
            });
        }

        // DELIVERYMAN PICKS UP THE ORDER
        if (deliveryStatus === "picked up") {
            order.deliveryStatus = "picked up";
            order.orderStatus = "out for delivery";

            await order.save();

            return res.status(200).json({
                message: "Order picked up successfully",
                order
            });
        }

        // OTP VERIFICATION
        const otp = req.body.otp?.toString().trim();

        if (!/^\d{6}$/.test(otp || "")) {
            return res.status(400).json({
                message: "Please enter a valid 6-digit delivery OTP"
            });
        }

        if (!order.deliveryOtpHash || order.deliveryOtpVerified) {
            return res.status(400).json({
                message: "Delivery OTP is unavailable or already verified"
            });
        }

        if (order.deliveryOtpAttempts >= 5) {
            return res.status(429).json({
                message: "Maximum OTP attempts reached. Contact support."
            });
        }

        const isValidOtp = verifyDeliveryOtp(
            otp,
            order.deliveryOtpHash
        );

        if (!isValidOtp) {
            order.deliveryOtpAttempts += 1;
            await order.save();

            return res.status(400).json({
                message: "Incorrect delivery OTP",
                remainingAttempts: 5 - order.deliveryOtpAttempts
            });
        }

        // OTP VERIFIED
        order.deliveryOtpVerified = true;

        const shop = await Shop.findById(order.shop);

        if (!shop) {
            order.deliveryOtpVerified = false;
            await order.save();

            return res.status(404).json({
                message: "Restaurant not found"
            });
        }

        const restaurantLocation = shop.location;
        const customerLocation = order.deliveryAddress;

        if (
            restaurantLocation?.latitude == null ||
            restaurantLocation?.longitude == null ||
            customerLocation?.latitude == null ||
            customerLocation?.longitude == null
        ) {
            order.deliveryOtpVerified = false;
            await order.save();

            return res.status(400).json({
                message: "Restaurant or customer GPS location is missing"
            });
        }

        // CALCULATE ROAD DISTANCE
        const distance = await calculateDistance(
            {
                latitude: restaurantLocation.latitude,
                longitude: restaurantLocation.longitude
            },
            {
                latitude: customerLocation.latitude,
                longitude: customerLocation.longitude
            }
        );

        // CALCULATE EARNINGS
        const earning = calculateDeliveryEarning(distance);

        order.deliveryStatus = "delivered";
        order.orderStatus = "delivered";
        order.deliveryDistanceKm = distance;
        order.deliveryEarning = earning;
        order.deliveredAt = new Date();

        await order.save();

        return res.status(200).json({
            message: "Delivery completed successfully",
            distance,
            earning,
            order
        });

    } catch (error) {
        console.log("UPDATE DELIVERY STATUS ERROR:", error);

        return res.status(500).json({
            message: "Unable to update delivery status",
            error: error.message
        });
    }
};



// GET MY ASSIGNED DELIVERIES
export const getMyDeliveries = async (req, res) => {
    try {
        const orders = await Order.find({
            deliveryman: req.userId
        })
            .populate("shop", "name image address city")
            .populate("user", "name email mobile")
            .sort({ createdAt: -1 });

        return res.status(200).json(orders);

    } catch (error) {
        console.log("GET MY DELIVERIES ERROR:", error);

        return res.status(500).json({
            message: "Unable to fetch assigned deliveries"
        });
    }
};


export const getDeliverymanEarnings = async (req, res) => {
    try {
        // Calculate today's date using Indian Standard Time
        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        const startOfDay = new Date(`${today}T00:00:00+05:30`);
        const endOfDay = new Date(
            startOfDay.getTime() + 24 * 60 * 60 * 1000
        );

        const result = await Order.aggregate([
            {
                $match: {
                    deliveryman: new mongoose.Types.ObjectId(req.userId),
                    deliveryStatus: "delivered"
                }
            },
            {
                $group: {
                    _id: null,

                    totalDeliveries: {
                        $sum: 1
                    },

                    totalEarnings: {
                        $sum: { $ifNull: ["$deliveryEarning", 0] }
                    },

                    todayDeliveries: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $gte: ["$deliveredAt", startOfDay] },
                                        { $lt: ["$deliveredAt", endOfDay] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    todayEarnings: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $gte: ["$deliveredAt", startOfDay] },
                                        { $lt: ["$deliveredAt", endOfDay] }
                                    ]
                                },
                                { $ifNull: ["$deliveryEarning", 0] },
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        const earnings = result[0] || {
            totalDeliveries: 0,
            totalEarnings: 0,
            todayDeliveries: 0,
            todayEarnings: 0
        };

        return res.status(200).json(earnings);

    } catch (error) {
        console.log("DELIVERYMAN EARNINGS ERROR:", error);

        return res.status(500).json({
            message: "Unable to fetch delivery earnings"
        });
    }
};




