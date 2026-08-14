interface Props {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  hint?: string;
}

// 统计卡片（Server 组件，纯展示）：label + 大数字 + 图标 + 可选提示
export default function StatCard({ label, value, icon, hint }: Props) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}
