
import { useSelector } from "react-redux";
import UserDashboard from "../components/UserDashboard";
import OwnerDashboard from "../components/OwnerDashboard";
import DeliveryBoy from "../components/DeliveryBoy";
import Nav from "../components/Nav";

const Home = () => {
    const { userData } = useSelector((state) => state.user);

    const role = userData?.role?.toString().toLowerCase().replace(/[^a-z]/g, "");

    return (
        <div className="w-screen min-h-screen pt-25 flex flex-col items-center bg-amber-50">
            <Nav />

            {role === "user" && <UserDashboard />}

            {(role === "owner" || role === "admin") && <OwnerDashboard />}

            {(role === "deliveryman" || role === "deliveryboy" || role === "delivery") && (
                <DeliveryBoy />
            )}
        </div>
    );
};

export default Home;
