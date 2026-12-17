import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();
// Create a transporter using SMTP
const transporter = nodemailer.createTransport({
  service: "gmail",
  port: 465,
  secure: true, // use SSL/TLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendOtpEmail = async (to, otp) => {
    await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: to,
        subject: "Your OTP for Password Reset",
        text: `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`,
    });
}