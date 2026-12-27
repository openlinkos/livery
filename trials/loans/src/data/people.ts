import type { Borrower, Staff } from "../logic/types";

export const staff: Staff[] = [
  { id: "ines", name: "Ines Halvard", role: "Registrar" },
  { id: "tobias", name: "Tobias Renn", role: "Loans officer" },
  { id: "maud", name: "Maud Okafor", role: "Conservator" },
  { id: "pieter", name: "Pieter Lund", role: "Art handler" },
  { id: "shirin", name: "Shirin Adeyemi", role: "Curator of collections" },
  { id: "callum", name: "Callum Weir", role: "Transport coordinator" },
];

/** Who uses the application. */
export const me = "ines";

const borrower = (
  id: string,
  name: string,
  city: string,
  country: string,
  contact: string,
  email: string,
): Borrower => ({ id, name, city, country, contact, email });

export const borrowers: Borrower[] = [
  borrower(
    "skerrow",
    "Skerrow Lighthouse Museum",
    "Skerrow",
    "Scotland",
    "Fiona Baird",
    "fiona.baird@skerrowlight.example",
  ),
  borrower(
    "tromvik",
    "Nordfisk Museum",
    "Tromvik",
    "Norway",
    "Sindre Aasen",
    "sindre@nordfisk.example",
  ),
  borrower(
    "vlierhaven",
    "Zeehuis Vlierhaven",
    "Vlierhaven",
    "Netherlands",
    "Marijke de Groot",
    "m.degroot@zeehuis.example",
  ),
  borrower(
    "ostermoor",
    "Kunsthalle Ostermoor",
    "Ostermoor",
    "Germany",
    "Jens Petersen",
    "petersen@kunsthalle-ostermoor.example",
  ),
  borrower(
    "saint-aubrec",
    "Musée du Cabotage",
    "Saint-Aubrec",
    "France",
    "Élodie Kerjean",
    "e.kerjean@cabotage.example",
  ),
  borrower(
    "vila-arenosa",
    "Museu da Pesca",
    "Vila Arenosa",
    "Portugal",
    "Rui Tavares",
    "rui.tavares@museudapesca.example",
  ),
  borrower(
    "kelmouth",
    "Kelmouth Institute of Navigation",
    "Kelmouth",
    "England",
    "Harriet Sloane",
    "h.sloane@kelmouth-navigation.example",
  ),
  borrower(
    "dunmarsh",
    "The Ropewalk",
    "Dunmarsh",
    "England",
    "Owen Pryce",
    "owen@ropewalk.example",
  ),
  borrower(
    "porto-cerasa",
    "Museo del Mare",
    "Porto Cerasa",
    "Italy",
    "Giulia Ferrante",
    "g.ferrante@mareportocerasa.example",
  ),
  borrower(
    "hallesund",
    "Hallesund Shipyard Museum",
    "Hallesund",
    "Sweden",
    "Karin Lindqvist",
    "karin.lindqvist@hallesundvarv.example",
  ),
  borrower(
    "fenwick",
    "Estuary Science Centre",
    "Fenwick Sands",
    "England",
    "Priya Nair",
    "priya.nair@estuarycentre.example",
  ),
  borrower(
    "ballyrone",
    "Ballyrone County Museum",
    "Ballyrone",
    "Ireland",
    "Niamh Costello",
    "ncostello@ballyrone.example",
  ),
];
