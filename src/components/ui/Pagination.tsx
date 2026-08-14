import Link from "next/link";

interface PaginationProps {
  page: number;
  totalPages: number;
  searchParams: Record<string, string>;
}

export default function Pagination({ page, totalPages, searchParams }: PaginationProps) {
  if (totalPages <= 1) return null;

  const buildHref = (p: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(p));
    return `/products?${params.toString()}`;
  };

  // 防止手动输入过大的 page 导致 start > end；safePage 同时用于高亮和上/下一页，避免越界后无高亮、导航进死胡同
  const safePage = Math.min(page, totalPages);
  const pages: number[] = [];
  const start = Math.max(1, safePage - 2);
  const end = Math.min(totalPages, safePage + 2);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-1">
      {safePage > 1 && (
        <Link
          href={buildHref(safePage - 1)}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
        >
          上一页
        </Link>
      )}
      {start > 1 && (
        <>
          <Link href={buildHref(1)} className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">1</Link>
          {start > 2 && <span className="px-2 text-gray-400">...</span>}
        </>
      )}
      {pages.map((p) => (
        <Link
          key={p}
          href={buildHref(p)}
          className={`rounded-lg border px-3 py-2 text-sm ${
            p === safePage ? "border-blue-600 bg-blue-600 text-white" : "hover:bg-gray-50"
          }`}
        >
          {p}
        </Link>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-2 text-gray-400">...</span>}
          <Link href={buildHref(totalPages)} className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">{totalPages}</Link>
        </>
      )}
      {safePage < totalPages && (
        <Link href={buildHref(safePage + 1)} className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50">下一页</Link>
      )}
    </div>
  );
}