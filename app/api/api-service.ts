import { apiClient } from './AxiosInstance';
import { CART, CATEGORIES, ADDRESSES, ORDERS, PAYMENTS, PRODUCTS, USER, CONTACTS, COUPONS } from './endpoints';

export const getCart = async () => {
    try {
        const response = await apiClient.get(CART);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching cart:", error);
        throw error;
    }
};

export const addToCart = async (data: { productId: string; quantity: number }) => {
    try {
        const response = await apiClient.post(CART, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error adding to cart:", error);
        throw error;
    }
};

export const updateCartItem = async (data: { productId: string; quantity: number }) => {
    try {
        const response = await apiClient.put(CART, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error updating cart:", error);
        throw error;
    }
};

export const removeFromCart = async (productId: string) => {
    try {
        const response = await apiClient.delete(`${CART}/${productId}`);
        return response.data;
    } catch (error) {
        console.error("❌ Error removing from cart:", error);
        throw error;
    }
};

export const clearCart = async () => {
    try {
        const response = await apiClient.delete(CART);
        return response.data;
    } catch (error) {
        console.error("❌ Error clearing cart:", error);
        throw error;
    }
};

export const getAllCategories = async () => {
    try {
        const response = await apiClient.get(CATEGORIES);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching categories:", error);
        throw error;
    }
};

export const getAllAddresses = async () => {
    try {
        const response = await apiClient.get(ADDRESSES);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching addresses:", error);
        throw error;
    }
};

export const createAddress = async (data: any) => {
    try {
        const response = await apiClient.post(ADDRESSES, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error creating address:", error);
        throw error;
    }
};

export const editAddress = async (addressId: string, data: any) => {
    try {
        const response = await apiClient.put(`${ADDRESSES}/${addressId}`, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error updating address:", error);
        throw error;
    }
};

export const removeAddress = async (addressId: string) => {
    try {
        const response = await apiClient.delete(`${ADDRESSES}/${addressId}`);
        return response.data;
    } catch (error) {
        console.error("❌ Error deleting address:", error);
        throw error;
    }
};

export const validateCoupon = async (data: { code: string; subtotal: number }) => {
    const response = await apiClient.post(`${COUPONS}/validate`, data);
    return response.data;
};

export const placeOrderFromCart = async (data: { items: any[], address: any, couponCode?: string, paymentMethod?: 'PREPAID' | 'COD' }) => {
    try {
        const response = await apiClient.post(ORDERS, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error placing order:", error);
        throw error;
    }
};

export const buyNow = async (data: { productId: string; quantity: number; address: any; couponCode?: string; variantId?: string; paymentMethod?: 'PREPAID' | 'COD' }) => {
    try {
        const response = await apiClient.post(`${ORDERS}/buy-now`, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error with buy now:", error);
        throw error;
    }
};

export const createPaymentOrder = async (orderId: string, returnUrl?: string) => {
    try {
        const response = await apiClient.post(`${PAYMENTS}/create-order`, { orderId, ...(returnUrl ? { returnUrl } : {}) });
        return response.data;
    } catch (error) {
        console.error("❌ Error creating payment order:", error);
        throw error;
    }
};

export const createOneClickOrder = async (data: {
    productId?: string;
    quantity?: number;
    items?: { productId: string; quantity: number }[];
    addressId?: string;
    couponCode?: string;
    returnUrl?: string;
}) => {
    try {
        const response = await apiClient.post(`${PAYMENTS}/one-click`, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error creating 1-click checkout order:", error);
        throw error;
    }
};

export const verifyPayment = async (data: { orderId: string; guestSessionId?: string }) => {
    try {
        const response = await apiClient.post(`${PAYMENTS}/verify`, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error verifying payment:", error);
        throw error;
    }
};

export const syncPaymentStatus = async (data: { orderId: string; guestSessionId?: string; reason?: string }) => {
    try {
        const response = await apiClient.post(`${PAYMENTS}/sync-status`, data);
        return response.data;
    } catch (error) {
        console.warn("⚠️ Could not sync payment status:", error);
        return null;
    }
};

export interface DeliveryServiceabilityResponse {
    success: boolean;
    serviceable: boolean;
    pincode: string;
    isOda?: boolean;
    city?: string;
    state?: string;
    prepaidAvailable?: boolean;
    codAvailable?: boolean;
    estimatedDays?: string;
    estimatedDateRange?: string;
    shippingInfo?: {
        freeShippingAbove: number;
        standardFee: number;
    };
    message?: string;
}

export const checkDeliveryServiceability = async (pincode: string): Promise<DeliveryServiceabilityResponse> => {
    const cleanPincode = String(pincode || '').replace(/\D/g, '').slice(0, 6);
    const response = await apiClient.get(`${ORDERS}/serviceability/${encodeURIComponent(cleanPincode)}`);
    return response.data;
};

export const getAllProducts = async (params?: any) => {
    try {
        const response = await apiClient.get(PRODUCTS, { params });
        return response; // returning the whole response as before, some code expects { data: ... }
    } catch (error) {
        console.error("❌ Error fetching products:", error);
        throw error;
    }
};

const isObjectId = (value: string) => /^[a-f\d]{24}$/i.test(value);

export const getProductById = async (id: string) => {
    try {
        const endpoint = isObjectId(id) ? `${PRODUCTS}/id/${id}` : `${PRODUCTS}/${id}`;
        const response = await apiClient.get(endpoint);
        return response;
    } catch (error: any) {
        if (error.response?.status === 404 || error.response?.status === 500) {
            try {
                const allRes = await apiClient.get(PRODUCTS, { params: { limit: 1000 } });
                const products = allRes.data?.data || [];
                const found = products.find((p: any) => p._id === id || p.id === id || p.slug === id);
                if (found) return { data: { data: found } };
            } catch {
                // Fall through to rethrow the original error
            }
        }
        console.error("❌ Error fetching product by ID:", error);
        throw error;
    }
};

export const getProductBySlug = async (slug: string) => {
    try {
        const endpoint = isObjectId(slug) ? `${PRODUCTS}/id/${slug}` : `${PRODUCTS}/${slug}`;
        const response = await apiClient.get(endpoint);
        return response;
    } catch (err: any) {
        if (err.response?.status === 404) {
            const allRes = await apiClient.get(PRODUCTS, { params: { limit: 1000 } });
            const products = allRes.data?.data || [];
            const found = products.find((p: any) => p.slug === slug || p.id === slug || p._id === slug);
            if (found) return { data: { data: found } };
        }
        console.error("❌ Error fetching product by slug:", err);
        throw err;
    }
};

export const getRelatedProducts = async (id: string) => {
    try {
        const response = await apiClient.get(`${PRODUCTS}/${id}/related`);
        return response;
    } catch (error) {
        console.error("❌ Error fetching related products:", error);
        throw error;
    }
};

export const getUserProfile = async () => {
    try {
        const response = await apiClient.get(`${USER}/profile`);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching user profile:", error);
        throw error;
    }
};

export const updateUserProfileData = async (data: any) => {
    try {
        const response = await apiClient.put(`${USER}/profile`, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error updating user profile:", error);
        throw error;
    }
};

export const createContact = async (data: { name: string; email: string; phone: string; subject: string; message: string }) => {
    try {
        const response = await apiClient.post(CONTACTS, data);
        return response.data;
    } catch (error) {
        console.error("❌ Error creating contact:", error);
        throw error;
    }
};

export const checkStock = async (items: any[]) => {
    try {
        const response = await apiClient.post(`${PRODUCTS}/check-stock`, { items });
        return response.data;
    } catch (error) {
        console.error("❌ Error checking stock:", error);
        throw error;
    }
};

export const getOrderById = async (id: string) => {
    try {
        const response = await apiClient.get(`${ORDERS}/${id}`);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching order by ID:", error);
        throw error;
    }
};

export const trackOrderByReference = async (reference: string) => {
    try {
        const cleanRef = encodeURIComponent(reference.trim());
        const response = await apiClient.get(`${ORDERS}/track/${cleanRef}`);
        return response.data;
    } catch (error) {
        console.error("❌ Error tracking order:", error);
        throw error;
    }
};

export const getAllBlogs = async () => {
    try {
        const response = await apiClient.get('/blogs');
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching blogs:", error);
        throw error;
    }
};

export const getBlogBySlug = async (slug: string) => {
    try {
        const response = await apiClient.get(`/blogs/${slug}`);
        return response.data;
    } catch (error) {
        console.error("❌ Error fetching blog by slug:", error);
        throw error;
    }
};
