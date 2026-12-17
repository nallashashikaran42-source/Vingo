import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
    try {
        const cookieHeader = socket.handshake.headers.cookie;

        if (!cookieHeader) {
            return next(new Error("Authentication required"));
        }

        const cookies = Object.fromEntries(
            cookieHeader.split(";").map(cookie => {
                const [key, ...value] = cookie.trim().split("=");
                return [key, decodeURIComponent(value.join("="))];
            })
        );

        const token = cookies.token;

        if (!token) {
            return next(new Error("Token not found"));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.userId = decoded.id;

        next();

    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
};

export default socketAuth;