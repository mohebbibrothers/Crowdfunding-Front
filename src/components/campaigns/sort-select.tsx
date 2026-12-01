"use client";

import { ArrowUpDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { Select } from "@/components/ui/select";
import {
  ORDER_LABELS,
  ORDER_VALUES,
  toQueryString,
  type CampaignFilters,
} from "@/lib/campaigns/filters";
import type { CampaignOrder } from "@/lib/api/public";

export function SortSelect({ filters }: { filters: CampaignFilters }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const onChange = (order: string) => {
    const qs = toQueryString({ ...filters, order: order as CampaignOrder });
    startTransition(() => router.replace(`${pathname}${qs}`, { scroll: false }));
  };

  return (
    <Select<CampaignOrder>
      label="ترتیب نمایش"
      value={filters.order}
      options={ORDER_VALUES.map((value) => ({ value, label: ORDER_LABELS[value] }))}
      onChange={onChange}
      icon={<ArrowUpDown className="size-4" aria-hidden />}
      className="min-w-[10.5rem]"
      aria-busy={pending}
    />
  );
}
