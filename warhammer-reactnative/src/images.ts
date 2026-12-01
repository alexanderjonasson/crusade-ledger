import type { ImageSourcePropType } from "react-native";

// Bundled unit images, looked up by the `image` key a unit has in the API.
// Bundlers need static require() calls, so every image is listed here.
const UNIT_IMAGES: Record<string, ImageSourcePropType> = {
  "necron-warriors": require("../assets/images/units/necron-warriors.webp"),
  "necron-overlord": require("../assets/images/units/necron-overlord.webp"),
  "ork-boyz": require("../assets/images/units/ork-boyz.webp"),
  "ork-warboss": require("../assets/images/units/ork-warboss.webp"),
  "space-captain-terminator": require("../assets/images/units/space-captain-terminator.webp"),
  "space-intercessor": require("../assets/images/units/space-intercessor.webp"),
  "tau-crisis": require("../assets/images/units/tau-crisis.webp"),
  "tau-fire-warriors": require("../assets/images/units/tau-fire-warriors.webp"),
  "tyranids-hivetyrant": require("../assets/images/units/tyranids-hivetyrant.webp"),
  "tyranids-termagants": require("../assets/images/units/tyranids-termagants.webp"),
};

export function getUnitImage(key?: string): ImageSourcePropType | null {
  return (key && UNIT_IMAGES[key]) || null;
}
