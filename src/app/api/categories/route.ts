import { apiSuccess } from "@/lib/api-utils";
import { getCategoriesWithCount } from "@/lib/products";

export async function GET() {
  const categories = await getCategoriesWithCount();
  return apiSuccess(categories);
}