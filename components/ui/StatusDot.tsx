import { View } from "react-native";
import { STATUS_COLORS, type WaitStatus } from "@/lib/shared";

interface StatusDotProps {
  status: WaitStatus;
  size?: number;
}

export default function StatusDot({ status, size = 6 }: StatusDotProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: STATUS_COLORS[status],
      }}
    />
  );
}
