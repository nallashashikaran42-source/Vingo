
import "dotenv/config";
import calculateDistance from "./utils/calculateDistance.js";

const test = async () => {
    try {
        const distance = await calculateDistance(
            {
                latitude: 17.3850,
                longitude: 78.4867
            },
            {
                latitude: 17.4401,
                longitude: 78.3489
            }
        );

        console.log("Road Distance:", distance, "KM");

    } catch (error) {
        console.log("Test failed:", error.message);
    }
};

test();
