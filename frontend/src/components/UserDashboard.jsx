
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { addToCart } from "../redux/cartSlice";
import { serverUrl } from "../config";
import {
  FaSearch,
  FaPlus,
  FaStore,
  FaMapMarkerAlt
} from "react-icons/fa";

const categories = [
  "All",
  "Snacks",
  "Main Course",
  "Desserts",
  "Pizza",
  "Burgers",
  "Sandwiches",
  "South Indian",
  "North Indian",
  "Chinese",
  "Fast Food",
  "Others"
];

function UserDashboard() {
  const { city } = useSelector(state => state.user);

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const dispatch = useDispatch();

  // Fetch all restaurants
  useEffect(() => {
    const fetchShops = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await axios.get(
          `${serverUrl}/api/shop/get-all`,
          { withCredentials: true }
        );

        setShops(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        console.log("Fetch shops error:", error);
        setError(
          error.response?.data?.message ||
          "Unable to load restaurants. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchShops();
  }, []);

  // Filter restaurants and food items

  const filteredShops = useMemo(() => {
    return shops.map(shop => {
      const shopMatchesSearch =
        shop.name?.toLowerCase().includes(search.toLowerCase()) ||
        shop.city?.toLowerCase().includes(search.toLowerCase());

      const items = (shop.items || []).filter(item => {
        const matchesCategory =
          selectedCategory === "All" ||
          item.category === selectedCategory;

        const matchesItemSearch =
          item.name?.toLowerCase().includes(search.toLowerCase());

        return (
          matchesCategory &&
          (
            !search ||
            matchesItemSearch ||
            shopMatchesSearch
          )
        );
      });

      return {
        ...shop,
        items
      };
    }).filter(shop => shop.items.length > 0);
  }, [shops, search, selectedCategory]);

  // Add item to cart
  const handleAddToCart = (item, shop) => {
    dispatch(addToCart({
      item,
      shopName: shop.name,
      shopId: shop._id
    }));
  };
  return (
    <div className="w-full min-h-screen bg-[#fff9f6] px-4 md:px-10 pt-8 pb-16">

      {/* Welcome Section */}
      <div className="max-w-7xl mx-auto mt-16">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800">
            Delicious food, delivered.
          </h1>

          <p className="text-gray-500 mt-2">
            Discover restaurants and your favourite meals.
          </p>

          {city && (
            <p className="flex items-center gap-2 text-[#ff4d2d] mt-3">
              <FaMapMarkerAlt />
              {city}
            </p>
          )}
        </div>

        {/* Search */}
        <div className="flex items-center bg-white border border-orange-100 rounded-2xl px-4 py-3 shadow-sm mb-8">
          <FaSearch className="text-[#ff4d2d]" />

          <input
            type="text"
            placeholder="Search restaurants or food..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full outline-none px-3 text-gray-700"
          />
        </div>

        {/* Categories */}
        <div className="mb-10">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            Explore Categories
          </h2>

          <div className="flex gap-3 overflow-x-auto pb-3">
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition ${selectedCategory === category
                    ? "bg-[#ff4d2d] text-white shadow-md"
                    : "bg-white text-gray-600 border border-orange-100 hover:border-[#ff4d2d]"
                  }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Restaurants */}
        <div>
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-2xl font-bold text-gray-800">
              Restaurants near you
            </h2>

            <span className="text-sm text-gray-500">
              {filteredShops.length} restaurants
            </span>
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-500">
              Loading restaurants...
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="bg-[#ff4d2d] text-white px-5 py-2 rounded-xl"
              >
                Try Again
              </button>
            </div>
          ) : filteredShops.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl">
              <FaStore className="text-4xl text-gray-300 mx-auto mb-3" />
              <h3 className="text-xl font-semibold text-gray-700">
                No restaurants found
              </h3>
              <p className="text-gray-500 mt-2">
                Try another search or category.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {filteredShops.map(shop => (
                <div
                  key={shop._id}
                  className="bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-orange-50"
                >
                  {/* Shop Details */}
                  <div className="flex items-center gap-4 mb-6">
                    {shop.image ? (
                      <img
                        src={shop.image}
                        alt={shop.name}
                        className="w-20 h-20 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-orange-50 flex items-center justify-center">
                        <FaStore className="text-3xl text-[#ff4d2d]" />
                      </div>
                    )}

                    <div>
                      <h3 className="text-xl font-bold text-gray-800">
                        {shop.name}
                      </h3>

                      <p className="text-gray-500 text-sm mt-1">
                        {shop.address || shop.city || "Restaurant"}
                      </p>

                      <p className="text-gray-400 text-sm">
                        {shop.city}
                        {shop.state ? `, ${shop.state}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Food Items */}
                  {shop.items.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {shop.items.map(item => (
                        <div
                          key={item._id}
                          className="border border-orange-100 rounded-2xl overflow-hidden hover:shadow-md transition"
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-44 object-cover"
                            />
                          ) : (
                            <div className="w-full h-44 bg-orange-50 flex items-center justify-center text-[#ff4d2d]">
                              Food image unavailable
                            </div>
                          )}

                          <div className="p-4">
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="font-bold text-gray-800">
                                {item.name}
                              </h4>

                              <span className={`text-xs px-2 py-1 rounded-md ${item.foodType === "veg"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-red-50 text-red-600"
                                }`}>
                                {item.foodType || "Food"}
                              </span>
                            </div>

                            <p className="text-sm text-gray-400 mt-1">
                              {item.category}
                            </p>

                            <div className="flex justify-between items-center mt-4">
                              <span className="text-lg font-bold text-[#ff4d2d]">
                                ₹{item.price}
                              </span>

                              <button
                                onClick={() => handleAddToCart(item, shop)}
                                className="flex items-center gap-2 bg-[#ff4d2d] hover:bg-[#e64323] text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
                              >
                                <FaPlus />
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm">
                      No food items available in this category.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserDashboard;
