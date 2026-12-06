export interface NavItem {
  id: string;
  label: string;
  href: string;
  phaseLabel?: string;
}

export const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", href: "/" },
  { id: "ce", label: "CE Prep", href: "/ce", phaseLabel: "Phase 8" },
  {
    id: "placement",
    label: "Placement Prep",
    href: "/placement",
    phaseLabel: "Phase 9",
  },
  { id: "social", label: "Social Life", href: "/social", phaseLabel: "Phase 9" },
  {
    id: "calendar",
    label: "Calendar",
    href: "/calendar",
    phaseLabel: "Phase 8–9",
  },
  { id: "hagen", label: "Ask Hagen", href: "/hagen", phaseLabel: "Phase 10" },
];
