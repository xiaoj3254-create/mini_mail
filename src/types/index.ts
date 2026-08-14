export interface ApiProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  images: string[];
  categoryId: number;
  category?: { id: number; name: string; slug: string };
  createdAt: string;
  updatedAt: string;
}

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface ApiCartItem {
  id: number;
  productId: number;
  quantity: number;
  product: ApiProduct;
}

export interface ApiOrder {
  id: number;
  userId: number;
  status: string;
  originalAmount: number;
  discountRate: number;
  totalAmount: number;
  membershipLevel: number;
  createdAt: string;
  updatedAt: string;
  items: ApiOrderItem[];
}

export interface ApiOrderItem {
  id: number;
  productId: number | null;
  productName: string;
  price: number;
  quantity: number;
}

export interface ApiUser {
  id: number;
  email: string;
  name: string;
  role: string;
  totalSpent: number;
  membershipLevel: number;
}
