import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#059669",
        }}
      >
        <svg width="110" height="110" viewBox="0 0 64 64" fill="none">
          <path
            d="M14 18h6l5 22h22l5-16H23"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="48" r="3.5" fill="white" />
          <circle cx="44" cy="48" r="3.5" fill="white" />
        </svg>
      </div>
    ),
    { ...size },
  );
}