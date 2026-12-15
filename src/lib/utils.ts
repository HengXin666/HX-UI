import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** The workbench type roles (text-wb-body ...) are font sizes, not colors, so text-wb-caption and text-muted-foreground both survive a merge */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["wb-micro", "wb-caption", "wb-label", "wb-body", "wb-body-lg", "wb-title-sm", "wb-title", "wb-title-lg", "wb-display-sm", "wb-display"] }],
    },
  },
});

/** 合并类名: 后写的 Tailwind 类覆盖先写的 (px-2 + px-4 = px-4). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
