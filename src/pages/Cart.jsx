import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { validators, formatPhoneNumber } from "../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function Cart() {
  const navigate = useNavigate();
  const { isAuthenticated, user, token } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = () => {
    const stored = localStorage.getItem("workhive_cart");
    if (stored) {
      setCartItems(JSON.parse(stored));
    }
    setLoading(false);
  };

  const saveCart = (items) => {
    localStorage.setItem("workhive_cart", JSON.stringify(items));
    setCartItems(items);
    // Notify Navbar of cart update
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const updateQuantity = (index, delta) => {
    const updated = [...cartItems];
    const newQty = updated[index].quantity + delta;
    if (newQty <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index].quantity = newQty;
    }
    saveCart(updated);
  };

  const removeItem = (index) => {
    const updated = cartItems.filter((_, i) => i !== index);
    saveCart(updated);
    toast.success("Item removed from cart");
  };

  const clearCart = () => {
    localStorage.removeItem("workhive_cart");
    setCartItems([]);
    // Notify Navbar of cart update
    window.dispatchEvent(new Event("cartUpdated"));
    toast.success("Cart cleared");
  };

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.discountPrice || item.price;
    return sum + (price * item.quantity);
  }, 0);

  const taxRate = 0.05; // 5% GST
  const taxes = Math.round(subtotal * taxRate);
  const total = subtotal + taxes;

  const validateField = (field, value) => {
    switch (field) {
      case 'bookingDate':
        if (!value) return 'Please select a date';
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) return 'Date cannot be in the past';
        return null;
      case 'bookingTime':
        return validators.select(value, 'time slot');
      case 'address':
        return validators.required(value, 'Address') || validators.address(value);
      case 'phone':
        return validators.required(value, 'Phone number') || validators.phone(value);
      default:
        return null;
    }
  };

  const handleFieldChange = (field, value) => {
    let formattedValue = value;
    if (field === 'phone') {
      formattedValue = formatPhoneNumber(value);
      setPhone(formattedValue);
    } else if (field === 'bookingDate') {
      setBookingDate(value);
    } else if (field === 'bookingTime') {
      setBookingTime(value);
    } else if (field === 'address') {
      setAddress(value);
    }

    if (touched[field]) {
      setErrors(prev => ({ ...prev, [field]: validateField(field, formattedValue || value) }));
    }
  };

  const handleBlur = (field, value) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
  };

  const validateBookingForm = () => {
    const newErrors = {};
    const dateError = validateField('bookingDate', bookingDate);
    const timeError = validateField('bookingTime', bookingTime);
    const addressError = validateField('address', address);
    const phoneError = validateField('phone', phone);

    if (dateError) newErrors.bookingDate = dateError;
    if (timeError) newErrors.bookingTime = timeError;
    if (addressError) newErrors.address = addressError;
    if (phoneError) newErrors.phone = phoneError;

    setErrors(newErrors);
    setTouched({ bookingDate: true, bookingTime: true, address: true, phone: true });
    return Object.keys(newErrors).length === 0;
  };

  const getInputClass = (field) => {
    const baseClass = "w-full px-4 py-2 border rounded-lg focus:ring-2 transition";
    if (errors[field] && touched[field]) {
      return `${baseClass} border-red-500 focus:ring-red-500`;
    }
    if (touched[field] && !errors[field]) {
      return `${baseClass} border-green-500 focus:ring-green-500`;
    }
    return `${baseClass} border-gray-300 focus:ring-blue-500`;
  };

  const handleBooking = async () => {
    if (!isAuthenticated) {
      toast.error("Please login to proceed");
      navigate("/loginuser");
      return;
    }

    if (!validateBookingForm()) {
      toast.error("Please fix the errors in booking details");
      return;
    }

    if (cartItems.length === 0) {
      toast.error("Your cart is empty");
      return;
    }

    setProcessing(true);

    try {
      // Step 1: Create booking
      const bookingData = {
        items: cartItems.map(item => ({
          serviceId: item.serviceId,
          serviceTitle: item.serviceTitle,
          subServiceName: item.subServiceName,
          price: item.discountPrice || item.price,
          quantity: item.quantity
        })),
        scheduledDate: bookingDate,
        scheduledTime: bookingTime,
        address: address,
        phone: phone,
        subtotal,
        taxes,
        total
      };

      const bookingRes = await fetch(`${API_BASE}api/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bookingData),
      });

      if (!bookingRes.ok) {
        const err = await bookingRes.json();
        throw new Error(err.message || "Booking failed");
      }

      const bookingResult = await bookingRes.json();
      const bookingId = bookingResult.booking._id;

      // Step 2: Initiate payment
      toast.loading("Initiating payment...", { id: "payment" });

      const paymentRes = await fetch(`${API_BASE}api/payments/initiate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookingId }),
      });

      if (!paymentRes.ok) {
        const err = await paymentRes.json();
        toast.dismiss("payment");
        throw new Error(err.message || "Payment initiation failed");
      }

      const paymentResult = await paymentRes.json();

      if (paymentResult.success && paymentResult.paymentLink) {
        toast.dismiss("payment");
        toast.success("Redirecting to payment gateway...");

        // Save cart for recovery if payment fails
        localStorage.setItem("workhive_pending_booking", JSON.stringify({
          bookingId,
          merchantOrderId: paymentResult.merchantOrderId,
          cartItems,
          bookingDate,
          bookingTime,
          address,
          phone
        }));

        // Clear the cart
        clearCart();

        // Redirect to PhonePe payment page
        window.location.href = paymentResult.paymentLink;
      } else {
        toast.dismiss("payment");
        throw new Error("Failed to get payment link");
      }

    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-600"></div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 pt-20">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <ShoppingBag className="w-24 h-24 text-gray-300 mx-auto mb-6" />
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Your cart is empty</h1>
          <p className="text-gray-600 mb-8">
            Looks like you haven't added any services yet. Browse our services and add them to your cart.
          </p>
          <Link
            to="/instant-services"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Browse Services
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pt-20 pb-12 px-4 md:px-8 lg:px-16">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-800">Your Cart ({cartItems.length} items)</h1>
          <button
            onClick={clearCart}
            className="text-red-600 hover:text-red-700 text-sm font-medium"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cartItems.map((item, index) => (
              <div key={index} className="bg-white rounded-xl shadow p-4 md:p-6">
                <div className="flex gap-4">
                  {/* Image */}
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.subServiceName}
                      className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 md:w-24 md:h-24 bg-gray-200 rounded-lg flex items-center justify-center">
                      <ShoppingBag className="w-8 h-8 text-gray-400" />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{item.subServiceName}</h3>
                    <p className="text-sm text-gray-500">{item.serviceTitle}</p>

                    {item.duration && (
                      <p className="text-xs text-gray-400 mt-1">Duration: {item.duration}</p>
                    )}

                    <div className="flex items-center gap-3 mt-3">
                      {item.discountPrice ? (
                        <>
                          <span className="font-bold text-gray-800">₹{item.discountPrice}</span>
                          <span className="text-sm text-gray-400 line-through">₹{item.price}</span>
                        </>
                      ) : (
                        <span className="font-bold text-gray-800">₹{item.price}</span>
                      )}
                    </div>
                  </div>

                  {/* Quantity & Actions */}
                  <div className="flex flex-col items-end justify-between">
                    <button
                      onClick={() => removeItem(index)}
                      className="text-gray-400 hover:text-red-500 transition"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>

                    <div className="flex items-center gap-2 mt-4">
                      <button
                        onClick={() => updateQuantity(index, -1)}
                        className="w-8 h-8 flex items-center justify-center border rounded-lg hover:bg-gray-100"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(index, 1)}
                        className="w-8 h-8 flex items-center justify-center border rounded-lg hover:bg-gray-100"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Booking Details */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Booking Details</h2>

              {!isAuthenticated && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                  <p className="text-yellow-800 text-sm">
                    Please <Link to="/loginuser" className="font-medium underline">login</Link> to complete your booking.
                  </p>
                </div>
              )}

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => handleFieldChange('bookingDate', e.target.value)}
                    onBlur={() => handleBlur('bookingDate', bookingDate)}
                    min={new Date().toISOString().split('T')[0]}
                    className={getInputClass('bookingDate')}
                  />
                  {errors.bookingDate && touched.bookingDate && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} /> {errors.bookingDate}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Time <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={bookingTime}
                    onChange={(e) => handleFieldChange('bookingTime', e.target.value)}
                    onBlur={() => handleBlur('bookingTime', bookingTime)}
                    className={getInputClass('bookingTime')}
                  >
                    <option value="">Select time slot</option>
                    <option value="09:00 AM - 11:00 AM">09:00 AM - 11:00 AM</option>
                    <option value="11:00 AM - 01:00 PM">11:00 AM - 01:00 PM</option>
                    <option value="02:00 PM - 04:00 PM">02:00 PM - 04:00 PM</option>
                    <option value="04:00 PM - 06:00 PM">04:00 PM - 06:00 PM</option>
                    <option value="06:00 PM - 08:00 PM">06:00 PM - 08:00 PM</option>
                  </select>
                  {errors.bookingTime && touched.bookingTime && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} /> {errors.bookingTime}
                    </p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={address}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                    onBlur={() => handleBlur('address', address)}
                    rows={2}
                    placeholder="Enter your full address (minimum 10 characters)"
                    maxLength={200}
                    className={getInputClass('address')}
                  />
                  <div className="flex justify-between items-center mt-1">
                    {errors.address && touched.address ? (
                      <p className="text-red-500 text-xs flex items-center gap-1">
                        <AlertCircle size={12} /> {errors.address}
                      </p>
                    ) : (
                      <span></span>
                    )}
                    <span className="text-xs text-gray-400">{address.length}/200</span>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">+91</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      onBlur={() => handleBlur('phone', phone)}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`${getInputClass('phone')} pl-12`}
                    />
                  </div>
                  {errors.phone && touched.phone && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <AlertCircle size={12} /> {errors.phone}
                    </p>
                  )}
                  {!errors.phone && touched.phone && phone && (
                    <p className="text-green-500 text-xs mt-1 flex items-center gap-1">
                      <CheckCircle size={12} /> Valid phone number
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow p-6 sticky top-24">
              <h2 className="text-lg font-semibold mb-4">Order Summary</h2>

              <div className="space-y-3 mb-4">
                {cartItems.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.subServiceName} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      ₹{(item.discountPrice || item.price) * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <hr className="my-4" />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">GST (5%)</span>
                  <span>₹{taxes}</span>
                </div>
              </div>

              <hr className="my-4" />

              <div className="flex justify-between font-bold text-lg mb-6">
                <span>Total</span>
                <span>₹{total}</span>
              </div>

              <button
                onClick={handleBooking}
                disabled={processing || !isAuthenticated}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {processing ? "Processing..." : `Proceed to Pay ₹${total}`}
              </button>

              {!isAuthenticated && (
                <p className="text-center text-sm text-gray-500 mt-3">
                  <Link to="/loginuser" className="text-blue-600 hover:underline">
                    Login
                  </Link> to complete booking
                </p>
              )}

              <p className="text-xs text-gray-400 text-center mt-4">
                By proceeding, you agree to our Terms & Conditions
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
