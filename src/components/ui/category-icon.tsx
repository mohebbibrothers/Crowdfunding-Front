import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Droplets,
  Dumbbell,
  GraduationCap,
  HandHeart,
  HeartPulse,
  Home,
  Landmark,
  MoonStar,
  School,
  Stethoscope,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";

/**
 * نگاشت نام آیکون قرارداد (`icon_name`) به آیکون lucide.
 * چرا نگاشت دستی و نه import پویا: باندل کوچک می‌ماند و نام ناشناخته هم
 * به‌جای شکستن صفحه، آیکون پیش‌فرض می‌گیرد.
 */
const ICONS: Record<string, LucideIcon> = {
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  "hand-heart": HandHeart,
  home: Home,
  utensils: Utensils,
  stethoscope: Stethoscope,
  "book-open": BookOpen,
  droplet: Droplets,
  droplets: Droplets,
  users: Users,
  briefcase: Briefcase,
  /* دسته‌های جاری بنیاد */
  "back-to-school": GraduationCap,
  award: Award,
  "school-building": School,
  school: School,
  mosque: Landmark,
  landmark: Landmark,
  "moon-star": MoonStar,
  "sports-hall": Dumbbell,
  dumbbell: Dumbbell,
  "medical-camp": Stethoscope,
  employment: Briefcase,
  building: Building2,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const Icon = (name ? ICONS[name] : undefined) ?? HandHeart;
  return <Icon className={cn("size-5", className)} aria-hidden />;
}
