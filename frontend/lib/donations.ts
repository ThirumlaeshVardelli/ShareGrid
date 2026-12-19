import { BookOpen, Carrot, Package, Shirt, Sofa, Soup } from "lucide-react";
import { ApiError } from "./account";
export const categories = {
  Food: {
    icon: Soup,
    label: "Storage & allergens",
    hint: "How it was stored and any known allergens",
    unit: "meals",
  },
  Groceries: {
    icon: Carrot,
    label: "Packaging & storage",
    hint: "Sealed packs, storage instructions",
    unit: "packs",
  },
  Clothes: {
    icon: Shirt,
    label: "Size & condition",
    hint: "Adult M, freshly washed",
    unit: "items",
  },
  Books: {
    icon: BookOpen,
    label: "Language & reading level",
    hint: "English, ages 8–12",
    unit: "books",
  },
  Furniture: {
    icon: Sofa,
    label: "Dimensions & condition",
    hint: "Width, depth, height and wear",
    unit: "items",
  },
  Essentials: {
    icon: Package,
    label: "Contents & condition",
    hint: "What’s included and condition",
    unit: "sets",
  },
};
export type Category = keyof typeof categories;
export const categoryNames = Object.keys(categories) as Category[];
export type Listing = {
  id: string;
  title: string;
  category: Category;
  description: string;
  detail: string;
  area: string;
  quantity: number;
  distributed: number;
  unit: string;
  partial: boolean;
  available: string;
  pickup_end: string;
  expiry: string;
  prepared: string | null;
  photos: string;
  status: "ACTIVE" | "CANCELLED" | "COMPLETED" | "EXPIRED";
  version: number;
};
export type Owned = Listing & {
  contact: string;
  address: string;
  history: {
    version: number;
    action: string;
    occurred: string;
    quantity: number;
    distributed: number;
  }[];
};
export type Results = { total: number; items: Listing[] };
export type Mine = Results & {
  active: number;
  completed: number;
  contributed: number;
};
export const imageUrl = (id: string) => "/api/v1/donations/images/" + id;
export function date(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
export function problem(e: unknown) {
  switch (e instanceof ApiError ? e.status : 0) {
    case 401:
      return "Your session expired. Please sign in again.";
    case 403:
      return "Only individual and business donors can manage listings.";
    case 404:
      return "This donation is unavailable.";
    case 409:
      return "This listing has changed or closed. Reload to see the latest version.";
    case 413:
      return "Choose smaller photos. Each must be under 5 MB.";
    case 400:
      return "Check the quantity, pickup times and images. Photos must be valid and under 24 megapixels.";
    default:
      return "We couldn’t reach ShareGrid. Please try again.";
  }
}
