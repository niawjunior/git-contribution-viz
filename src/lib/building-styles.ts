import type { BuildingStyle } from "./types";

export function getBuildingStyle(filename: string): BuildingStyle {
  const parts = filename.split("/");
  const basename = parts[parts.length - 1].toLowerCase();
  const ext = basename.split(".").pop() || "";

  // Special files
  if (basename.startsWith(".env") || basename === ".gitignore" || basename === ".npmrc") return "bunker";
  if (basename.includes(".config.") || basename === "tsconfig.json" || basename.endsWith("rc.js") || basename.endsWith("rc.ts")) return "controlTower";

  // Test files
  if (basename.includes(".test.") || basename.includes(".spec.") || basename.includes("__test")) return "factory";

  // By extension
  if (["tsx", "jsx"].includes(ext)) return "officeTower";
  if (["ts", "js", "mjs", "cjs"].includes(ext)) return "dataCenter";
  if (["py", "rb", "go", "rs", "java", "kt", "swift", "php", "cs"].includes(ext)) return "officeTower";
  if (["css", "scss", "sass", "less", "styl"].includes(ext)) return "artGallery";
  if (ext === "html" || ext === "htm") return "monument";
  if (["md", "mdx", "txt", "rst"].includes(ext)) return "library";
  if (["json", "yaml", "yml", "toml", "xml"].includes(ext)) return "warehouse";
  if (["sql", "prisma", "graphql", "proto"].includes(ext)) return "dataCenter";
  if (["sh", "bat", "ps1", "bru"].includes(ext)) return "factory";

  return "house";
}

export function getBuildingStyleLabel(style: BuildingStyle): string {
  switch (style) {
    case "officeTower": return "Office Tower";
    case "dataCenter": return "Data Center";
    case "artGallery": return "Art Gallery";
    case "factory": return "Factory";
    case "warehouse": return "Warehouse";
    case "library": return "Library";
    case "monument": return "Monument";
    case "controlTower": return "Control Tower";
    case "bunker": return "Bunker";
    case "house": return "House";
  }
}

export function getBuildingStyleEmoji(style: BuildingStyle): string {
  switch (style) {
    case "officeTower": return "🏢";
    case "dataCenter": return "🖥️";
    case "artGallery": return "🎨";
    case "factory": return "🏭";
    case "warehouse": return "📦";
    case "library": return "📚";
    case "monument": return "🏛️";
    case "controlTower": return "🗼";
    case "bunker": return "🏚️";
    case "house": return "🏠";
  }
}
