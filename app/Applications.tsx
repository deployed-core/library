import {
  ClipboardList,
  ScanLine,
  MessagesSquare,
  Hospital,
  ChartNoAxesCombined,
  FlaskConical,
  ShieldCheck,
  Stethoscope,
  Layers3,
  type LucideIcon,
} from "lucide-react";
const icons: Record<string, LucideIcon> = {
  documentation: ClipboardList,
  diagnostics: ScanLine,
  engagement: MessagesSquare,
  operations: Hospital,
  revenue: ChartNoAxesCombined,
  research: FlaskConical,
  claims: ShieldCheck,
  decisions: Stethoscope,
};
export function ApplicationIcon({
  id,
  size = 20,
}: {
  id: string;
  size?: number;
}) {
  const Icon = Object.hasOwn(icons, id) ? icons[id] : Layers3;
  return <Icon size={size} aria-hidden="true" />;
}
