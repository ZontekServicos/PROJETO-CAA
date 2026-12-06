/**
 * Single source of truth for INTERFACE icons.
 *
 * Rule of thumb (see also the CAA pictograms on communication cards, which stay
 * as concept images / emoji): everything that is chrome — navigation, actions,
 * section headers — uses a consistent Lucide line icon from this file. Nothing
 * else in the app should import from "lucide-react" directly.
 */
import {
  Accessibility,
  ArrowDown,
  ArrowUp,
  GripVertical,
  ImagePlus,
  ShieldCheck,
  ArrowLeft,
  Bath,
  Blocks,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Delete,
  GraduationCap,
  Hand,
  Hash,
  HeartPulse,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Star,
  StarOff,
  TrendingUp,
  Trash2,
  Type,
  User,
  Users,
  Utensils,
  Volume2,
  History as HistoryIcon,
  CupSoda,
  X,
  type LucideIcon,
} from "lucide-react";

export type { LucideIcon };

export const Icon = {
  // Bottom navigation
  communication: MessageCircle,
  categories: LayoutGrid,
  favorites: Star,
  history: HistoryIcon,
  profile: User,
  // Actions
  back: ArrowLeft,
  search: Search,
  speak: Volume2,
  erase: Delete,
  clear: Trash2,
  add: Plus,
  edit: Pencil,
  reuse: RotateCcw,
  check: Check,
  close: X,
  expand: ChevronDown,
  next: ChevronRight,
  quick: Sparkles,
  suggestions: Sparkles,
  settings: Settings,
  accessibility: Accessibility,
  sound: Volume2,
  interaction: SlidersHorizontal,
  logout: LogOut,
  lock: Lock,
  favorite: Star,
  favoriteOff: StarOff,
  used: TrendingUp,
  mail: Mail,
  moveUp: ArrowUp,
  moveDown: ArrowDown,
  drag: GripVertical,
  image: ImagePlus,
  caregiver: ShieldCheck,
} as const;

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  principais: Sparkles,
  pessoas: Users,
  acoes: Hand,
  comida: Utensils,
  bebidas: CupSoda,
  banheiro: Bath,
  lugares: MapPin,
  brinquedos: Blocks,
  emocoes: Smile,
  saude: HeartPulse,
  escola: GraduationCap,
  terapia: Brain,
  alfabeto: Type,
  cores: Palette,
  numeros: Hash,
};

export function categoryIcon(id: string): LucideIcon {
  return CATEGORY_ICONS[id] ?? LayoutGrid;
}
