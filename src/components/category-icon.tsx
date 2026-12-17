import type { LucideIcon } from 'lucide-react-native';
import Baby from 'lucide-react-native/icons/baby';
import Book from 'lucide-react-native/icons/book-open';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Car from 'lucide-react-native/icons/car';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Coffee from 'lucide-react-native/icons/coffee';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Fuel from 'lucide-react-native/icons/fuel';
import Gamepad from 'lucide-react-native/icons/gamepad-2';
import Gift from 'lucide-react-native/icons/gift';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import House from 'lucide-react-native/icons/house';
import Music from 'lucide-react-native/icons/music';
import PawPrint from 'lucide-react-native/icons/paw-print';
import PiggyBank from 'lucide-react-native/icons/piggy-bank';
import Plane from 'lucide-react-native/icons/plane';
import Shapes from 'lucide-react-native/icons/shapes';
import Shirt from 'lucide-react-native/icons/shirt';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import ShoppingCart from 'lucide-react-native/icons/shopping-cart';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Utensils from 'lucide-react-native/icons/utensils';
import Wrench from 'lucide-react-native/icons/wrench';
import { View } from 'react-native';

/** Keys are stored in the database, so do not rename them. */
const icons: Record<string, LucideIcon> = {
  cart: ShoppingCart,
  food: Utensils,
  coffee: Coffee,
  home: House,
  car: Car,
  fuel: Fuel,
  plane: Plane,
  bag: ShoppingBag,
  shirt: Shirt,
  film: Clapperboard,
  game: Gamepad,
  music: Music,
  book: Book,
  health: HeartPulse,
  sport: Dumbbell,
  baby: Baby,
  pet: PawPrint,
  phone: Smartphone,
  repair: Wrench,
  school: GraduationCap,
  work: Briefcase,
  savings: PiggyBank,
  gift: Gift,
  other: Shapes,
};

export const categoryIcons = Object.keys(icons);

export const categoryColors = [
  '#E8A33D',
  '#EF7B5A',
  '#E5596B',
  '#D966A8',
  '#8B7CF6',
  '#3B8FFF',
  '#2FA8C9',
  '#2EBD7F',
  '#8DAF3C',
  '#8492A6',
];

type Props = { icon: string; color: string; size?: number };

export function CategoryGlyph({ icon, color, size = 20 }: Props) {
  const Icon = icons[icon] ?? Shapes;
  return <Icon color={color} size={size} />;
}

export function CategoryIcon(props: Props) {
  return (
    <View
      className="h-12 w-12 items-center justify-center rounded-2xl"
      style={{ backgroundColor: `${props.color}26` }}>
      <CategoryGlyph {...props} />
    </View>
  );
}
