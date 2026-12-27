import { clean } from "./normalize.js";
export const regulationKinds = {
  uud: "Undang-Undang Dasar Negara Republik Indonesia Tahun 1945",
  uu: "Undang-Undang Republik Indonesia",
  perppu: "Peraturan Pemerintah Pengganti Undang-Undang Republik Indonesia",
  pp: "Peraturan Pemerintah Republik Indonesia",
  perpres: "Peraturan Presiden Republik Indonesia",
  permen: "Peraturan Menteri",
  perda: "Peraturan Daerah",
  other: ""
};
export const hierarchy = { uud: 0, uu: 2, perppu: 2, pp: 3, perpres: 4, permen: 5, perda: 6, other: 7 };
export function regulationName(ref) {
  const f = ref.fields ?? {};
  if (f.kind === "uud") return regulationKinds.uud;
  const kind = f.kind === "other" ? clean(f.customKind) : regulationKinds[f.kind] ?? "";
  return [kind, clean(f.body), f.number ? `Nomor ${clean(f.number)}` : "", ref.date?.year ? `Tahun ${ref.date.year}` : "", ref.title ? `tentang ${clean(ref.title)}` : ""].filter(Boolean).join(" ");
}
export function shortRegulation(ref) {
  const f = ref.fields ?? {};
  if (f.kind === "uud") return regulationKinds.uud;
  return [f.kind === "other" ? clean(f.customKind) : regulationKinds[f.kind], f.body, f.number && `Nomor ${f.number}`, ref.date?.year && `Tahun ${ref.date.year}`].filter(Boolean).join(" ");
}
