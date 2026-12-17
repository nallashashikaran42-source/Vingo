
const calculateDeliveryEarning = (distance) => {
    if (distance <= 2) {
        return 20;
    }

    if (distance <= 5) {
        return 35;
    }

    if (distance <= 8) {
        return 50;
    }

    if (distance <= 12) {
        return 70;
    }

    // Above 12 km: ₹70 + ₹8 for every additional km
    return Number((70 + (distance - 12) * 8).toFixed(2));
};

export default calculateDeliveryEarning;
