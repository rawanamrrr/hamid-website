/**
 * Every Material Symbols icon the site may render. The font is requested with
 * exactly these glyphs (~16 KB instead of several MB), so an icon missing from
 * this list would show up as raw text — add it here before using it.
 */
export const ICON_NAMES = [
  "ac_unit", "add_box", "add_circle", "arrow_forward", "bakery_dining", "bar_chart", "blender", "breakfast_dining",
  "brunch_dining", "cake", "call", "chevron_left", "chevron_right", "coffee", "coffee_maker", "cookie", "dinner_dining",
  "directions", "donut_large", "eco", "emoji_food_beverage", "expand_less", "expand_more", "favorite", "grain", "group",
  "groups", "handshake", "history", "history_edu", "icecream", "inventory_2", "landscape", "liquor", "local_bar",
  "local_cafe", "local_dining", "local_drink", "local_fire_department", "local_florist", "local_mall", "local_offer",
  "local_shipping", "location_on", "lunch_dining", "mail", "map", "mark_email_read", "nightlife", "nutrition", "payments",
  "receipt_long", "restaurant", "schedule", "shopping_bag", "sports_bar", "star", "storefront", "water_drop", "wifi",
  "wifi_off", "wine_bar",
];

export const ICON_FONT_URL = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=${ICON_NAMES.join(",")}&display=block`;

/** Admin types category icons as free text; fall back when the glyph isn't in the font subset. */
export function safeIcon(name: string | null | undefined): string {
  return name && ICON_NAMES.includes(name) ? name : "local_cafe";
}
