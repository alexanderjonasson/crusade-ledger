import React, { type ComponentProps } from "react";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

// Icons are drawn as a character from a private-use font range. Hidden from
// assistive tech, so a button's spoken name is its text, not the glyph followed by the text.
// Every icon in the app is decorative; a button with only an icon needs its
// own accessibilityLabel.
export default function Icon(props: ComponentProps<typeof MaterialCommunityIcons>) {
  return (
    // aria-hidden: web. importantForAccessibility: Android. accessibilityElementsHidden: iOS.
    <MaterialCommunityIcons
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      {...props}
    />
  );
}
