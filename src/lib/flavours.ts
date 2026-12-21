import blueCurrent from "@/assets/blue-current.png.asset.json";
import apple from "@/assets/apple.png.asset.json";
import berrySweet from "@/assets/berry-sweet.png.asset.json";
import classic from "@/assets/classic.png.asset.json";
import jamun from "@/assets/jamun.png.asset.json";
import classicLife from "@/assets/classic-lifestyle.png.asset.json";
import appleLife from "@/assets/apple-lifestyle.png.asset.json";
import berrySweetLife from "@/assets/berry-sweet-lifestyle.png.asset.json";
import jamunLife from "@/assets/jamun-lifestyle.png.asset.json";
import blueCurrentLife from "@/assets/blue-current-lifestyle.png.asset.json";

const LOVABLE_ASSET_ORIGIN = "https://litup-charge-flow.lovable.app";

function photoUrl(path: string) {
  return new URL(path, LOVABLE_ASSET_ORIGIN).href;
}

export type Flavour = {
  id: string;
  name: string;
  taste: string;
  description: string;
  price: number;
  image: string;
  lifestyle: string;
  hue: number;
  chroma: number;
};

export const FLAVOURS: Flavour[] = [
  {
    id: "classic",
    name: "Classic",
    taste: "Original energy flavour",
    description: "The signature LIT UP. Bold, balanced and built to fuel your day with steady, clean energy.",
    price: 99,
    image: photoUrl(classic.url),
    lifestyle: photoUrl(classicLife.url),
    hue: 85,
    chroma: 0.18,
  },
  {
    id: "blue-current",
    name: "Blue Current",
    taste: "Refreshing berry + citrus blast",
    description: "An electrifying mix of blueberry and citrus for a crisp, focused charge.",
    price: 99,
    image: photoUrl(blueCurrent.url),
    lifestyle: photoUrl(blueCurrentLife.url),
    hue: 245,
    chroma: 0.2,
  },
  {
    id: "apple",
    name: "Apple",
    taste: "Fresh crisp apple energy",
    description: "Real green apple extract for a sharp, refreshing pick-me-up.",
    price: 99,
    image: photoUrl(apple.url),
    lifestyle: photoUrl(appleLife.url),
    hue: 140,
    chroma: 0.22,
  },
  {
    id: "berry-sweet",
    name: "Berry Sweet",
    taste: "Sweet mixed berry refreshment",
    description: "A juicy blend of raspberry, blueberry and blackberry for a sweet, smooth lift.",
    price: 99,
    image: photoUrl(berrySweet.url),
    lifestyle: photoUrl(berrySweetLife.url),
    hue: 350,
    chroma: 0.2,
  },
  {
    id: "jamun",
    name: "Jamun",
    taste: "Indian fruit inspired flavour",
    description: "Bold jamun with a rich, fruity finish — a desi twist on clean energy.",
    price: 99,
    image: photoUrl(jamun.url),
    lifestyle: photoUrl(jamunLife.url),
    hue: 305,
    chroma: 0.2,
  },
];

export const DEFAULT_FLAVOUR = FLAVOURS[0];

export function applyTheme(hue: number, chroma: number) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--accent-hue", String(hue));
  root.style.setProperty("--accent-chroma", String(chroma));
}
