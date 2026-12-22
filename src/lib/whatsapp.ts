export const WHATSAPP_NUMBER = "919814996633";
export const PHONE_DISPLAY = "09814 99 6633";
export const PHONE_TEL = "+919814996633";
export const INSTAGRAM_HANDLE = "@mannorganiculture";
export const INSTAGRAM_URL = "https://www.instagram.com/mannorganiculture/";
export const ADDRESS = "Khanna - Khamano Rd, Salodi, Punjab 141417, India";
export const PLUS_CODE = "Q63J+44 Salodi, Punjab, India";
export const MAP_DIRECTIONS_URL = "https://maps.app.goo.gl/1WG492haphhKsLXu8";
export const MAP_EMBED_URL = "https://www.google.com/maps?q=30.752804,76.230288&output=embed";

export function waLink(message: string, phoneNumber = WHATSAPP_NUMBER) {
  const encoded = encodeURIComponent(message);
  const digits = phoneNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function instagramHandleFromUrl(url: string) {
  try {
    const handle = new URL(url).pathname.split("/").filter(Boolean)[0];
    return handle ? `@${handle}` : INSTAGRAM_HANDLE;
  } catch {
    return INSTAGRAM_HANDLE;
  }
}

export const waMessages = {
  general: "Hello Mann Organiculture, I would like to know more about your farm.",
  order: "Hello Mann Organiculture, I would like to place an order:",
  vegetables: "Hello Mann Organiculture, I would like to enquire about your vegetables.",
  fruits: "Hello Mann Organiculture, I would like to enquire about your seasonal fruits.",
  pulses: "Hello Mann Organiculture, I would like to enquire about your pulses and farm produce.",
  grains: "Hello Mann Organiculture, I would like to enquire about your grains.",
  farmPlots: "Hello Mann Organiculture, I am interested in renting a farm plot.",
  product: (name: string) => `Hello Mann Organiculture, I would like to enquire about ${name}.`,
};
