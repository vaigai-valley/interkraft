export interface ProductLine {
  title: string;
  description: string;
  hsnCode?: string;
}

export interface HsnEntry {
  code: string;
  description: string;
}

export interface PillarEntry {
  title: string;
  body: string;
}

export const COMPANY_INFO = {
  brandName: "interkraft",
  legalName: "Interkraft Interiors",
  specialistLine: "Specialist: Ultimate Modern Furniture",
  tagline: "Touch that makes your dreams come true",
  foundedYear: "2017",
  founder: "Mr. Natesa Achari Mohan",
  region: "Tiruvallur, Tamil Nadu",
  gstin: "33AGNPM9834F1Z3",
  addressLines: [
    "No.2/23, Nehru Street,",
    "ThandhaiPeriyar Nagar,",
    "Thirumullaivoyul, Chennai – 600 062.",
  ],
  cell: "8667452169",
  cellHref: "tel:+918667452169",
  phone: "044-32532128",
  phoneHref: "tel:04432532128",
  email: "interkraftnmohan@gmail.com",
  emailHref: "mailto:interkraftnmohan@gmail.com",
  logoWatermarkUrl: "/interkraft-logo-watermark.png",
  overview:
    "Interkraft Interiors, founded by Mr. Natesa Achari Mohan, is a renowned manufacturer based in Tiruvallur, Tamil Nadu. Since its inception in 2017, the company has been dedicated to producing high-quality construction materials. With a steadfast commitment to excellence and innovation, Interkraft Interiors has risen to prominence as a trusted name in the industry. Our relentless pursuit of quality and customer satisfaction has enabled us to provide premium solutions for a diverse range of construction and interior needs.",
  aboutFounder:
    "Mr. Natesa Achari Mohan, the visionary founder of Interkraft Interiors, brings a wealth of experience and expertise to the company. With a keen understanding of the construction industry and a passion for innovation, Mr. Mohan has played a pivotal role in shaping the company's growth and success. His leadership, coupled with a strong focus on quality and customer service, has propelled Interkraft Interiors to new heights, earning the trust and admiration of clients across the region.",
  natureOfBusiness:
    "Interkraft Interiors operates as a manufacturer, focusing on the production of polycarbonate sheets, polycarbonate roofing sheets, roof panels, and other related products. The company prides itself on its dedication to delivering top-notch products that meet the highest standards of quality and durability.",
  qualityAssurance:
    "At Interkraft Interiors, quality is paramount. We adhere to stringent quality control measures at every stage of the manufacturing process, ensuring that our products meet or exceed industry standards. Our team of skilled professionals meticulously inspects each product to guarantee durability, functionality, and aesthetic appeal.",
  infrastructure:
    "Equipped with state-of-the-art manufacturing facilities and cutting-edge technology, Interkraft Interiors boasts a robust infrastructure that enables us to streamline production processes and maintain consistency in product quality. Our skilled workforce, coupled with modern machinery, ensures efficient operations and timely delivery of orders.",
  clientele:
    "Over the years, Interkraft Interiors has built a loyal clientele comprising architects, contractors, builders, and homeowners across Tamil Nadu and beyond. Our commitment to customer satisfaction, coupled with our dedication to excellence, has earned us a reputation for reliability and integrity in the industry.",
  values: [
    {
      title: "Commitment to Excellence",
      body: "From polycarbonate sheets to roofing panels and beyond, we uphold the highest standards of quality and craftsmanship. Every item meets stringent quality control measures to guarantee durability, functionality, and aesthetic appeal.",
    },
    {
      title: "Innovative Solutions",
      body: "Through ongoing research and development, we continuously push boundaries in the construction materials industry — introducing new materials and refining existing products to address evolving market needs.",
    },
    {
      title: "Customer Satisfaction",
      body: "From project inception to completion, we work closely with our clients to understand their requirements and deliver tailored solutions with efficiency, professionalism, and integrity.",
    },
  ] as PillarEntry[],
  productRange: [
    {
      title: "Polycarbonate Sheets",
      description:
        "Versatile and durable sheets suitable for various applications, including roofing, cladding, and skylights.",
      hsnCode: "39206110",
    },
    {
      title: "Roof Panels",
      description:
        "High-quality panels designed to provide superior insulation and protection, ideal for both residential and commercial projects.",
    },
    {
      title: "Builders' Joinery and Carpentry",
      description:
        "Comprehensive solutions for builders and carpenters, including wood panels, flooring panels, shingles, and frames.",
      hsnCode: "44181000",
    },
    {
      title: "Panels, Boards, Tiles",
      description:
        "Innovative articles made from vegetable fibers or wood waste, agglomerated with cement, plaster, or mineral binders.",
      hsnCode: "68080000",
    },
    {
      title: "Glassware",
      description:
        "Glassware items used for tableware, kitchenware, decoration, and more, crafted with precision and elegance.",
      hsnCode: "70131000",
    },
    {
      title: "Screws, Bolts, Nuts",
      description:
        "Essential hardware items made from iron or steel, ensuring structural integrity and reliability in construction projects.",
      hsnCode: "73181200",
    },
    {
      title: "Plastic Sheets and Films",
      description:
        "Plates, sheets, and strips made from high-grade plastics like polycarbonates, offering clarity, strength, and versatility.",
      hsnCode: "39206110",
    },
  ] as ProductLine[],
  hsnCodes: [
    {
      code: "44181000",
      description:
        "Builders' joinery and carpentry of wood, including cellular wood panels, assembled flooring panels, shingles and shakes, windows, french-windows, and their frames.",
    },
    {
      code: "68080000",
      description:
        "Panels, boards, tiles, blocks, and similar articles of vegetable fiber, of straw or of shavings, chips, particles, sawdust, or other waste, of wood, agglomerated with cement, plaster, or other mineral binders.",
    },
    {
      code: "70131000",
      description:
        "Glassware of a kind used for table, kitchen, toilet, office, indoor decoration, or similar purposes (other than that of heading 7010 or 7018) of glass-ceramics.",
    },
    {
      code: "73181200",
      description:
        "Screws, bolts, nuts, coach-screws, screw hooks, rivets, cotters, cotter-pins, washers (including spring washers) and similar articles, of iron or steel — threaded articles: other wood screws.",
    },
    {
      code: "39206110",
      description:
        "Other plates, sheets, film, foil, and strip of plastics, non-cellular and not reinforced, laminated, supported, or similarly combined with other materials — of polycarbonates, alkyd resins, polyallyl esters, or other polyesters: of polycarbonates: rigid, plain.",
    },
  ] as HsnEntry[],
  futureOpportunities: [
    {
      title: "Diversification of Product Range",
      body: "Expanding into sustainable materials such as recycled plastics, eco-friendly composites, and advanced ceramics beyond wood, vegetable fiber, and plastics.",
    },
    {
      title: "Technological Integration",
      body: "Embracing automation, AI, and digital tools for design customization, inventory management, and customer interaction to enhance efficiency and quality.",
    },
    {
      title: "Market Expansion",
      body: "Exploring new geographical markets beyond Tamil Nadu to reach a wider customer base regionally, nationally, and internationally.",
    },
    {
      title: "Partnerships & Collaborations",
      body: "Co-creating with architects, contractors, interior designers, developers, and research institutions for innovation and new distribution channels.",
    },
    {
      title: "Focus on Sustainability",
      body: "Investing in eco-friendly sourcing, renewable energy adoption, and waste reduction initiatives across manufacturing and packaging.",
    },
    {
      title: "Customer-Centric Approach",
      body: "Offering personalized solutions, efficient delivery options, responsive support, and continuous feedback loops to build long-term trust.",
    },
    {
      title: "E-commerce & Digital Marketing",
      body: "Expanding online catalogs, e-commerce platforms, SEO, and social media channels to enable convenient purchasing and wider brand visibility.",
    },
    {
      title: "Investment in Talent & Skills",
      body: "Nurturing a skilled workforce through continuous training, creativity, collaboration, and agile learning.",
    },
  ] as PillarEntry[],
};
