/** Single place for brand identity. Rename the app here. Taglines live in i18n. */
export const APP = {
  name: "Sweepr",
  /** Default map center (San Francisco, CA) used when geolocation is unavailable. */
  defaultCenter: { lat: 37.779, lng: -122.425 } as const,
  defaultZoom: 13,
  /** Check-in allowed within this distance (meters) of the spot. */
  checkInRadiusM: 300,
} as const;
