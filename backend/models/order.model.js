
import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    shop: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Shop",
        required: true
    },

    items: [
        {
            item: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Item",
                required: true
            },
            name: {
                type: String,
                required: true
            },
            image: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1
            }
        }
    ],

    deliveryAddress: {
        name: { type: String, required: true },
        mobile: { type: String, required: true },
        address: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        pincode: { type: String, required: true },

        latitude: { type: Number },
        longitude: { type: Number }

    },

    totalAmount: {
        type: Number,
        required: true
    },

    paymentMethod: {
        type: String,
        enum: ["cod", "razorpay", "mock"],
        default: "cod",
        required: true
    },

    paymentStatus: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending"
    },
    razorpayOrderId: {
        type: String,
        default: null
    },

    razorpayPaymentId: {
        type: String,
        default: null
    },
    mockTransactionId: {
        type: String,
        default: null
    },

    paymentCompletedAt: {
        type: Date,
        default: null
    },

    orderStatus: {
        type: String,
        enum: [
            "pending",
            "confirmed",
            "preparing",
            "out for delivery",
            "delivered",
            "cancelled"
        ],
        default: "pending"
    },
    deliveryman: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    deliveryStatus: {
        type: String,
        enum: [
            "pending",
            "accepted",
            "picked up",
            "delivered"
        ],
        default: "pending"
    },
    deliveryDistanceKm: {
        type: Number,
        default: null
    },

    deliveryEarning: {
        type: Number,
        default: null
    },

    deliveredAt: {
        type: Date,
        default: null
    },
    deliveryOtpHash: {
        type: String,
        default: null,
        select: false
    },
    deliveryOtpVerified: {
        type: Boolean,
        default: false
    },

    deliveryOtpAttempts: {
        type: Number,
        default: 0
    },
    deliveryOtpEncrypted: {
        type: String,
        default: null,
        select: false
    }

}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema);

export default Order;
