// Photos bundled inside the app, keyed by business slug (used by the demo businesses).
// require() of an image gives back a number: an id Expo uses to find the file.
const BUNDLED: Record<string, number> = {
  abuelas: require('@/assets/images/abuelas.jpg'),
  sunrise: require('@/assets/images/sunrise.jpg'),
  goldenwok: require('@/assets/images/goldenwok.jpg'),
};

/** A business's photo: its uploaded image if it has one, else a bundled one, else nothing. */
export function businessImage(b: { slug: string; imageUrl: string | null }): number | { uri: string } | undefined {
  if (b.imageUrl) return { uri: b.imageUrl };
  return BUNDLED[b.slug];
}
