import Item from "../models/item.model.js"
import Shop from "../models/shop.model.js"
import uploadOnCloudinary from "../utils/cloudinary.js"

export const addItem = async (req, res) => {
    try {
        const { name, category, foodType, price } = req.body

        let image

        if (req.file) {
            image = await uploadOnCloudinary(req.file.path)
        }

        const shop = await Shop.findOne({ owner: req.userId })

        if (!shop) {
            return res.status(400).json({
                message: "Shop not found"
            })
        }

        if (!image) {
            return res.status(400).json({
                message: "Food image is required"
            })
        }

        const item = await Item.create({
            name,
            category,
            foodType,
            price,
            image,
            shop: shop._id
        })

        shop.items.push(item._id)

        await shop.save()
        await shop.populate("owner items")

        return res.status(201).json(shop)

    } catch (error) {
        console.log("ADD ITEM ERROR:", error)

        return res.status(500).json({
            message: `Add item error: ${error.message}`
        })
    }
}


export const editItem = async (req, res) => {
    try {
        const itemId = req.params.itemId

        const { name, category, foodType, price } = req.body

        const updateData = {
            name,
            category,
            foodType,
            price
        }

        if (req.file) {
            updateData.image = await uploadOnCloudinary(req.file.path)
        }

        // Load the owner's shop first, so we can check the item belongs to it
        const shop = await Shop.findOne({ owner: req.userId })

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            })
        }

        // changed: returnDocument "after" replaces the deprecated "new: true",
        // and the filter makes sure the item belongs to this owner's shop
        const item = await Item.findOneAndUpdate(
            { _id: itemId, shop: shop._id },
            updateData,
            {
                returnDocument: "after",
                runValidators: true
            }
        )

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            })
        }

        await shop.populate("owner items")

        return res.status(200).json(shop)

    } catch (error) {
        console.log("EDIT ITEM ERROR:", error)

        return res.status(500).json({
            message: `Edit item error: ${error.message}`
        })
    }
}


export const deleteItem = async (req, res) => {
    try {
        const { itemId } = req.params

        const shop = await Shop.findOne({
            owner: req.userId
        })

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            })
        }

        // Only allow the owner to delete items belonging to their shop
        const item = await Item.findOneAndDelete({
            _id: itemId,
            shop: shop._id
        })

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            })
        }

        shop.items.pull(item._id)
        await shop.save()

        await shop.populate("owner items")

        return res.status(200).json({
            message: "Item deleted successfully",
            shop
        })

    } catch (error) {
        console.log("DELETE ITEM ERROR:", error)

        return res.status(500).json({
            message: `Delete item error: ${error.message}`
        })
    }
}



