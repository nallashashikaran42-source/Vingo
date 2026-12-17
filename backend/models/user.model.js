import mongoose from "mongoose";
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true
    },
    password: {
      type: String,
      required: function() {
        return this.authProvider === "local";
      }
    },
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local"
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true
    },
    mobile: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["user", "admin", "deliveryman"],
      default: "user"
    },
    resetOtp: {
      type: String
    },
    isOtpVerified: {
      type: Boolean,
      default: false
    },
    otpExpiry: {
      type: Date
    }
  },

  {
    timestamps: true
  }
);
const User = mongoose.model("User", userSchema);
export default User;