import { Animated, type StyleProp, type ViewStyle } from "react-native";
import { useDrawLine } from "../motion/motion";

// A thin rule that draws itself out from the left when it first appears
export default function DrawnLine({ style, delay }: { style: StyleProp<ViewStyle>; delay?: number }) {
  const draw = useDrawLine(delay);
  return <Animated.View style={[style, draw]} />;
}
