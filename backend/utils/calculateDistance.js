
import axios from "axios";

const calculateDistance = async (start, end) => {
    try {
        const response = await axios.post(
            "https://api.heigit.org/openrouteservice/v2/directions/driving-car",
            {
                coordinates: [
                    [start.longitude, start.latitude],
                    [end.longitude, end.latitude]
                ],
                units: "km"
            },
            {
                headers: {
                    Authorization: process.env.ORS_API_KEY,
                    "Content-Type": "application/json"
                }
            }
        );

        const distance =
            response.data.routes[0].summary.distance;

        return Number(distance.toFixed(2));

    } catch (error) {
        console.error(
            "DISTANCE CALCULATION ERROR:",
            error.response?.data || error.message
        );

        throw new Error("Unable to calculate delivery distance");
    }
};

export default calculateDistance;
