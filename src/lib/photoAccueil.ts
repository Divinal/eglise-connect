import { supabase } from "@/integrations/supabase/client";

const COTE_MAX = 1600;
const DOSSIER = "accueil/";

/** Réduit la photo pour que le site reste rapide, même avec une photo de téléphone très lourde. */
const reduirePhoto = async (fichier: File): Promise<Blob> => {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(fichier);
  } catch {
    throw new Error("Cette photo ne peut pas être lue. Choisissez une photo JPG ou PNG.");
  }
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * echelle);
  canvas.height = Math.round(image.height * echelle);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("La photo n'a pas pu être préparée."))), "image/jpeg", 0.85));
};

export const envoyerPhoto = async (fichier: File): Promise<string> => {
  const photo = await reduirePhoto(fichier);
  const chemin = `${DOSSIER}${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("media").upload(chemin, photo, { contentType: "image/jpeg" });
  if (error) throw new Error(`La photo n'a pas pu être envoyée : ${error.message}`);
  return supabase.storage.from("media").getPublicUrl(chemin).data.publicUrl;
};

/** Ne supprime que les photos envoyées depuis la page Accueil, jamais les images d'origine du site. */
export const supprimerPhoto = async (url: string | null) => {
  const chemin = url?.split("/media/")[1];
  if (chemin?.startsWith(DOSSIER)) await supabase.storage.from("media").remove([chemin]);
};
