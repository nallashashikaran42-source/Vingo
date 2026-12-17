
import { createSlice } from "@reduxjs/toolkit";

const cartSlice = createSlice({
    name: "cart",
    initialState: {
        items: []
    },
    reducers: {
        addToCart: (state, action) => {
            const { item, shopName, shopId } = action.payload;

            const existingItem = state.items.find(
                cartItem => cartItem._id === item._id
            );

            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                state.items.push({
                    ...item,
                    shopName,
                    shopId,
                    quantity: 1
                });
            }
        },

        changeQuantity: (state, action) => {
            const { itemId, amount } = action.payload;

            const item = state.items.find(
                cartItem => cartItem._id === itemId
            );

            if (item) {
                item.quantity += amount;

                if (item.quantity <= 0) {
                    state.items = state.items.filter(
                        cartItem => cartItem._id !== itemId
                    );
                }
            }
        },

        clearCart: (state) => {
            state.items = [];
        }
    }
});

export const { addToCart, changeQuantity, clearCart } = cartSlice.actions;

export default cartSlice.reducer;
