import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Download,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Image as ImageGlyph,
  Info,
  Layers,
  LoaderCircle,
  LogIn,
  LogOut,
  Mail,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  TriangleAlert,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

import { Icon, type IconProps } from './Icon';

// Every icon the two pages use, declared here once, with whether it mirrors. A directional icon is
// named for the reading direction: the start side is the right in Arabic, so it is drawn for left to
// right and mirrored.

export function ChevronStartIcon(props: IconProps) {
  return <Icon glyph={ChevronLeft} mirror {...props} />;
}

export function ChevronEndIcon(props: IconProps) {
  return <Icon glyph={ChevronRight} mirror {...props} />;
}

export function LogInIcon(props: IconProps) {
  return <Icon glyph={LogIn} mirror {...props} />;
}

export function LogOutIcon(props: IconProps) {
  return <Icon glyph={LogOut} mirror {...props} />;
}

export function CheckIcon(props: IconProps) {
  return <Icon glyph={Check} {...props} />;
}

export function ChevronDownIcon(props: IconProps) {
  return <Icon glyph={ChevronDown} {...props} />;
}

export function ChevronUpIcon(props: IconProps) {
  return <Icon glyph={ChevronUp} {...props} />;
}

export function CircleAlertIcon(props: IconProps) {
  return <Icon glyph={CircleAlert} {...props} />;
}

export function CircleCheckIcon(props: IconProps) {
  return <Icon glyph={CircleCheck} {...props} />;
}

export function DownloadIcon(props: IconProps) {
  return <Icon glyph={Download} {...props} />;
}

export function EyeIcon(props: IconProps) {
  return <Icon glyph={Eye} {...props} />;
}

export function EyeOffIcon(props: IconProps) {
  return <Icon glyph={EyeOff} {...props} />;
}

export function FilmIcon(props: IconProps) {
  return <Icon glyph={Film} {...props} />;
}

export function GripVerticalIcon(props: IconProps) {
  return <Icon glyph={GripVertical} {...props} />;
}

export function ImageIcon(props: IconProps) {
  return <Icon glyph={ImageGlyph} {...props} />;
}

export function InfoIcon(props: IconProps) {
  return <Icon glyph={Info} {...props} />;
}

export function LayersIcon(props: IconProps) {
  return <Icon glyph={Layers} {...props} />;
}

export function LoaderIcon(props: IconProps) {
  return <Icon glyph={LoaderCircle} {...props} />;
}

export function MailIcon(props: IconProps) {
  return <Icon glyph={Mail} {...props} />;
}

export function PauseIcon(props: IconProps) {
  return <Icon glyph={Pause} {...props} />;
}

export function PencilIcon(props: IconProps) {
  return <Icon glyph={Pencil} {...props} />;
}

export function PlayIcon(props: IconProps) {
  return <Icon glyph={Play} {...props} />;
}

export function PlusIcon(props: IconProps) {
  return <Icon glyph={Plus} {...props} />;
}

export function RotateCcwIcon(props: IconProps) {
  return <Icon glyph={RotateCcw} {...props} />;
}

export function TriangleAlertIcon(props: IconProps) {
  return <Icon glyph={TriangleAlert} {...props} />;
}

export function UploadIcon(props: IconProps) {
  return <Icon glyph={Upload} {...props} />;
}

export function VolumeIcon(props: IconProps) {
  return <Icon glyph={Volume2} {...props} />;
}

export function VolumeOffIcon(props: IconProps) {
  return <Icon glyph={VolumeX} {...props} />;
}

export function XIcon(props: IconProps) {
  return <Icon glyph={X} {...props} />;
}
