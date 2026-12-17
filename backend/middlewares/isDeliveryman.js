
import User from "../models/user.model.js";

const isDeliveryman = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId).select("role");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.role !== "deliveryman") {
            return res.status(403).json({
                message: "Access denied. Deliveryman only."
            });
        }

        next();

    } catch (error) {
        console.log("DELIVERYMAN AUTH ERROR:", error);

        return res.status(500).json({
            message: "Unable to verify deliveryman access"
        });
    }
};

export default isDeliveryman;
