// The menu and its filters. Prices in centavos.

export const SECTIONS = {
  entradas: "Entradas",
  principais: "Principais",
  sobremesas: "Sobremesas",
  bebidas: "Bebidas",
};

export const TAGS = { veg: "Vegetariano", sg: "Sem glúten", picante: "Picante" };

export const MENU = [
  {
    section: "entradas",
    name: "Pão de queijo na brasa",
    description: "Com manteiga de garrafa e mel de cacau.",
    price: 2800,
    tags: ["veg", "sg"],
  },
  {
    section: "entradas",
    name: "Pastel de costela",
    description: "Costela de 12 horas, vinagrete de pequi.",
    price: 3600,
    tags: [],
  },
  {
    section: "entradas",
    name: "Ceviche de tilápia",
    description: "Leite de tigre com cajá e pimenta-de-cheiro.",
    price: 4200,
    tags: ["sg", "picante"],
  },
  {
    section: "entradas",
    name: "Abóbora assada",
    description: "Coalhada, castanha-de-baru e óleo de ervas.",
    price: 3200,
    tags: ["veg", "sg"],
  },
  {
    section: "principais",
    name: "Picanha na brasa",
    description: "300 g, farofa de banana e arroz de alho.",
    price: 11900,
    tags: ["sg"],
  },
  {
    section: "principais",
    name: "Galinhada do cerrado",
    description: "Arroz com açafrão-da-terra, pequi e quiabo.",
    price: 7800,
    tags: ["sg"],
  },
  {
    section: "principais",
    name: "Peixe do dia",
    description: "Na folha de bananeira, pirão e couve.",
    price: 9200,
    tags: ["sg"],
  },
  {
    section: "principais",
    name: "Risoto de cogumelos",
    description: "Cogumelos do Distrito Federal e queijo canastra.",
    price: 7400,
    tags: ["veg", "sg"],
  },
  {
    section: "principais",
    name: "Moqueca de banana-da-terra",
    description: "Leite de coco, dendê e arroz de coentro.",
    price: 6900,
    tags: ["veg", "sg", "picante"],
  },
  {
    section: "sobremesas",
    name: "Pudim de doce de leite",
    description: "Calda de rapadura.",
    price: 2600,
    tags: ["veg", "sg"],
  },
  {
    section: "sobremesas",
    name: "Bolo de mandioca",
    description: "Sorvete de coco queimado.",
    price: 2900,
    tags: ["veg", "sg"],
  },
  {
    section: "sobremesas",
    name: "Mousse de cupuaçu",
    description: "Farofa de castanha-do-pará.",
    price: 2700,
    tags: ["veg"],
  },
  {
    section: "bebidas",
    name: "Caju amigo",
    description: "Cajuína, limão e água com gás. Sem álcool.",
    price: 1800,
    tags: ["veg", "sg"],
  },
  {
    section: "bebidas",
    name: "Caipirinha de cagaita",
    description: "Cachaça artesanal de Minas.",
    price: 3200,
    tags: ["veg", "sg"],
  },
  {
    section: "bebidas",
    name: "Vinho da casa",
    description: "Taça. Pergunte a seleção da semana.",
    price: 3800,
    tags: ["veg", "sg"],
  },
];

/** Items in a section that carry every selected tag. */
export function menuItems(section, tags = []) {
  return MENU.filter(
    (item) => item.section === section && tags.every((t) => item.tags.includes(t)),
  );
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatPrice = (cents) => brl.format(cents / 100).replace(/ /g, " ");
