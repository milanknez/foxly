import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Spouštím vytváření ukázky v workspace: demo-firma...");

  const ws = await prisma.workspace.findUnique({
    where: { slug: "demo-firma" },
    include: {
      apps: true,
    },
  });

  if (!ws) {
    throw new Error("Workspace demo-firma nenalezen!");
  }

  // Najdeme nebo vytvoříme aplikaci "Faktury & Účetnictví"
  let app = ws.apps.find((a) => a.name === "Faktury & Účetnictví");
  if (!app) {
    app = await prisma.app.create({
      data: {
        workspaceId: ws.id,
        name: "Faktury & Účetnictví",
        description: "Evidence faktur, položek a číselníků partnerů",
        icon: "Receipt",
        color: "#2563eb",
        sortOrder: 2,
      },
    });
  }

  // 1. TABULKA: Firmy a partneři (Číselník dle Screenshotu 2)
  let tableFirmy = await prisma.table.findFirst({
    where: { appId: app.id, name: "Firmy a partneři" },
  });

  if (!tableFirmy) {
    tableFirmy = await prisma.table.create({
      data: {
        appId: app.id,
        name: "Firmy a partneři",
        singularName: "Firma",
        icon: "Building2",
        sortOrder: 1,
        columns: {
          create: [
            {
              key: "fld_nazev",
              label: "Jméno / Firma",
              type: "TEXT",
              isPrimary: true,
              isRequired: true,
              sortOrder: 1,
            },
            {
              key: "fld_adresa",
              label: "Adresa",
              type: "TEXT",
              sortOrder: 2,
            },
            {
              key: "fld_telefon",
              label: "Telefon",
              type: "TEXT",
              sortOrder: 3,
            },
            {
              key: "fld_ico",
              label: "IČO",
              type: "TEXT",
              sortOrder: 4,
            },
          ],
        },
      },
    });
  }

  // Záznamy firem (přesně podle uživatelova screenshotu 2 z Tabidoo!)
  const firmyData = [
    {
      fld_nazev: "Zemědělské družstvo Třebohostice",
      fld_adresa: "č.p.58 , 38737 Třebohostice",
      fld_telefon: "+420 383 123 456",
      fld_ico: "00123456",
    },
    {
      fld_nazev: "Jiří Doubek",
      fld_adresa: "Nábřežní 413 , 34101 Horažďovice",
      fld_telefon: "+420 602 111 222",
      fld_ico: "45678901",
    },
    {
      fld_nazev: "Ing. Tomáš Rach",
      fld_adresa: "č.p.17 , 38601 Hlupín",
      fld_telefon: "+420 608 999 888",
      fld_ico: "65432109",
    },
    {
      fld_nazev: "BioEko farm s.r.o.",
      fld_adresa: "č.p.65 , 38733 Kadov",
      fld_telefon: "+420 777 333 444",
      fld_ico: "28945612",
    },
    {
      fld_nazev: "KA-VR s.r.o.",
      fld_adresa: "č.p.10 , Vrbno, 38801 Kadov",
      fld_telefon: "+420 724 555 666",
      fld_ico: "19876543",
    },
  ];

  await prisma.record.deleteMany({ where: { tableId: tableFirmy.id } });
  const createdFirmy = [];
  for (const f of firmyData) {
    const rec = await prisma.record.create({
      data: {
        tableId: tableFirmy.id,
        data: f,
        source: "INTERNAL",
      },
    });
    createdFirmy.push(rec);
  }
  console.log(`✅ Vytvořen číselník Firmy a partneři s ${createdFirmy.length} záznamy.`);

  // 2. TABULKA: Parcely (Číselník dle Screenshotu 1)
  let tableParcely = await prisma.table.findFirst({
    where: { appId: app.id, name: "Parcely" },
  });

  if (!tableParcely) {
    tableParcely = await prisma.table.create({
      data: {
        appId: app.id,
        name: "Parcely",
        singularName: "Parcela",
        icon: "MapPin",
        sortOrder: 2,
        columns: {
          create: [
            {
              key: "fld_parcela",
              label: "Parcela (Číslo)",
              type: "TEXT",
              isPrimary: true,
              isRequired: true,
              sortOrder: 1,
            },
            {
              key: "fld_druh_evidence",
              label: "Druh evidence",
              type: "TEXT",
              sortOrder: 2,
            },
            {
              key: "fld_vymera",
              label: "Výměra [m2]",
              type: "NUMBER",
              sortOrder: 3,
            },
            {
              key: "fld_druh_vyuziti",
              label: "Druh využití",
              type: "TEXT",
              sortOrder: 4,
            },
            {
              key: "fld_kultura_lpis",
              label: "Kultura dle LPIS",
              type: "TEXT",
              sortOrder: 5,
            },
          ],
        },
      },
    });
  }

  const parcelyData = [
    {
      fld_parcela: "2359/24",
      fld_druh_evidence: "KN",
      fld_vymera: 193.0,
      fld_druh_vyuziti: "ostat.pl.",
      fld_kultura_lpis: "R",
    },
    {
      fld_parcela: "2366/6",
      fld_druh_evidence: "KN",
      fld_vymera: 661.5,
      fld_druh_vyuziti: "orná půda",
      fld_kultura_lpis: "R",
    },
    {
      fld_parcela: "1090/2",
      fld_druh_evidence: "KN",
      fld_vymera: 259.4,
      fld_druh_vyuziti: "trvalý travní porost",
      fld_kultura_lpis: "T",
    },
    {
      fld_parcela: "1090/1",
      fld_druh_evidence: "KN",
      fld_vymera: 11724.5,
      fld_druh_vyuziti: "orná půda",
      fld_kultura_lpis: "R",
    },
    {
      fld_parcela: "1712/15",
      fld_druh_evidence: "KN",
      fld_vymera: 15437.1,
      fld_druh_vyuziti: "orná půda",
      fld_kultura_lpis: "R",
    },
  ];

  await prisma.record.deleteMany({ where: { tableId: tableParcely.id } });
  const createdParcely = [];
  for (const p of parcelyData) {
    const rec = await prisma.record.create({
      data: {
        tableId: tableParcely.id,
        data: p,
        source: "INTERNAL",
      },
    });
    createdParcely.push(rec);
  }
  console.log(`✅ Vytvořen číselník Parcely s ${createdParcely.length} záznamy.`);

  // 3. TABULKA: Faktury (s vazbou na Firmu i Parcelu - RELATION číselník)
  let tableFaktury = await prisma.table.findFirst({
    where: { appId: app.id, name: "Vydané faktury" },
  });

  if (!tableFaktury) {
    tableFaktury = await prisma.table.create({
      data: {
        appId: app.id,
        name: "Vydané faktury",
        singularName: "Faktura",
        icon: "FileText",
        sortOrder: 3,
        columns: {
          create: [
            {
              key: "fld_cislo",
              label: "Číslo faktury / ID",
              type: "TEXT",
              isPrimary: true,
              isRequired: true,
              sortOrder: 1,
            },
            {
              key: "fld_firma",
              label: "Firma (Odběratel)",
              type: "RELATION",
              config: {
                targetTableId: tableFirmy.id,
                displayColumnKey: "fld_nazev",
                allowCreateNew: true,
              },
              sortOrder: 2,
            },
            {
              key: "fld_parcela",
              label: "Parcela",
              type: "RELATION",
              config: {
                targetTableId: tableParcely.id,
                displayColumnKey: "fld_parcela",
                allowCreateNew: true,
              },
              sortOrder: 3,
            },
            {
              key: "fld_datum",
              label: "Datum vystavení",
              type: "DATE",
              sortOrder: 4,
            },
            {
              key: "fld_splatnost",
              label: "Datum splatnosti",
              type: "DATE",
              sortOrder: 5,
            },
            {
              key: "fld_stav",
              label: "Stav faktury",
              type: "SELECT",
              config: {
                options: [
                  { id: "opt_vystaveno", label: "Vystaveno", color: "#3b82f6" },
                  { id: "opt_odeslano", label: "Odesláno", color: "#f59e0b" },
                  { id: "opt_uhrazeno", label: "Uhrazeno", color: "#10b981" },
                ],
              },
              sortOrder: 6,
            },
            {
              key: "fld_celkem",
              label: "Celková částka",
              type: "CURRENCY",
              sortOrder: 7,
            },
          ],
        },
      },
    });
  }

  // Založíme 3 ukázkové faktury
  await prisma.record.deleteMany({ where: { tableId: tableFaktury.id } });
  const f1 = await prisma.record.create({
    data: {
      tableId: tableFaktury.id,
      data: {
        fld_cislo: "2359/2440,92",
        fld_firma: createdFirmy[0].id, // Zemědělské družstvo Třebohostice
        fld_parcela: createdParcely[0].id, // 2359/24
        fld_datum: "2026-11-01",
        fld_splatnost: "2026-11-15",
        fld_stav: "Uhrazeno",
        fld_celkem: 73000,
      },
      source: "INTERNAL",
    },
  });

  const f2 = await prisma.record.create({
    data: {
      tableId: tableFaktury.id,
      data: {
        fld_cislo: "2026/089",
        fld_firma: createdFirmy[3].id, // BioEko farm s.r.o.
        fld_parcela: createdParcely[3].id, // 1090/1
        fld_datum: "2026-11-10",
        fld_splatnost: "2026-11-24",
        fld_stav: "Odesláno",
        fld_celkem: 18500,
      },
      source: "INTERNAL",
    },
  });
  console.log(`✅ Vytvořeny faktury s relačními vazbami.`);

  // 4. TABULKA: Položky faktury (Vazba 1:N / Master-Detail zpět na Faktury!)
  let tablePolozky = await prisma.table.findFirst({
    where: { appId: app.id, name: "Položky faktury" },
  });

  if (!tablePolozky) {
    tablePolozky = await prisma.table.create({
      data: {
        appId: app.id,
        name: "Položky faktury",
        singularName: "Položka faktury",
        icon: "ListOrdered",
        sortOrder: 4,
        columns: {
          create: [
            {
              key: "fld_popis",
              label: "Popis položky / Služba",
              type: "TEXT",
              isPrimary: true,
              isRequired: true,
              sortOrder: 1,
            },
            {
              key: "fld_faktura_id",
              label: "Vazba na fakturu",
              type: "RELATION",
              config: {
                targetTableId: tableFaktury.id,
                displayColumnKey: "fld_cislo",
              },
              isRequired: true,
              sortOrder: 2,
            },
            {
              key: "fld_mnozstvi",
              label: "Množství",
              type: "NUMBER",
              sortOrder: 3,
            },
            {
              key: "fld_jednotka",
              label: "Jednotka",
              type: "TEXT",
              sortOrder: 4,
            },
            {
              key: "fld_cena_ks",
              label: "Cena za jednotku",
              type: "CURRENCY",
              sortOrder: 5,
            },
            {
              key: "fld_cena_celkem",
              label: "Celkem s DPH",
              type: "CURRENCY",
              sortOrder: 6,
            },
          ],
        },
      },
    });
  }

  // Založíme položky napojené na fakturu f1
  await prisma.record.deleteMany({ where: { tableId: tablePolozky.id } });
  const polozkyData = [
    {
      fld_popis: "Pachtovné za parcelu 2359/24 - 1. pololetí",
      fld_faktura_id: f1.id,
      fld_mnozstvi: 1,
      fld_jednotka: "rok",
      fld_cena_ks: 24500,
      fld_cena_celkem: 24500,
    },
    {
      fld_popis: "Služby agronomického rozboru půdy a plánu osetí",
      fld_faktura_id: f1.id,
      fld_mnozstvi: 12,
      fld_jednotka: "hod",
      fld_cena_ks: 1200,
      fld_cena_celkem: 14400,
    },
    {
      fld_popis: "Aplikace organických hnojiv a vápnění půdy",
      fld_faktura_id: f1.id,
      fld_mnozstvi: 4,
      fld_jednotka: "ha",
      fld_cena_ks: 3800,
      fld_cena_celkem: 15200,
    },
    {
      fld_popis: "Kombajnová sklizeň a přímý odvoz obilovin do skladu",
      fld_faktura_id: f1.id,
      fld_mnozstvi: 1,
      fld_jednotka: "zakázka",
      fld_cena_ks: 18900,
      fld_cena_celkem: 18900,
    },
    // Položky pro fakturu f2
    {
      fld_popis: "Dodávka certifikovaného bio osiva pšenice ozimé",
      fld_faktura_id: f2.id,
      fld_mnozstvi: 500,
      fld_jednotka: "kg",
      fld_cena_ks: 32,
      fld_cena_celkem: 16000,
    },
    {
      fld_popis: "Doprava nákladním automobilem Kadov",
      fld_faktura_id: f2.id,
      fld_mnozstvi: 1,
      fld_jednotka: "cesta",
      fld_cena_ks: 2500,
      fld_cena_celkem: 2500,
    },
  ];

  for (const pol of polozkyData) {
    await prisma.record.create({
      data: {
        tableId: tablePolozky.id,
        data: pol,
        source: "INTERNAL",
      },
    });
  }
  console.log(`✅ Vytvořeny položky faktur napojené na mateřské faktury.`);

  console.log("\n🎉 Hotovo! Odkazy pro otevření ukázky:");
  console.log(`- Faktury: /demo-firma/${app.id}/${tableFaktury.id}`);
  console.log(`- Firmy (Číselník): /demo-firma/${app.id}/${tableFirmy.id}`);
  console.log(`- Parcely (Číselník): /demo-firma/${app.id}/${tableParcely.id}`);
  console.log(`- Položky faktury (Podřízená tabulka): /demo-firma/${app.id}/${tablePolozky.id}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
