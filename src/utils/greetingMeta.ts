/**
 * Met à jour les métadonnées Open Graph / Twitter Cards pour un lien de vœux.
 * À appeler côté client après chargement des données du destinataire.
 * Pour un aperçu complet par les robots des réseaux sociaux, un rendu adapté
 * côté serveur est nécessaire en production (fonction serverless Vercel api/og.ts).
 */
export function setGreetingMeta(
  publicId: string,
  senderName: string,
  recipientName: string,
) {
  const title = `Une surprise de Noël pour ${recipientName} !`;
  const description = `${senderName} t'a préparé un message spécial. Ouvre ce lien pour découvrir ta surprise.`;
  const url = `${window.location.origin}/greeting/${publicId}`;
  const image = `${window.location.origin}/icon.png`;

  document.title = title;

  const setMeta = (name: string, value: string) => {
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("name", name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", value);
  };

  const setProp = (property: string, content: string) => {
    let el = document.querySelector(`meta[property="${property}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("property", property);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  setMeta("description", description);
  setProp("og:title", title);
  setProp("og:description", description);
  setProp("og:url", url);
  setProp("og:type", "website");
  setProp("og:image", image);
  setProp("twitter:card", "summary_large_image");
  setProp("twitter:title", title);
  setProp("twitter:description", description);
  setProp("twitter:image", image);
}
