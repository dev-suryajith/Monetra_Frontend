import { ImageResponse } from "next/og";

// The app icon, drawn in code: the Monetra "M" on the brand color
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#a4502f",
          color: "#f4f0ec",
          fontSize: 340,
          fontWeight: 700,
        }}
      >
        M
      </div>
    ),
    size
  );
}
