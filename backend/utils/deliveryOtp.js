
import crypto from "crypto";

const getEncryptionKey = () => {
    const secret = process.env.DELIVERY_OTP_SECRET;

    if (!secret) {
        throw new Error("DELIVERY_OTP_SECRET is missing from .env");
    }

    return crypto.createHash("sha256").update(secret).digest();
};

export const generateDeliveryOtp = () => {
    const otp = crypto.randomInt(100000, 1000000).toString();

    const hash = crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex");

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        getEncryptionKey(),
        iv
    );

    let encrypted = cipher.update(otp, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag().toString("hex");

    return {
        otp,
        hash,
        encrypted: `${iv.toString("hex")}:${authTag}:${encrypted}`
    };
};

export const decryptDeliveryOtp = (encryptedOtp) => {
    if (!encryptedOtp || typeof encryptedOtp !== "string") {
        return null;
    }

    const parts = encryptedOtp.split(":");

    if (parts.length !== 3) {
        throw new Error("Invalid encrypted delivery OTP");
    }

    const [ivHex, authTagHex, encrypted] = parts;

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        getEncryptionKey(),
        Buffer.from(ivHex, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
};

export const verifyDeliveryOtp = (otp, storedHash) => {
    const submittedHash = crypto
        .createHash("sha256")
        .update(otp)
        .digest();

    const originalHash = Buffer.from(storedHash, "hex");

    return (
        originalHash.length === submittedHash.length &&
        crypto.timingSafeEqual(originalHash, submittedHash)
    );
};
