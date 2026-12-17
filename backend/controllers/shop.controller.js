import Shop from "../models/shop.model.js"
import "../models/item.model.js"   // registers the Item model so populate("items") works
import uploadOnCloudinary from "../utils/cloudinary.js"


export const createEditShop = async (req, res) => {
    try {
        const {
            name,
            city,
            state,
            address,
            latitude,
            longitude
        } = req.body;

        let image;

        if (req.file) {
            image = await uploadOnCloudinary(req.file.path);
        }

        let shop = await Shop.findOne({ owner: req.userId });

        const location = {};

        if (
            latitude !== undefined &&
            longitude !== undefined &&
            latitude !== "" &&
            longitude !== ""
        ) {
            const lat = Number(latitude);
            const lng = Number(longitude);

            if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lng) ||
                lat < -90 || lat > 90 ||
                lng < -180 || lng > 180
            ) {
                return res.status(400).json({
                    message: "Invalid shop coordinates"
                });
            }

            location.latitude = lat;
            location.longitude = lng;
        }

        if (!shop) {
            shop = await Shop.create({
                name,
                city,
                state,
                address,
                image,
                owner: req.userId,
                ...(Object.keys(location).length > 0 && { location })
            });
        } else {
            const updateData = {
                name,
                city,
                state,
                address
            };

            if (image) updateData.image = image;

            if (Object.keys(location).length > 0) {
                updateData.location = location;
            }

            shop = await Shop.findByIdAndUpdate(
                shop._id,
                updateData,
                { returnDocument: "after", runValidators: true }
            );
        }

        await shop.populate("owner items");

        return res.status(201).json(shop);

    } catch (error) {
        console.log("CREATE/EDIT SHOP ERROR:", error);

        return res.status(500).json({
            message: "Unable to create or update restaurant"
        });
    }
};


export const getMyShop = async (req, res) => {
    try {
        const shop = await Shop.findOne({ owner: req.userId }).populate("owner items")
        if (!shop) {
            return res.status(200).json(null)
        }
        return res.status(200).json(shop)
    } catch (error) {
        return res.status(500).json({ message: `get my shop error ${error}` })
    }
}


export const getAllShops = async (req, res) => {
    try {
        const shops = await Shop.find()
            .populate("items")

        return res.status(200).json(shops)

    } catch (error) {
        console.log("GET ALL SHOPS ERROR:", error)

        return res.status(500).json({
            message: `Get all shops error: ${error.message}`
        })
    }
}
